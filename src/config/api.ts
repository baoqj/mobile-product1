/**
 * API Configuration
 * Centralized configuration for all API endpoints
 *
 * All API calls now go through the unified JobUmi API:
 * https://api.jobumi.com/api/v1/*
 */

// ============================================================================
// Unified API Base URL
// ============================================================================

/**
 * Main JobUmi API Base URL
 * All endpoints are now unified under this single API
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://api.jobumi.com';

/**
 * API Version prefix
 */
export const API_VERSION = '/api/v1';

/**
 * Full API URL with version
 */
export const API_URL = `${API_BASE_URL}${API_VERSION}`;

// ============================================================================
// Legacy API URLs (for backward compatibility during migration)
// ============================================================================

/**
 * @deprecated Use API_URL instead
 * JD Generator API - now unified under /api/v1/jd/*
 */
export const JD_GEN_API_BASE_URL = API_BASE_URL;

/**
 * @deprecated Use API_URL instead
 * CV Extractor API - now unified under /api/v1/cv/*
 */
export const CV_API_BASE_URL = API_BASE_URL;

/**
 * @deprecated Use API_URL instead
 * ASR API - now unified under /api/v1/asr/*
 */
export const ASR_API_BASE_URL = API_BASE_URL;

// ============================================================================
// API Endpoints
// ============================================================================

/**
 * API endpoint paths organized by module
 */
export const API_ENDPOINTS = {
  // Authentication
  auth: {
    register: `${API_VERSION}/auth/register`,
    login: `${API_VERSION}/auth/login`,
    logout: `${API_VERSION}/auth/logout`,
    refresh: `${API_VERSION}/auth/refresh`,
    session: `${API_VERSION}/auth/session`,
    signup: `${API_VERSION}/auth/signup`,
    forgotPassword: `${API_VERSION}/auth/forgot-password`,
    resetPassword: `${API_VERSION}/auth/reset-password`,
    changePassword: `${API_VERSION}/auth/change-password`,
    oauth: (provider: string) => `${API_VERSION}/auth/oauth/${provider}`,
  },

  // Users
  users: {
    me: `${API_VERSION}/users/me`,
    profile: `${API_VERSION}/users/me/profile`,
    avatar: `${API_VERSION}/users/me/avatar`,
    byId: (id: string) => `${API_VERSION}/users/${id}`,
    candidateProfiles: (userId: string) => `${API_VERSION}/users/${userId}/candidate-profiles`,
    candidateProfile: (userId: string, profileId: string) =>
      `${API_VERSION}/users/${userId}/candidate-profiles/${profileId}`,
    applications: (userId: string) => `${API_VERSION}/users/${userId}/applications`,
    notifications: (userId: string) => `${API_VERSION}/users/${userId}/notifications`,
    aggregatedNotifications: (userId: string) => `${API_VERSION}/users/${userId}/notifications/aggregated`,
  },

  // Companies
  companies: {
    list: `${API_VERSION}/companies`,
    byId: (id: string) => `${API_VERSION}/companies/${id}`,
    jobs: (companyId: string) => `${API_VERSION}/companies/${companyId}/jobs`,
    job: (companyId: string, jobId: string) => `${API_VERSION}/companies/${companyId}/jobs/${jobId}`,
    logo: (companyId: string) => `${API_VERSION}/companies/${companyId}/logo`,
    video: (companyId: string) => `${API_VERSION}/companies/${companyId}/video`,
  },

  // Jobs
  jobs: {
    list: `${API_VERSION}/jobs`,
    byId: (id: string) => `${API_VERSION}/jobs/${id}`,
    applications: (jobId: string) => `${API_VERSION}/jobs/${jobId}/applications`,
    video: (jobId: string) => `${API_VERSION}/jobs/${jobId}/video`,
    publish: (jobId: string) => `${API_VERSION}/jobs/${jobId}/publish`,
    close: (jobId: string) => `${API_VERSION}/jobs/${jobId}/close`,
  },

  // Applications
  applications: {
    list: `${API_VERSION}/applications`,
    byId: (id: string) => `${API_VERSION}/applications/${id}`,
    status: (id: string) => `${API_VERSION}/applications/${id}/status`,
  },

  // Recruiter
  recruiter: {
    candidates: `${API_VERSION}/recruiter/candidates`,
  },

  // CV (Resume)
  cv: {
    upload: `${API_VERSION}/cv/upload`,
    byId: (docId: string) => `${API_VERSION}/cv/${docId}`,
    status: (docId: string) => `${API_VERSION}/cv/${docId}/status`,
    text: (docId: string) => `${API_VERSION}/cv/${docId}/text`,
    results: (docId: string) => `${API_VERSION}/cv/${docId}/results`,
    tags: (docId: string) => `${API_VERSION}/cv/${docId}/tags`,
    bio: (docId: string) => `${API_VERSION}/cv/${docId}/bio`,
    translate: (docId: string) => `${API_VERSION}/cv/${docId}/translate`,
    delete: `${API_VERSION}/cv/delete`,
    list: `${API_VERSION}/cv/list`,
    videoUpload: `${API_VERSION}/cv/video/upload`,
    video: (cvId: string) => `${API_VERSION}/cv/${cvId}/video`,
  },

  // JD (Job Description)
  jd: {
    extractTags: (batchFolder: string) => `${API_VERSION}/jd/batch/${batchFolder}/extract-tags`,
    extractTagsForVideo: (videoId: string) => `${API_VERSION}/jd/${videoId}/extract-tags`,
    extractTagsById: (videoId: string) => `${API_VERSION}/jd/${videoId}/extract-tags`,
    generate: (batchFolder: string) => `${API_VERSION}/jd/batch/${batchFolder}/generate`,
    generateForVideo: (videoId: string) => `${API_VERSION}/jd/${videoId}/generate`,
    save: (videoId: string) => `${API_VERSION}/jd/${videoId}/save`,
    byVideoId: (videoId: string) => `${API_VERSION}/jd/${videoId}`,
    versions: (videoId: string) => `${API_VERSION}/jd/${videoId}/versions`,
    // Batch operations
    batch: (batchFolder: string) => `${API_VERSION}/jd/batch/${batchFolder}`,
    analysis: (batchFolder: string) => `${API_VERSION}/jd/batch/${batchFolder}/analysis`,
  },

  // ASR (Speech Recognition)
  asr: {
    transcribe: `${API_VERSION}/asr/transcribe`,
    byId: (jobId: string) => `${API_VERSION}/asr/${jobId}`,
    status: (jobId: string) => `${API_VERSION}/asr/${jobId}`,
    srt: (jobId: string) => `${API_VERSION}/asr/${jobId}/srt`,
    vtt: (jobId: string) => `${API_VERSION}/asr/${jobId}/vtt`,
    save: (jobId: string) => `${API_VERSION}/asr/${jobId}/save`,
    languages: `${API_VERSION}/asr/languages`,
  },

  // Storage
  storage: {
    uploadUrl: `${API_VERSION}/storage/upload-url`,
    upload: `${API_VERSION}/storage/upload`,
    uploadVideo: `${API_VERSION}/storage/upload-video`,
    list: `${API_VERSION}/storage/list`,
    file: (key: string) => `${API_VERSION}/storage/file/${key}`,
    delete: (key: string) => `${API_VERSION}/storage/file/${key}`,
  },

  // Feed (Video Content)
  feed: {
    base: `${API_VERSION}/feed`,
    create: `${API_VERSION}/feed`,
    list: `${API_VERSION}/feed`,
    byId: (id: string) => `${API_VERSION}/feed/${id}`,
    delete: (id: string) => `${API_VERSION}/feed/${id}`,
  },

  // Videos
  videos: {
    base: `${API_VERSION}/videos`,
    feed: `${API_VERSION}/video-feed`,
    list: `${API_VERSION}/videos`,
    byId: (id: string) => `${API_VERSION}/videos/${id}`,
    status: (entityId: string, category?: string) =>
      `${API_VERSION}/videos/status/${entityId}${category ? `?category=${category}` : ''}`,
    upload: {
      init: `${API_VERSION}/videos/upload/init`,
      tus: `${API_VERSION}/videos/upload/tus`,
      tusComplete: `${API_VERSION}/videos/upload/tus/complete`,
      complete: `${API_VERSION}/videos/upload/complete`,
      status: (videoId: string) => `${API_VERSION}/videos/upload/${videoId}/status`,
    },
    transcript: (videoId: string) => `${API_VERSION}/videos/${videoId}/transcript`,
    comments: (videoId: string) => `${API_VERSION}/videos/${videoId}/comments`,
  },

  // Notifications
  notifications: {
    list: `${API_VERSION}/notifications`,
    byId: (id: string) => `${API_VERSION}/notifications/${id}`,
    markRead: (id: string) => `${API_VERSION}/notifications/${id}/read`,
    markAllRead: `${API_VERSION}/notifications/read-all`,
    preferences: `${API_VERSION}/notifications/preferences`,
    devices: `${API_VERSION}/notifications/devices`,
  },

  // Chat
  chat: {
    conversations: `${API_VERSION}/chat/conversations`,
    conversation: (id: string) => `${API_VERSION}/chat/conversations/${id}`,
    messages: (conversationId: string) => `${API_VERSION}/chat/conversations/${conversationId}/messages`,
    token: `${API_VERSION}/chat/token`,
    config: `${API_VERSION}/chat/config`,
    unread: `${API_VERSION}/chat/unread`,
    read: `${API_VERSION}/chat/read`,
    link: `${API_VERSION}/chat/link`,
    linkById: (id: string) => `${API_VERSION}/chat/link/${id}`,
  },

  // AI Chat - AI-assisted message generation
  aiChat: {
    generate: `${API_VERSION}/ai-chat/generate`,
  },

  // Favorites
  favorites: {
    jobs: `${API_VERSION}/favorites/jobs`,
    job: (jobId: string) => `${API_VERSION}/favorites/jobs/${jobId}`,
    companies: `${API_VERSION}/favorites/companies`,
    company: (companyId: string) => `${API_VERSION}/favorites/companies/${companyId}`,
    candidates: `${API_VERSION}/favorites/candidates`,
    candidate: (candidateId: string) => `${API_VERSION}/favorites/candidates/${candidateId}`,
  },

  // Search
  search: {
    jobs: `${API_VERSION}/search/jobs`,
    companies: `${API_VERSION}/search/companies`,
    candidates: `${API_VERSION}/search/candidates`,
    suggest: `${API_VERSION}/search/suggest`,
  },

  // Admin
  admin: {
    jobs: `${API_VERSION}/admin/jobs`,
    job: (jobId: string) => `${API_VERSION}/admin/jobs/${jobId}`,
    candidateProfiles: `${API_VERSION}/admin/candidate-profiles`,
    candidateProfile: (profileId: string) => `${API_VERSION}/admin/candidate-profiles/${profileId}`,
  },
} as const;

// ============================================================================
// R2 Storage Configuration
// ============================================================================

/**
 * R2 Storage bucket configuration
 * All files are now stored in the unified 'jobumi-video' bucket
 */
export const R2_CONFIG = {
  bucketName: 'jobumi-video',
  publicBaseUrl: 'https://pub-7fc266b98e2e4a48a6b002be81c86539.r2.dev',

  // Storage paths matching backend structure
  paths: {
    company: {
      video: 'company/video',
      audio: 'company/audio',
      thumbnails: 'company/thumbnails',
      pics: 'company/pics',
      transcript: 'company/transcript',
      subtitle: 'company/subtitle',
    },
    candidate: {
      video: 'candidate/video',
      audio: 'candidate/audio',
      thumbnails: 'candidate/thumbnails',
      pics: 'candidate/pics',
      transcript: 'candidate/transcript',
      subtitle: 'candidate/subtitle',
    },
    jd: {
      video: 'jd/video',
      audio: 'jd/audio',
      thumbnails: 'jd/thumbnails',
      pics: 'jd/pics',
      transcript: 'jd/transcript',
      jdResult: 'jd/jd_result',
      subtitle: 'jd/subtitle',
    },
    cv: {
      document: 'cv/document',
      video: 'cv/video',
      audio: 'cv/audio',
      thumbnails: 'cv/thumbnails',
      pics: 'cv/pics',
      transcript: 'cv/transcript',
      cvResult: 'cv/cv_result',
      subtitle: 'cv/subtitle',
    },
    moment: {
      video: 'moment/video',
      audio: 'moment/audio',
      thumbnails: 'moment/thumbnails',
      pics: 'moment/pics',
      transcript: 'moment/transcript',
      subtitle: 'moment/subtitle',
    },
    course: {
      video: 'course/video',
      audio: 'course/audio',
      thumbnails: 'course/thumbnails',
      pics: 'course/pics',
      transcript: 'course/transcript',
      subtitle: 'course/subtitle',
    },
    pics: {
      logos: 'pics/logos',
      watermarks: 'pics/watermarks',
      avatars: 'pics/avatars',
    },
  },
} as const;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Build full API URL from endpoint path
 * If endpoint already starts with /api/v1, use API_BASE_URL
 * Otherwise, use API_URL (with /api/v1 prefix)
 */
export function buildApiUrl(endpoint: string): string {
  // If endpoint already has /api/v1 prefix, use base URL
  if (endpoint.startsWith('/api/v1') || endpoint.startsWith('api/v1')) {
    if (endpoint.startsWith('/')) {
      return `${API_BASE_URL}${endpoint}`;
    }
    return `${API_BASE_URL}/${endpoint}`;
  }
  // Otherwise, add /api/v1 prefix
  if (endpoint.startsWith('/')) {
    return `${API_URL}${endpoint}`;
  }
  return `${API_URL}/${endpoint}`;
}

/**
 * Build R2 public URL for a file key
 */
export function buildR2Url(key: string): string {
  return `${R2_CONFIG.publicBaseUrl}/${key}`;
}

/**
 * Get storage path for a specific type and category
 */
export function getStoragePath(
  type: 'company' | 'jd' | 'cv' | 'moment' | 'course' | 'pics',
  category: string
): string {
  const paths = R2_CONFIG.paths[type];
  if (paths && category in paths) {
    return (paths as Record<string, string>)[category];
  }
  return `${type}/${category}`;
}

