/**
 * Cloudflare R2 Storage Service
 *
 * All storage API calls now go through the unified JobUmi API:
 * https://api.jobumi.com/api/v1/storage/*
 *
 * API 文档: JobUmi-App/PRD/API/API-Reference.md
 *
 * 用于从 jobumi-video bucket 获取视频和缩略图
 */

import { API_ENDPOINTS, buildApiUrl, R2_CONFIG, buildR2Url, getStoragePath } from '@/src/config/api';

// R2 配置 (使用统一配置)
const R2_ACCOUNT_ID = '062e57f28565d961fb519fc3452dda6c';
const R2_BUCKET_NAME = R2_CONFIG.bucketName;
const R2_PUBLIC_BASE_URL = R2_CONFIG.publicBaseUrl;

// 目录路径 (使用统一配置)
const VIDEO_DIR = 'video';
const THUMBNAIL_DIR = 'thumbnails';

export interface VideoFile {
  id: string;
  name: string;
  videoUrl: string;
  thumbnailUrl: string;
}

/**
 * 获取视频 URL
 */
export function getVideoUrl(filename: string): string {
  return `${R2_PUBLIC_BASE_URL}/${VIDEO_DIR}/${filename}`;
}

/**
 * 获取缩略图 URL
 */
export function getThumbnailUrl(filename: string): string {
  // 假设缩略图文件名与视频文件名相同，只是扩展名不同
  const thumbnailName = filename.replace(/\.(mp4|mov|avi)$/i, '.jpg');
  return `${R2_PUBLIC_BASE_URL}/${THUMBNAIL_DIR}/${thumbnailName}`;
}

/**
 * 验证 URL 是否可访问
 */
async function validateUrl(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch (error) {
    return false;
  }
}

/**
 * 从 R2 获取视频列表
 * GET /api/v1/storage/list
 *
 * 使用统一 API 获取存储文件列表
 */
export async function getVideosFromR2(): Promise<VideoFile[]> {
  try {
    console.log('🔄 Fetching videos from R2 via unified API...');

    // 使用统一 API 获取视频列表
    const listUrl = `${buildApiUrl(API_ENDPOINTS.storage.list)}?prefix=${VIDEO_DIR}/`;
    console.log('[R2] List URL:', listUrl);

    const response = await fetch(listUrl);

    if (response.ok) {
      const data = await response.json();
      if (data.files && Array.isArray(data.files)) {
        const videos: VideoFile[] = data.files.map((file: any, index: number) => ({
          id: file.id || `r2-${index}`,
          name: file.name || file.key,
          videoUrl: file.url || buildR2Url(file.key),
          thumbnailUrl: file.thumbnailUrl || getThumbnailUrl(file.name || file.key),
        }));
        console.log(`✅ Found ${videos.length} videos from R2 API`);
        return videos;
      }
    }

    // 回退方案：使用预定义的视频列表
    console.log('⚠️ API not available, using fallback video list');
    const videoFiles = ['01.mp4', '02.mp4', '03.mp4', '04.mp4', '05.mp4', '06.mp4'];

    const videos: VideoFile[] = videoFiles.map((filename, i) => ({
      id: `r2-${i}`,
      name: filename,
      videoUrl: getVideoUrl(filename),
      thumbnailUrl: getThumbnailUrl(filename),
    }));

    console.log(`✅ Found ${videos.length} videos from fallback list`);
    return videos;
  } catch (error) {
    console.error('❌ Error fetching videos from R2:', error);
    return [];
  }
}

/**
 * 从 R2 公开目录索引获取视频列表（如果启用了目录列表）
 */
export async function getVideosFromPublicIndex(): Promise<VideoFile[]> {
  try {
    const indexUrl = `${R2_PUBLIC_BASE_URL}/${VIDEO_DIR}/`;
    const response = await fetch(indexUrl);

    if (!response.ok) {
      console.warn('Public directory listing not enabled');
      return [];
    }

    const html = await response.text();
    
    // 解析 HTML 目录列表，提取 .mp4 文件
    const videoRegex = /href=["']([^"']*\.mp4)["']/gi;
    const matches = html.matchAll(videoRegex);
    
    const videos: VideoFile[] = [];
    let index = 0;

    for (const match of matches) {
      const filename = match[1].split('/').pop() || match[1];
      
      if (filename && !videos.some(v => v.name === filename)) {
        videos.push({
          id: `r2-${index}`,
          name: filename,
          videoUrl: getVideoUrl(filename),
          thumbnailUrl: getThumbnailUrl(filename),
        });
        index++;
      }
    }

    return videos;
  } catch (error) {
    console.error('Error fetching from public index:', error);
    return [];
  }
}

/**
 * 获取 R2 配置信息
 */
export function getR2Config() {
  return {
    accountId: R2_ACCOUNT_ID,
    bucketName: R2_BUCKET_NAME,
    publicBaseUrl: R2_PUBLIC_BASE_URL,
    videoDir: VIDEO_DIR,
    thumbnailDir: THUMBNAIL_DIR,
  };
}

