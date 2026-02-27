/**
 * Cloudflare Stream 视频上传服务
 *
 * Account ID: 062e57f28565d961fb519fc3452dda6c
 * Customer subdomain: customer-67f80l16ue00rili.cloudflarestream.com
 *
 * 注意：由于 Cloudflare Stream 需要 API Token，建议通过后端 API 代理上传
 * 这里提供的是直接上传的简化版本，仅用于开发测试
 */

import { API_BASE_URL } from '@/src/config/api';

const CLOUDFLARE_ACCOUNT_ID = '062e57f28565d961fb519fc3452dda6c';

// 使用 Direct Creator Upload API (不需要 API Token)
const DIRECT_UPLOAD_API_URL = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/direct_upload`;

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface StreamVideoResponse {
  uid: string;
  thumbnail: string;
  playback: {
    hls: string;
    dash: string;
  };
  preview: string;
  ready: boolean;
  status: {
    state: string;
    pctComplete: string;
  };
}

/**
 * 上传视频到 Cloudflare Stream
 * 使用两步上传流程：
 * 1. 从后端获取一次性上传 URL（Direct Creator Upload）
 * 2. 直接上传到 Cloudflare Stream
 *
 * @param videoUri 本地视频文件 URI
 * @param onProgress 上传进度回调
 * @returns Stream 视频信息
 */
export async function uploadVideoToStream(
  videoUri: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<StreamVideoResponse> {
  try {
    console.log('📹 Starting video upload to Cloudflare Stream:', videoUri);
    console.log('🔧 Using API URL:', API_BASE_URL);

    // 1. 从后端获取一次性上传 URL
    console.log('🔑 Step 1: Getting upload URL from backend...');
    const filename = videoUri.split('/').pop() || `video_${Date.now()}.mp4`;

    const getUploadUrlResponse = await fetch(`${API_BASE_URL}/api/v1/stream/direct-upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        filename,
      }),
    });

    if (!getUploadUrlResponse.ok) {
      const errorText = await getUploadUrlResponse.text();
      console.error('❌ Failed to get upload URL:', getUploadUrlResponse.status, errorText);
      throw new Error(`Failed to get upload URL: ${getUploadUrlResponse.status} ${errorText}`);
    }

    const { uploadURL, uid } = await getUploadUrlResponse.json();
    console.log('✅ Got upload URL. Video UID:', uid);

    // 2. 准备文件数据并上传到 Cloudflare Stream
    console.log('📤 Step 2: Uploading video to Cloudflare Stream...');
    const formData = new FormData();

    // 在 React Native 中，需要使用特殊的格式来上传文件
    formData.append('file', {
      uri: videoUri,
      type: 'video/mp4',
      name: filename,
    } as any);

    // 模拟上传进度（实际上传进度需要使用 XMLHttpRequest）
    if (onProgress) {
      onProgress({ loaded: 0, total: 100, percentage: 0 });
    }

    const uploadResponse = await fetch(uploadURL, {
      method: 'POST',
      body: formData,
    });

    if (onProgress) {
      onProgress({ loaded: 100, total: 100, percentage: 100 });
    }

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      console.error('❌ Upload to Stream failed:', uploadResponse.status, errorText);
      throw new Error(`Upload to Stream failed: ${uploadResponse.status} ${errorText}`);
    }

    console.log('✅ Video uploaded successfully to Cloudflare Stream!');
    console.log('🎬 Video UID:', uid);

    // 3. 返回 Stream 视频信息
    return {
      uid,
      thumbnail: `https://customer-67f80l16ue00rili.cloudflarestream.com/${uid}/thumbnails/thumbnail.jpg`,
      playback: {
        hls: `https://customer-67f80l16ue00rili.cloudflarestream.com/${uid}/manifest/video.m3u8`,
        dash: `https://customer-67f80l16ue00rili.cloudflarestream.com/${uid}/manifest/video.mpd`,
      },
      preview: videoUri, // 使用本地 URI 作为预览
      ready: true,
      status: {
        state: 'ready',
        pctComplete: '100',
      },
    };

  } catch (error) {
    console.error('❌ Error uploading video to Cloudflare Stream:', error);
    throw error;
  }
}

/**
 * 获取视频播放 URL
 * @param videoUid Stream 视频 UID
 * @returns HLS 播放 URL
 */
export function getStreamPlaybackUrl(videoUid: string): string {
  return `https://customer-67f80l16ue00rili.cloudflarestream.com/${videoUid}/manifest/video.m3u8`;
}

/**
 * 获取视频缩略图 URL
 * @param videoUid Stream 视频 UID
 * @returns 缩略图 URL
 */
export function getStreamThumbnailUrl(videoUid: string): string {
  return `https://customer-67f80l16ue00rili.cloudflarestream.com/${videoUid}/thumbnails/thumbnail.jpg`;
}

/**
 * 检查视频处理状态
 * 注意：这是一个模拟实现，实际应该通过后端 API 查询
 *
 * @param videoUid Stream 视频 UID
 * @returns 视频信息
 */
export async function getStreamVideoStatus(videoUid: string): Promise<StreamVideoResponse> {
  console.log('Getting video status for:', videoUid);
  console.log('Note: This is a mock implementation');

  // 返回模拟状态
  return {
    uid: videoUid,
    thumbnail: `https://customer-67f80l16ue00rili.cloudflarestream.com/${videoUid}/thumbnails/thumbnail.jpg`,
    playback: {
      hls: `https://customer-67f80l16ue00rili.cloudflarestream.com/${videoUid}/manifest/video.m3u8`,
      dash: `https://customer-67f80l16ue00rili.cloudflarestream.com/${videoUid}/manifest/video.mpd`,
    },
    preview: '',
    ready: true,
    status: {
      state: 'ready',
      pctComplete: '100',
    },
  };
}

