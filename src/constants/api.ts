/**
 * API 配置文件
 *
 * 后端服务由 github/jobumi-api 项目提供
 * 部署在 Cloudflare Workers 上，名称为 jobumi-api
 *
 * 重要: 所有 API 调用都应该使用此文件导出的 API_BASE_URL
 * 正确的 API 地址通过 .env 文件中的 EXPO_PUBLIC_API_URL 配置
 */

// API 基础 URL - 从环境变量获取，确保使用正确的后端地址
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://api.jobumi.com';

// Payload CMS API 端点
export const API_ENDPOINTS = {
  // 认证相关
  auth: {
    register: '/api/users',              // POST - 注册新用户
    login: '/api/users/login',           // POST - 登录
    logout: '/api/users/logout',         // POST - 登出
    me: '/api/users/me',                 // GET - 获取当前用户
    refresh: '/api/users/refresh-token', // POST - 刷新 token
  },

  // 用户相关
  users: {
    base: '/api/users',                  // GET - 获取用户列表
    byId: (id: string) => `/api/users/${id}`,  // GET/PATCH/DELETE - 单个用户
  },

  // 职位相关
  jobs: {
    base: '/api/jobs',                   // GET - 获取职位列表, POST - 创建职位
    byId: (id: string) => `/api/jobs/${id}`,   // GET/PATCH/DELETE - 单个职位
    bySlug: (slug: string) => `/api/jobs?where[jobSlug][equals]=${slug}`, // GET - 通过 slug 获取
  },

  // 候选人资料相关
  profiles: {
    base: '/api/profiles',               // GET - 获取资料列表, POST - 创建资料
    byId: (id: string) => `/api/profiles/${id}`, // GET/PATCH/DELETE - 单个资料
    bySlug: (slug: string) => `/api/profiles?where[profileSlug][equals]=${slug}`, // GET - 通过 slug 获取
  },

  // 媒体文件相关
  media: {
    base: '/api/media',                  // GET - 获取媒体列表, POST - 上传文件
    byId: (id: string) => `/api/media/${id}`,  // GET/DELETE - 单个媒体
  },

  // 职位申请相关
  jobApplications: {
    base: '/api/job-applications',       // GET - 获取申请列表, POST - 创建申请
    byId: (id: string) => `/api/job-applications/${id}`, // GET/PATCH/DELETE - 单个申请
  },

  // 收藏职位相关
  savedJobs: {
    base: '/api/saved-jobs',             // GET - 获取收藏列表, POST - 收藏职位
    byId: (id: string) => `/api/saved-jobs/${id}`,  // DELETE - 取消收藏
  },

  // 关注资料相关
  profileFollows: {
    base: '/api/profile-follows',        // GET - 获取关注列表, POST - 关注资料
    byId: (id: string) => `/api/profile-follows/${id}`, // DELETE - 取消关注
  },

  // GraphQL API
  graphql: '/api/graphql',
};

// Cloudflare Stream 配置
export const STREAM_CONFIG = {
  customerCode: '67f80l16ue00rili',
  // 视频播放 URL 模板
  getPlaybackUrl: (videoUid: string) => 
    `https://customer-${STREAM_CONFIG.customerCode}.cloudflarestream.com/${videoUid}/manifest/video.m3u8`,
  // 视频缩略图 URL 模板
  getThumbnailUrl: (videoUid: string) => 
    `https://customer-${STREAM_CONFIG.customerCode}.cloudflarestream.com/${videoUid}/thumbnails/thumbnail.jpg`,
};

// API 请求辅助函数
export const apiRequest = async <T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message || `API request failed: ${response.status}`);
  }

  return response.json();
};

// 带认证的 API 请求
export const authenticatedRequest = async <T = any>(
  endpoint: string,
  token: string,
  options: RequestInit = {}
): Promise<T> => {
  return apiRequest<T>(endpoint, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${token}`,
    },
  });
};

// 文件上传请求
export const uploadFile = async (
  file: File | Blob,
  token: string,
  onProgress?: (progress: number) => void
): Promise<any> => {
  const formData = new FormData();
  formData.append('file', file);

  const url = `${API_BASE_URL}${API_ENDPOINTS.media.base}`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = (e.loaded / e.total) * 100;
          onProgress(progress);
        }
      });
    }

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        reject(new Error(`Upload failed: ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Upload failed'));
    });

    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.send(formData);
  });
};

