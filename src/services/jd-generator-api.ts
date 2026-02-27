/**
 * JD Generator API Service
 *
 * All JD API calls now go through the unified JobUmi API:
 * https://api.jobumi.com/api/v1/jd/*
 * https://api.jobumi.com/api/v1/asr/*
 * https://api.jobumi.com/api/v1/videos/*
 *
 * API 文档: JobUmi-App/PRD/API/API-Reference.md
 *
 * This service handles video upload, transcription, tag extraction, and JD generation.
 */

// Use legacy FileSystem API for compatibility
import * as FileSystem from 'expo-file-system/legacy';
import { encode as base64Encode } from 'base-64';
import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

// ============================================================================
// Types
// ============================================================================

export interface UploadInitResponse {
  videoId: string;
  batchId: string;
  batchFolder: string;
  method: 'TUS' | 'PUT';
  tusEndpoint?: string;
  uploadUrl?: string;
  r2Key?: string;
  finalBaseName: string;
  watermarkUid?: string;
}

export interface BatchFile {
  id: string;
  original_filename: string;
  batch_folder: string;
  user_id?: string;
  batch_id?: string;
  r2_video_key?: string | null;
  r2_audio_key?: string | null;
  r2_extracted_audio_key?: string | null;
  duration_sec?: number;
  lang?: string;
  asr_status: 'pending' | 'processing' | 'completed' | 'failed';
  transcript_r2_key?: string | null;
  created_at: string;
  file_order?: number;
}

export interface BatchInfo {
  id: string;
  batch_folder: string;
  batch_name: string;
  batch_name_custom?: string | null;
  file_count: number;
  file_order_json?: number[];
  transcript_order_json?: number[];
  jd_generation_state_json?: any;
  created_at: string;
  updated_at: string;
}

export interface BatchInfoResponse {
  success: boolean;
  batch: BatchInfo;
  videos: BatchFile[];  // API 返回的是 "videos" 而不是 "files"
}

export interface TranscriptResponse {
  success: boolean;
  transcript: {
    text: string;
    language: string;
    confidence: number;
    words?: any[];
  };
}

export type ExtractedTags = Record<string, string[]>;

export interface GeneratedJD {
  title: string;
  company?: string;
  location?: string;
  type?: string;
  contractType?: string;
  workLocationType?: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  skills: string[];
  salaryRange?: string;
}

export interface AnalysisData {
  transcript: string;
  tags: ExtractedTags;
  jd: GeneratedJD;
  jd_markdown?: string;
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Initialize video upload
 * Returns upload configuration including videoId, batchFolder, and upload method
 */
export async function initializeUpload(
  filename: string,
  contentType: string,
  fileSize: number,
  fileType: 'video' | 'audio' = 'video'
): Promise<UploadInitResponse> {
  // Use unified API endpoint
  const initUrl = buildApiUrl(API_ENDPOINTS.videos.upload.init);
  console.log('[JD-API] Upload init URL:', initUrl);

  const response = await fetch(initUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      filename,
      contentType,
      fileType,
      fileSize,
      watermark: {
        enabled: false, // Disable watermark for mobile uploads
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to initialize upload: ${response.status} ${error}`);
  }

  return response.json();
}

/**
 * Upload video file using TUS protocol (for Cloudflare Stream)
 * This is the recommended method for video uploads
 *
 * Returns the streamUid which is needed for the complete notification
 */
export async function uploadVideoViaTUS(
  videoUri: string,
  videoId: string,
  finalBaseName: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  console.log('📤 Starting TUS upload for video:', videoId);

  // Get file info
  const fileInfo = await FileSystem.getInfoAsync(videoUri);
  if (!fileInfo.exists) {
    throw new Error('Video file does not exist');
  }

  const fileSize = fileInfo.size || 0;
  const filename = videoUri.split('/').pop() || 'video.mp4';

  console.log('📊 File info:', { filename, fileSize, uri: videoUri });

  // Step 1: Create TUS upload session via backend proxy
  // Include videoId and category for webhook processing
  const metadata = {
    filename: base64Encode(filename),
    filetype: base64Encode('video/mp4'),
    maxDurationSeconds: base64Encode('7200'),
    entityId: base64Encode(videoId), // For webhook to identify the video
    category: base64Encode('jd'), // JD category for recruiter uploads
  };

  const metadataString = Object.entries(metadata)
    .map(([key, value]) => `${key} ${value}`)
    .join(',');

  console.log('🔧 Creating TUS upload session...');
  console.log('📋 Metadata:', metadataString);

  // Use unified API endpoint for TUS upload
  const tusInitUrl = buildApiUrl(API_ENDPOINTS.videos.upload.tus);
  console.log('[JD-API] TUS init URL:', tusInitUrl);

  const createResponse = await fetch(tusInitUrl, {
    method: 'POST',
    headers: {
      'Tus-Resumable': '1.0.0',
      'Upload-Length': fileSize.toString(),
      'Upload-Metadata': metadataString,
    },
  });

  if (!createResponse.ok) {
    const error = await createResponse.text();
    console.error('❌ Failed to create TUS session:', createResponse.status, error);
    throw new Error(`Failed to create TUS upload: ${createResponse.status} ${error}`);
  }

  // Get the TUS upload URL from Location header
  const tusUploadUrl = createResponse.headers.get('Location');
  if (!tusUploadUrl) {
    console.error('❌ TUS upload URL not found in response headers');
    const headers = Object.fromEntries(createResponse.headers.entries());
    console.log('📋 Response headers:', headers);
    throw new Error('TUS upload URL not found in response');
  }

  console.log('✅ TUS upload session created');
  console.log('📋 TUS upload URL:', tusUploadUrl);

  // Extract streamUid from the TUS URL
  // URL format: https://customer-xxx.cloudflarestream.com/xxx/tus/<streamUid>?tusv2=true
  const urlParts = tusUploadUrl.split('/');
  let streamUid = urlParts[urlParts.length - 1];

  // 🔥 CRITICAL: Remove query parameters like ?tusv2=true
  // This is essential for constructing correct download URLs
  streamUid = streamUid.split('?')[0];

  console.log('📦 Extracted streamUid from URL:', streamUid);

  if (!streamUid || streamUid.length < 10) {
    console.error('❌ Invalid streamUid extracted:', streamUid);
    console.log('📋 Full URL:', tusUploadUrl);
    throw new Error('Failed to extract valid streamUid from TUS URL');
  }

  // Step 2: Upload file data using Expo FileSystem
  console.log('📤 Uploading file data via TUS PATCH...');

  try {
    // Report initial progress
    if (onProgress) {
      onProgress(0);
    }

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

    console.log('📊 Upload result status:', uploadResult.status);

    if (uploadResult.status !== 204 && uploadResult.status !== 200) {
      console.error('❌ TUS upload failed with status:', uploadResult.status);
      console.log('📋 Upload result:', uploadResult);
      throw new Error(`TUS upload failed: ${uploadResult.status}`);
    }

    console.log('✅ TUS upload completed successfully');

    // Report completion
    if (onProgress) {
      onProgress(1);
    }
  } catch (error) {
    console.error('❌ Error during TUS upload:', error);
    throw error;
  }

  return streamUid;
}

/**
 * Upload video file using direct PUT (for smaller files or audio)
 * For video files, use uploadVideoViaTUS instead
 */
export async function uploadVideoFile(
  uploadUrl: string,
  videoUri: string,
  contentType: string = 'video/mp4',
  onProgress?: (progress: number) => void
): Promise<void> {
  // Create FormData for file upload
  const formData = new FormData();
  formData.append('file', {
    uri: videoUri,
    type: contentType,
    name: videoUri.split('/').pop() || 'video.mp4',
  } as any);

  // Note: React Native fetch doesn't support upload progress natively
  // For progress tracking, you would need to use XMLHttpRequest or a library like axios
  // Use unified API base URL for relative upload URLs
  const fullUploadUrl = uploadUrl.startsWith('http') ? uploadUrl : `${API_BASE_URL}${uploadUrl}`;
  console.log('[JD-API] Direct upload URL:', fullUploadUrl);

  const response = await fetch(fullUploadUrl, {
    method: 'PUT',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to upload video: ${response.status} ${error}`);
  }
}

/**
 * Notify backend that upload is complete
 * This triggers the transcription queue
 * POST /api/v1/videos/upload/tus/complete
 */
export async function notifyUploadComplete(
  videoId: string,
  streamUid: string,
  finalBaseName: string,
  language: string = 'en',
  category: 'candidate' | 'company' | 'jd' | 'cv' | 'moment' | 'course' = 'jd'
): Promise<void> {
  const requestBody = {
    videoId,
    streamUid,
    finalBaseName,
    language,
    category,
    addWatermark: true,
    watermarkType: 'white' as const,
  };

  console.log('📢 Notifying upload complete with data:', requestBody);

  // Use unified API endpoint
  const completeUrl = buildApiUrl(API_ENDPOINTS.videos.upload.tusComplete);
  console.log('[JD-API] TUS complete URL:', completeUrl);

  const response = await fetch(completeUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  console.log('📊 Notify response status:', response.status);

  if (!response.ok) {
    const error = await response.text();
    console.error('❌ Notify upload complete failed:', response.status, error);
    throw new Error(`Failed to notify upload complete: ${response.status} ${error}`);
  }

  const responseData = await response.json();
  console.log('✅ Notify upload complete response:', responseData);
}

/**
 * Get video processing status (five-step workflow)
 * GET /api/v1/videos/{videoId}/status
 */
export async function getVideoProcessingStatus(videoId: string): Promise<VideoProcessingStatus> {
  const url = buildApiUrl(API_ENDPOINTS.videos.status(videoId));
  console.log('📡 [STATUS] Getting video processing status from:', url);

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.text();
    console.error('❌ [STATUS] Failed to get video status:', response.status, error);
    throw new Error(`Failed to get video status: ${response.status} ${error}`);
  }

  const data = await response.json();

  if (!data.success || !data.status) {
    console.error('❌ [STATUS] Invalid status response:', data);
    throw new Error('Invalid status response');
  }

  console.log('📦 [STATUS] Video processing status:', JSON.stringify(data.status, null, 2));

  return data.status;
}

/**
 * Get batch information including processing status
 * Returns both batch info and videos array
 * GET /api/v1/jd/batch/{batchFolder}
 */
export async function getBatchInfo(batchFolder: string): Promise<BatchInfoResponse> {
  const url = buildApiUrl(API_ENDPOINTS.jd.batch(batchFolder));
  console.log('📡 Getting batch info from:', url);

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.text();
    console.error('❌ Failed to get batch info:', response.status, error);
    throw new Error(`Failed to get batch info: ${response.status} ${error}`);
  }

  const data: BatchInfoResponse = await response.json();
  console.log('📦 Batch info response:', JSON.stringify(data, null, 2));

  // Validate response structure
  if (!data.batch) {
    console.error('❌ Invalid batch info response: missing batch field', data);
    throw new Error('Invalid batch info response: missing batch field');
  }

  if (!data.videos || !Array.isArray(data.videos)) {
    console.error('❌ Invalid batch info response: missing or invalid videos field', data);
    throw new Error('Invalid batch info response: missing or invalid videos field');
  }

  return data;
}

/**
 * Get transcript for a video
 * GET /api/v1/asr/{jobId}
 */
export async function getTranscript(videoId: string): Promise<TranscriptResponse> {
  const url = buildApiUrl(API_ENDPOINTS.asr.byId(videoId));
  console.log('[JD-API] Get transcript URL:', url);

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get transcript: ${response.status} ${error}`);
  }

  return response.json();
}

/**
 * Extract tags from transcript using AI (by batchFolder)
 * POST /api/v1/jd/batch/{batchFolder}/extract-tags
 */
export async function extractTags(
  batchFolder: string,
  transcript: string
): Promise<ExtractedTags> {
  const url = buildApiUrl(API_ENDPOINTS.jd.extractTags(batchFolder));
  console.log('[JD-API] Extract tags URL:', url);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ transcript }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to extract tags: ${response.status} ${error}`);
  }

  const data = await response.json();
  return data.tags;
}

/**
 * Extract tags from transcript using AI (by videoId)
 * POST /api/v1/jd/{videoId}/extract-tags
 */
export async function extractTagsFromVideoId(
  videoId: string,
  transcript: string
): Promise<ExtractedTags> {
  console.log('🏷️ [JD-API] Extracting tags for videoId:', videoId);

  const url = buildApiUrl(API_ENDPOINTS.jd.extractTagsById(videoId));
  console.log('[JD-API] Extract tags by videoId URL:', url);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ transcript }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('❌ [JD-API] Failed to extract tags:', error);
    throw new Error(`Failed to extract tags: ${response.status} ${error}`);
  }

  const data = await response.json();
  console.log('✅ [JD-API] Tags extracted successfully');
  return data.tags;
}

/**
 * Generate job description from tags using AI
 * POST /api/v1/jd/batch/{batchFolder}/generate
 */
export async function generateJD(
  batchFolder: string,
  tags: ExtractedTags,
  transcript?: string
): Promise<GeneratedJD> {
  const url = buildApiUrl(API_ENDPOINTS.jd.generate(batchFolder));
  console.log('[JD-API] Generate JD URL:', url);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ tags, transcript }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to generate JD: ${response.status} ${error}`);
  }

  const data = await response.json();
  return data.jd;
}

/**
 * Save analysis data (transcript, tags, JD) to R2
 * PUT /api/v1/jd/batch/{batchFolder}/analysis
 */
export async function saveAnalysis(
  batchFolder: string,
  analysis: AnalysisData
): Promise<void> {
  const url = buildApiUrl(API_ENDPOINTS.jd.analysis(batchFolder));
  console.log('[JD-API] Save analysis URL:', url);

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(analysis),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to save analysis: ${response.status} ${error}`);
  }
}

/**
 * Get saved analysis data
 * GET /api/v1/jd/batch/{batchFolder}/analysis
 */
export async function getAnalysis(batchFolder: string): Promise<AnalysisData | null> {
  const url = buildApiUrl(API_ENDPOINTS.jd.analysis(batchFolder));
  console.log('[JD-API] Get analysis URL:', url);

  const response = await fetch(url);

  if (response.status === 404) {
    return null; // No analysis saved yet
  }

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get analysis: ${response.status} ${error}`);
  }

  const data = await response.json();
  return data.analysis;
}

/**
 * Poll batch status until processing is complete
 * Returns when asr_status is 'completed' or 'failed'
 */
export async function waitForProcessing(
  batchFolder: string,
  onProgress?: (status: string) => void,
  maxAttempts: number = 60,
  intervalMs: number = 5000
): Promise<BatchInfoResponse> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await getBatchInfo(batchFolder);

      // Check if response exists
      if (!response) {
        console.warn(`Attempt ${attempt + 1}: Response is null or undefined`);
        await new Promise(resolve => setTimeout(resolve, intervalMs));
        continue;
      }

      // Check if videos array exists (API returns "videos" not "files")
      if (!response.videos || !Array.isArray(response.videos)) {
        console.warn(`Attempt ${attempt + 1}: Videos array is undefined or not an array`, response);
        await new Promise(resolve => setTimeout(resolve, intervalMs));
        continue;
      }

      if (response.videos.length > 0) {
        const video = response.videos[0];
        const status = video.asr_status;

        console.log(`Attempt ${attempt + 1}: ASR status = ${status}, r2_video_key = ${video.r2_video_key}`);

        if (onProgress) {
          onProgress(status);
        }

        if (status === 'completed') {
          return response;
        }

        if (status === 'failed') {
          throw new Error('Video processing failed');
        }
      } else {
        console.warn(`Attempt ${attempt + 1}: No videos in batch yet`);
      }
    } catch (error) {
      console.error(`Attempt ${attempt + 1}: Error getting batch info:`, error);
      // Continue polling even if there's an error
    }

    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }

  throw new Error('Processing timeout - please try again later');
}

/**
 * Wait for transcript to be available with retry logic
 * This is more robust than waiting for ASR status because it directly checks
 * if the transcript is ready, regardless of the asr_status field.
 *
 * Use this instead of waitForProcessing() + getTranscript() for better reliability.
 */
export async function waitForTranscript(
  videoId: string,
  onProgress?: (attempt: number, maxAttempts: number) => void,
  maxAttempts: number = 60,
  intervalMs: number = 5000
): Promise<TranscriptResponse> {
  console.log(`⏳ Waiting for transcript of video: ${videoId}`);
  console.log(`📊 Max attempts: ${maxAttempts}, Interval: ${intervalMs}ms`);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      if (onProgress) {
        onProgress(attempt + 1, maxAttempts);
      }

      console.log(`Attempt ${attempt + 1}/${maxAttempts}: Trying to fetch transcript...`);

      const response = await getTranscript(videoId);

      if (response.transcript && response.transcript.text) {
        console.log('✅ Transcript received!');
        console.log(`  - Length: ${response.transcript.text.length} characters`);
        console.log(`  - Language: ${response.transcript.language}`);
        console.log(`  - Confidence: ${response.transcript.confidence}`);
        return response;
      } else {
        console.log(`⚠️  Transcript response is empty, retrying...`);
      }
    } catch (error: any) {
      const errorMessage = error.message || String(error);
      console.log(`Attempt ${attempt + 1}/${maxAttempts} failed: ${errorMessage}`);

      // If it's a 404, the transcript might not be ready yet
      if (errorMessage.includes('404') || errorMessage.includes('not found')) {
        console.log(`⏳ Transcript not ready yet, waiting ${intervalMs}ms...`);
      } else if (errorMessage.includes('500') || errorMessage.includes('503')) {
        console.log(`⚠️  Server error, waiting ${intervalMs}ms before retry...`);
      } else {
        // For other errors, log but continue retrying
        console.error(`⚠️  Unexpected error:`, error);
      }
    }

    // Wait before next attempt
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }

  const totalWaitTime = (maxAttempts * intervalMs) / 1000;
  console.error(`❌ Transcript timeout after ${maxAttempts} attempts (${totalWaitTime}s)`);
  throw new Error(`Failed to get transcript after ${maxAttempts} attempts (${totalWaitTime}s). The video may still be processing.`);
}

// ============================================================================
// Video Processing Status Tracking (Three-Phase)
// ============================================================================

/**
 * Video processing status interface (Five-step workflow)
 *
 * This provides granular status tracking for FIVE phases:
 * 1. Upload - Video uploaded to Cloudflare Stream (TUS upload complete)
 * 2. Ready - Video encoding complete and ready to stream
 * 3. Transfer - MP4/M4A files transferred to R2
 * 4. Transcribe - ASR processing completed
 * 5. Extract - Structured job info extracted from transcript
 */
export interface VideoProcessingStatus {
  videoId: string;
  upload: {
    completed: boolean;
    streamUid: string | null;
    status: 'pending' | 'completed';
  };
  ready: {
    completed: boolean;
    status: 'pending' | 'processing' | 'completed';
  };
  transfer: {
    completed: boolean;
    videoKey: string | null;
    audioKey: string | null;
    status: 'pending' | 'processing' | 'completed';
  };
  transcribe: {
    completed: boolean;
    failed: boolean;
    transcriptKey: string | null;
    duration: number;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    errorMessage: string | null;
  };
  extract: {
    completed: boolean;
    status: 'waiting' | 'pending' | 'processing' | 'completed';
  };
  overall: {
    phase: string;
    progress: number;
    isComplete: boolean;
    isFailed: boolean;
  };
}

/**
 * Get video processing status
 * GET /api/v1/videos/{videoId}/status
 *
 * This endpoint provides detailed status for each processing phase,
 * allowing the UI to show separate progress indicators for:
 * - Stream upload
 * - R2 storage transfer
 * - ASR transcription
 */
export async function getVideoStatus(videoId: string): Promise<VideoProcessingStatus> {
  console.log(`📊 Getting video status: ${videoId}`);

  const url = buildApiUrl(API_ENDPOINTS.videos.status(videoId));
  console.log('[JD-API] Get video status URL:', url);

  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to get video status: ${response.status} ${errorText}`);
  }

  const data = await response.json();

  if (!data.success) {
    throw new Error(data.error || 'Failed to get video status');
  }

  console.log(`📊 Video status:`, {
    phase: data.status.overall.phase,
    progress: data.status.overall.progress,
    streamUpload: data.status.streamUpload.completed,
    r2Storage: data.status.r2Storage.completed,
    transcription: data.status.transcription.completed,
  });

  return data.status;
}

/**
 * Poll video status until completion or failure
 *
 * This function polls the status API and calls the onProgress callback
 * with detailed status for each phase. This allows the UI to show
 * three separate progress indicators instead of a single polling loop.
 *
 * Benefits over waitForTranscript():
 * - Shows progress for each phase (upload, storage, transcription)
 * - Detects failures earlier (e.g., R2 storage failure)
 * - Provides better user feedback
 * - Avoids waiting for transcript when earlier phases fail
 *
 * @param videoId - Video ID to poll
 * @param onProgress - Callback with current status (called every poll)
 * @param maxAttempts - Maximum number of polling attempts (default: 120 = 10 minutes)
 * @param intervalMs - Interval between polls in milliseconds (default: 5000 = 5 seconds)
 */
export async function pollVideoStatus(
  videoId: string,
  onProgress?: (status: VideoProcessingStatus) => void,
  maxAttempts: number = 120, // 10 minutes (120 * 5s)
  intervalMs: number = 5000
): Promise<VideoProcessingStatus> {
  console.log(`⏳ Starting to poll video status: ${videoId}`);
  console.log(`📊 Max attempts: ${maxAttempts}, Interval: ${intervalMs}ms`);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const status = await getVideoStatus(videoId);

      // Call progress callback
      if (onProgress) {
        onProgress(status);
      }

      // Log current phase
      console.log(`📊 Attempt ${attempt}/${maxAttempts}: Phase=${status.overall.phase}, Progress=${status.overall.progress}%`);

      // Check if complete
      if (status.overall.isComplete) {
        console.log(`✅ Video processing completed: ${videoId}`);
        console.log(`  - Stream Upload: ✅`);
        console.log(`  - R2 Storage: ✅`);
        console.log(`  - Transcription: ✅`);
        return status;
      }

      // Check if failed
      if (status.overall.isFailed) {
        console.error(`❌ Video processing failed: ${videoId}`);
        console.error(`  - Phase: ${status.overall.phase}`);
        console.error(`  - ASR Status: ${status.transcribe.status}`);
        throw new Error(`Video processing failed at phase: ${status.overall.phase}`);
      }

      // Log phase details
      if (!status.upload.completed) {
        console.log(`  ⏳ Waiting for Stream upload...`);
      } else if (!status.ready.completed) {
        console.log(`  ⏳ Waiting for Stream encoding...`);
      } else if (!status.transfer.completed) {
        console.log(`  ⏳ Waiting for R2 storage transfer...`);
      } else if (!status.transcribe.completed) {
        console.log(`  ⏳ Waiting for transcription...`);
      }

    } catch (error: any) {
      console.error(`Attempt ${attempt}/${maxAttempts} failed:`, error.message);

      // If it's the last attempt, throw the error
      if (attempt === maxAttempts) {
        throw error;
      }
    }

    // Wait before next attempt
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }

  const totalWaitTime = (maxAttempts * intervalMs) / 1000;
  console.error(`❌ Video processing timeout after ${maxAttempts} attempts (${totalWaitTime}s)`);
  throw new Error(`Video processing timeout after ${maxAttempts} attempts (${totalWaitTime}s). The video may still be processing.`);
}

/**
 * Upload video with progress tracking (simplified wrapper)
 * This function handles the complete upload flow:
 * 1. Initialize upload
 * 2. Upload via TUS
 * 3. Notify completion
 *
 * @param videoUri - Local video URI
 * @param onProgress - Progress callback (0-100)
 * @param onStatus - Status message callback
 * @returns Upload result with video URL
 */
export async function uploadVideoWithProgress(
  videoUri: string,
  onProgress?: (progress: number) => void,
  onStatus?: (status: string) => void
): Promise<{
  success: boolean;
  videoUrl?: string;
  thumbnailUrl?: string;
  videoId?: string;
  streamUid?: string;
  error?: string;
}> {
  try {
    // Get file info
    const fileInfo = await FileSystem.getInfoAsync(videoUri);
    if (!fileInfo.exists) {
      throw new Error('Video file does not exist');
    }

    const filename = videoUri.split('/').pop() || 'video.mp4';
    const fileSize = fileInfo.size || 0;

    onStatus?.('Initializing upload...');
    onProgress?.(5);

    // Step 1: Initialize upload
    const initResult = await initializeUpload(filename, 'video/mp4', fileSize, 'video');
    console.log('📤 [UPLOAD] Initialized:', initResult);

    onStatus?.('Uploading video...');
    onProgress?.(10);

    // Step 2: Upload via TUS
    const streamUid = await uploadVideoViaTUS(
      videoUri,
      initResult.videoId,
      initResult.finalBaseName,
      (progress) => {
        // Map TUS progress (0-1) to overall progress (10-80)
        const overallProgress = 10 + progress * 70;
        onProgress?.(overallProgress);
      }
    );

    onStatus?.('Finalizing upload...');
    onProgress?.(85);

    // Step 3: Notify completion
    await notifyUploadComplete(
      initResult.videoId,
      streamUid,
      initResult.finalBaseName,
      'en',
      'moment' // Use 'moment' category for video content
    );

    onProgress?.(100);
    onStatus?.('Upload complete!');

    // Construct video URL using STREAM_CONFIG constant for reliability
    // Note: STREAM_CONFIG.customerCode = '67f80l16ue00rili'
    const customerCode = process.env.EXPO_PUBLIC_CF_STREAM_CUSTOMER_CODE || '67f80l16ue00rili';
    const videoUrl = `https://customer-${customerCode}.cloudflarestream.com/${streamUid}/manifest/video.m3u8`;
    const thumbnailUrl = `https://customer-${customerCode}.cloudflarestream.com/${streamUid}/thumbnails/thumbnail.jpg`;

    return {
      success: true,
      videoUrl,
      thumbnailUrl,
      videoId: initResult.videoId,
      streamUid,
    };
  } catch (error: any) {
    console.error('❌ [UPLOAD] Error:', error);
    return {
      success: false,
      error: error.message || 'Upload failed',
    };
  }
}
