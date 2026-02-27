/**
 * Video Upload Service
 *
 * Uploads video directly to Cloudflare Stream via TUS protocol.
 * This bypasses the Worker to avoid resource limits.
 *
 * All video processing happens in the cloud:
 * - Video re-encoding (1080p, optimized file size)
 * - Video thumbnail/screenshot generation
 * - Audio extraction
 * - Logo watermark
 * - Transcription via AssemblyAI
 *
 * Storage paths follow 00-API-Overview.md structure:
 * - company/video/{entityId}.mp4 - Company showcase videos
 * - candidate/video/{entityId}.mp4 - Candidate intro videos
 * - jd/video/{entityId}.mp4 - Job description videos
 *
 * Watermark logos in pics/logos:
 * - Logo_L.png - Color logo for light backgrounds
 * - Logo_Lw.png - White logo for dark backgrounds
 */

import * as Crypto from 'expo-crypto';
import * as FileSystem from 'expo-file-system/legacy';
import { encode as base64Encode } from 'base-64';
import { API_ENDPOINTS, buildApiUrl, R2_CONFIG } from '@/src/config/api';

// Constants for chunked upload
const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunks for better stability
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

// Logging helper for video upload debugging
const logUpload = (level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG', message: string, data?: any) => {
  const timestamp = new Date().toISOString();
  const prefix = `📹 [VIDEO_UPLOAD][${timestamp}][${level}]`;
  if (data) {
    console.log(`${prefix} ${message}`, data);
  } else {
    console.log(`${prefix} ${message}`);
  }
};

// Storage category types matching r2-storage.ts
export type StorageCategory = 'company' | 'candidate' | 'jd' | 'cv' | 'moments' | 'courses';

export interface VideoUploadOptions {
  /** Local video URI from device */
  videoUri: string;
  /** Storage category (company, candidate, jd, etc.) */
  category: StorageCategory;
  /** Entity ID (company ID, user ID, job ID, etc.) - if not provided, a new UUID will be generated */
  entityId?: string;
  /** Whether to add watermark (processed on backend) */
  addWatermark?: boolean;
  /** Use white logo (true) or color logo (false) */
  useWhiteLogo?: boolean;
  /** Progress callback for overall progress (0-100) */
  onProgress?: (progress: number) => void;
  /** Auth token for API calls */
  token?: string;
}

export interface VideoUploadResult {
  /** Video URL in R2 bucket (available after processing) */
  videoUrl: string;
  /** Thumbnail URL in R2 bucket (available after processing) */
  thumbnailUrl: string;
  /** Audio URL in R2 bucket (available after processing) */
  audioUrl?: string;
  /** Entity ID used for storage */
  entityId: string;
  /** Storage key in R2 */
  key: string;
  /** Stream UID for tracking processing status */
  streamUid?: string;
  /** Processing status: 'uploading' | 'processing' | 'ready' | 'error' */
  status: 'uploading' | 'processing' | 'ready' | 'error';
}

/**
 * Upload video directly to Cloudflare Stream via TUS protocol
 *
 * This approach bypasses the Worker to avoid resource limits (Error 1102).
 * Processing flow:
 * 1. Client creates TUS session via backend API (lightweight, no video data)
 * 2. Client uploads video directly to Cloudflare Stream via TUS (chunked for large files)
 * 3. Client notifies backend that upload is complete
 * 4. Backend queue processes: wait for Stream ready → download to R2 → ASR
 *
 * For files > 50MB, uses chunked upload to avoid iOS SSL timeout issues.
 * Storage path: {category}/video/{entityId}.mp4
 */
export async function uploadVideoToR2(options: VideoUploadOptions): Promise<VideoUploadResult> {
  const {
    videoUri,
    category,
    entityId,
    addWatermark = true,
    useWhiteLogo = false,
    onProgress,
    token,
  } = options;

  // Generate entityId if not provided
  const finalEntityId = entityId || Crypto.randomUUID();
  const finalBaseName = `${category}_${finalEntityId}`;

  logUpload('INFO', `Starting TUS upload for ${category}/video/${finalEntityId}.mp4`);
  logUpload('DEBUG', 'Upload options', { category, entityId: finalEntityId, addWatermark, useWhiteLogo });
  onProgress?.(5);

  // Step 1: Get file info
  logUpload('INFO', 'Step 1: Getting file info...');
  const fileInfo = await FileSystem.getInfoAsync(videoUri);
  if (!fileInfo.exists) {
    logUpload('ERROR', 'Video file does not exist', { videoUri });
    throw new Error('Video file does not exist');
  }
  const fileSize = fileInfo.size || 0;
  const filename = videoUri.split('/').pop() || 'video.mp4';
  const fileSizeMB = (fileSize / (1024 * 1024)).toFixed(2);
  const isLargeFile = fileSize > 50 * 1024 * 1024; // > 50MB

  logUpload('INFO', `File info: ${filename}, ${fileSizeMB} MB (${fileSize} bytes)`);
  logUpload('DEBUG', 'File details', {
    filename,
    fileSize,
    fileSizeMB: `${fileSizeMB} MB`,
    isLargeFile,
    chunkSize: `${CHUNK_SIZE / (1024 * 1024)} MB`,
    estimatedChunks: isLargeFile ? Math.ceil(fileSize / CHUNK_SIZE) : 1
  });

  // Step 2: Create TUS upload session via backend (no video data, just metadata)
  // Include entityId and category in metadata so Stream webhook can access them
  logUpload('INFO', 'Step 2: Creating TUS session...');
  const metadata = {
    filename: base64Encode(filename),
    filetype: base64Encode('video/mp4'),
    maxDurationSeconds: base64Encode('7200'),
    entityId: base64Encode(finalEntityId),
    category: base64Encode(category),
  };
  const metadataString = Object.entries(metadata)
    .map(([key, value]) => `${key} ${value}`)
    .join(',');

  onProgress?.(10);

  const tusInitUrl = buildApiUrl(API_ENDPOINTS.videos.upload.tus);
  logUpload('DEBUG', 'TUS init URL', { tusInitUrl });

  const createResponse = await fetch(tusInitUrl, {
    method: 'POST',
    headers: {
      'Tus-Resumable': '1.0.0',
      'Upload-Length': fileSize.toString(),
      'Upload-Metadata': metadataString,
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
  });

  if (!createResponse.ok) {
    const error = await createResponse.text();
    logUpload('ERROR', `Failed to create TUS session: ${createResponse.status}`, { error });
    throw new Error(`Failed to create TUS session: ${createResponse.status} ${error}`);
  }

  // Get TUS upload URL from Location header
  const tusUploadUrl = createResponse.headers.get('Location');
  if (!tusUploadUrl) {
    logUpload('ERROR', 'TUS upload URL not found in response');
    throw new Error('TUS upload URL not found in response');
  }

  logUpload('INFO', `TUS session created successfully`);
  logUpload('DEBUG', 'TUS upload URL', { tusUploadUrl });

  // Extract streamUid from TUS URL
  const urlParts = tusUploadUrl.split('/');
  let streamUid = urlParts[urlParts.length - 1];
  streamUid = streamUid.split('?')[0]; // Remove query params

  if (!streamUid || streamUid.length < 10) {
    logUpload('ERROR', 'Failed to extract streamUid from TUS URL', { tusUploadUrl, streamUid });
    throw new Error('Failed to extract streamUid from TUS URL');
  }

  logUpload('INFO', `Stream UID: ${streamUid}`);

  // Step 3: Upload file directly to Cloudflare Stream via TUS PATCH
  logUpload('INFO', 'Step 3: Uploading file via TUS...');
  logUpload('DEBUG', 'Upload method', { isLargeFile, useChunked: isLargeFile });
  onProgress?.(20);

  let uploadSuccess = false;
  let uploadError: Error | null = null;

  if (isLargeFile) {
    // For large files (>50MB), use chunked upload to avoid iOS SSL timeout
    logUpload('INFO', `Using chunked upload for large file (${fileSizeMB} MB)`);

    try {
      await uploadFileInChunks(tusUploadUrl, videoUri, fileSize, (chunkProgress) => {
        // Map chunk progress (0-100) to overall progress (20-80)
        const overallProgress = 20 + Math.floor(chunkProgress * 0.6);
        onProgress?.(overallProgress);
      });
      uploadSuccess = true;
      logUpload('INFO', 'Chunked upload completed successfully');
    } catch (error) {
      uploadError = error as Error;
      logUpload('ERROR', 'Chunked upload failed', { error: uploadError.message });
    }
  } else {
    // For smaller files, use single upload
    logUpload('INFO', `Using single upload for small file (${fileSizeMB} MB)`);

    try {
      const uploadResult = await FileSystem.uploadAsync(tusUploadUrl, videoUri, {
        httpMethod: 'PATCH',
        headers: {
          'Tus-Resumable': '1.0.0',
          'Content-Type': 'application/offset+octet-stream',
          'Upload-Offset': '0',
        },
        // Use FOREGROUND session to avoid iOS TLS certificate validation errors
        // that occur with BACKGROUND sessions when uploading to Cloudflare Stream
        sessionType: FileSystem.FileSystemSessionType.FOREGROUND,
      });

      logUpload('DEBUG', 'Upload result', { status: uploadResult.status, body: uploadResult.body?.substring(0, 200) });

      if (uploadResult.status !== 204 && uploadResult.status !== 200) {
        throw new Error(`TUS upload failed with status: ${uploadResult.status}`);
      }
      uploadSuccess = true;
      logUpload('INFO', 'Single upload completed successfully');
    } catch (error) {
      uploadError = error as Error;
      logUpload('ERROR', 'Single upload failed', { error: uploadError.message });
    }
  }

  if (!uploadSuccess) {
    const errorMessage = uploadError?.message || 'Unknown upload error';
    logUpload('ERROR', 'Video upload failed', { error: errorMessage });
    throw new Error(`Video upload failed: ${errorMessage}`);
  }

  onProgress?.(80);

  // Step 4: Notify backend that upload is complete (triggers queue processing)
  logUpload('INFO', 'Step 4: Notifying backend of upload completion...');

  const completeUrl = buildApiUrl(API_ENDPOINTS.videos.upload.tusComplete);
  logUpload('DEBUG', 'Complete notification URL', { completeUrl });

  const notifyPayload = {
    videoId: finalEntityId,
    streamUid,
    finalBaseName,
    language: 'en',
    category,
    addWatermark,
    watermarkType: useWhiteLogo ? 'white' : 'color',
  };
  logUpload('DEBUG', 'Notify payload', notifyPayload);

  const notifyResponse = await fetch(completeUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(notifyPayload),
  });

  if (!notifyResponse.ok) {
    const notifyError = await notifyResponse.text().catch(() => 'Unknown error');
    logUpload('WARN', `Failed to notify backend: ${notifyResponse.status}`, { error: notifyError });
    // Don't throw - video is uploaded, just processing notification failed
  } else {
    logUpload('INFO', 'Backend notified, processing queued');
  }

  onProgress?.(100);

  // Build URLs (video will be available after cloud processing completes)
  const key = `${category}/video/${finalEntityId}.mp4`;
  const videoUrl = `${R2_CONFIG.publicBaseUrl}/${key}`;
  const thumbnailUrl = `${R2_CONFIG.publicBaseUrl}/${category}/thumbnails/${finalEntityId}.jpg`;

  logUpload('INFO', '✅ Upload complete! Processing in cloud...');
  logUpload('INFO', `Video URL (after processing): ${videoUrl}`);
  logUpload('INFO', `Thumbnail URL (after processing): ${thumbnailUrl}`);
  logUpload('INFO', `Stream UID: ${streamUid}`);

  return {
    videoUrl,
    thumbnailUrl,
    entityId: finalEntityId,
    key,
    streamUid,
    status: 'processing',
  };
}

/**
 * Get video thumbnail URL for a given video
 * Format: {category}/thumbnails/{entityId}.jpg
 */
export function getVideoThumbnailUrl(category: StorageCategory, entityId: string): string {
  return `${R2_CONFIG.publicBaseUrl}/${category}/thumbnails/${entityId}.jpg`;
}

/**
 * Get video URL from R2
 * Format: {category}/video/{entityId}.mp4
 */
export function getVideoUrl(category: StorageCategory, entityId: string): string {
  return `${R2_CONFIG.publicBaseUrl}/${category}/video/${entityId}.mp4`;
}

/**
 * Video processing status response from backend
 */
export interface VideoProcessingStatus {
  entityId: string;
  category: string;
  status: 'pending' | 'processing' | 'ready' | 'error';
  files: {
    video: string | null;
    audio: string | null;
    thumbnail: string | null;
    transcript: string | null;
    subtitleSrt: string | null;
    subtitleVtt: string | null;
  };
  message?: string;
}

/**
 * Check video processing status
 * Polls the backend to see what files have been generated
 */
export async function checkVideoProcessingStatus(
  entityId: string,
  category: StorageCategory,
  token?: string
): Promise<VideoProcessingStatus> {
  const url = buildApiUrl(API_ENDPOINTS.videos.status(entityId, category));

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to check video status: ${response.status}`);
  }

  return response.json();
}

/**
 * Poll for video processing completion
 * Polls every intervalMs until status is 'ready' or maxAttempts is reached
 */
export async function pollVideoProcessingStatus(
  entityId: string,
  category: StorageCategory,
  options?: {
    maxAttempts?: number;
    intervalMs?: number;
    token?: string;
    onStatusUpdate?: (status: VideoProcessingStatus) => void;
  }
): Promise<VideoProcessingStatus> {
  const { maxAttempts = 60, intervalMs = 5000, token, onStatusUpdate } = options || {};

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const status = await checkVideoProcessingStatus(entityId, category, token);

    onStatusUpdate?.(status);

    if (status.status === 'ready' || status.status === 'error') {
      return status;
    }

    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }

  throw new Error('Video processing timeout');
}

/**
 * Upload a large file in chunks using TUS protocol
 * This avoids iOS SSL timeout issues for files > 50MB
 */
async function uploadFileInChunks(
  tusUploadUrl: string,
  videoUri: string,
  fileSize: number,
  onProgress?: (progress: number) => void
): Promise<void> {
  const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
  let uploadedBytes = 0;

  logUpload('INFO', `Starting chunked upload: ${totalChunks} chunks of ${CHUNK_SIZE / (1024 * 1024)} MB`);

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    const chunkStart = chunkIndex * CHUNK_SIZE;
    const chunkEnd = Math.min(chunkStart + CHUNK_SIZE, fileSize);
    const chunkLength = chunkEnd - chunkStart;

    logUpload('DEBUG', `Uploading chunk ${chunkIndex + 1}/${totalChunks}`, {
      chunkStart,
      chunkEnd,
      chunkLength,
      uploadedBytes
    });

    // Read chunk from file
    const chunkData = await FileSystem.readAsStringAsync(videoUri, {
      encoding: FileSystem.EncodingType.Base64,
      position: chunkStart,
      length: chunkLength,
    });

    // Convert base64 to binary for upload
    let success = false;
    let lastError: Error | null = null;

    for (let retry = 0; retry < MAX_RETRIES; retry++) {
      try {
        logUpload('DEBUG', `Chunk ${chunkIndex + 1} attempt ${retry + 1}/${MAX_RETRIES}`);

        const response = await fetch(tusUploadUrl, {
          method: 'PATCH',
          headers: {
            'Tus-Resumable': '1.0.0',
            'Content-Type': 'application/offset+octet-stream',
            'Upload-Offset': uploadedBytes.toString(),
            'Content-Length': chunkLength.toString(),
          },
          body: Uint8Array.from(atob(chunkData), c => c.charCodeAt(0)),
        });

        if (response.status === 204 || response.status === 200) {
          // Check returned offset
          const newOffset = response.headers.get('Upload-Offset');
          if (newOffset) {
            uploadedBytes = parseInt(newOffset, 10);
          } else {
            uploadedBytes += chunkLength;
          }

          const progress = Math.floor((uploadedBytes / fileSize) * 100);
          logUpload('DEBUG', `Chunk ${chunkIndex + 1} uploaded. Progress: ${progress}%`, { uploadedBytes, fileSize });
          onProgress?.(progress);

          success = true;
          break;
        } else {
          const errorText = await response.text().catch(() => 'Unknown error');
          throw new Error(`Chunk upload failed: ${response.status} - ${errorText}`);
        }
      } catch (error) {
        lastError = error as Error;
        logUpload('WARN', `Chunk ${chunkIndex + 1} failed (attempt ${retry + 1})`, { error: lastError.message });

        if (retry < MAX_RETRIES - 1) {
          logUpload('DEBUG', `Retrying in ${RETRY_DELAY_MS}ms...`);
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS * (retry + 1)));
        }
      }
    }

    if (!success) {
      logUpload('ERROR', `Failed to upload chunk ${chunkIndex + 1} after ${MAX_RETRIES} retries`);
      throw lastError || new Error(`Failed to upload chunk ${chunkIndex + 1}`);
    }
  }

  logUpload('INFO', `All ${totalChunks} chunks uploaded successfully. Total: ${uploadedBytes} bytes`);
}
