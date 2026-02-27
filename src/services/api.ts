/**
 * API Service for JobUmi Mobile App
 *
 * All API calls now go through the unified JobUmi API:
 * https://api.jobumi.com/api/v1/*
 *
 * API Documentation: JobUmi-App/PRD/API/API-Reference.md
 */

import { API_BASE_URL, API_ENDPOINTS, buildApiUrl, R2_CONFIG } from '@/src/config/api';

// UUID generator for React Native (crypto.randomUUID() is not available)
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Development mode flag - set to true to use mock data
const USE_MOCK_DATA = process.env.EXPO_PUBLIC_USE_MOCK === 'true';

// Debug: Log configuration on module load
console.log('🔧 API Configuration:', {
  API_BASE_URL,
  USE_MOCK_DATA,
  EXPO_PUBLIC_USE_MOCK: process.env.EXPO_PUBLIC_USE_MOCK,
});

export interface RegisterRequest {
  email: string;
  password: string;
  roles: string[]; // e.g., ['candidate'] or ['recruiter']
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface User {
  id: string;
  email: string;
  name?: string;
  image?: string; // User's avatar URL
  roles: string[];
  role?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  token?: string;
  message?: string;
  exp?: number;
}

// Video Feed Types
export interface VideoFeedItem {
  id: string;
  key: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  thumbnail: string;
  videoUrl: string;
  thumbnailUrl: string;
  aspectRatio?: string;
  createdAt?: string;
  // Counts
  videoViews?: number;
  likesCount?: number;
  bookmarksCount?: number;
  sharesCount?: number;
  commentsCount?: number;
  // 发布者信息 (用于 My Skill/My Company)
  userId?: string;
  userName?: string;
  userAvatar?: string;
  videoType?: string;
  ownerRole?: string;
}

export interface VideoFeedResponse {
  items: VideoFeedItem[];
  total: number;
}

function parseNumericValue(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function buildSalaryDisplayFromJob(job: any): string {
  if (typeof job?.salary === 'string' && job.salary.trim()) {
    return job.salary;
  }

  const salaryMin = parseNumericValue(job?.salaryMin);
  const salaryMax = parseNumericValue(job?.salaryMax);
  const currency = (job?.salaryCurrency || 'USD') as string;
  const symbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';

  if (salaryMin != null && salaryMax != null) {
    return `${symbol}${salaryMin.toLocaleString()} - ${symbol}${salaryMax.toLocaleString()}`;
  }
  if (salaryMin != null) {
    return `${symbol}${salaryMin.toLocaleString()}`;
  }
  if (salaryMax != null) {
    return `${symbol}${salaryMax.toLocaleString()}`;
  }
  return '';
}

function mapJobsPayloadToVideoFeed(payload: any): VideoFeedResponse {
  const docs = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.docs)
      ? payload.docs
      : [];

  const items: VideoFeedItem[] = docs
    .filter((job: any) => job && (job.videoUrl || job.thumbnailUrl))
    .map((job: any) => ({
      ...(job as any),
      id: job.id || generateUUID(),
      key: job.videoId || job.id || generateUUID(),
      title: job.title || 'Untitled Position',
      company: job.company || job.companyName || '',
      location: job.location || 'Remote',
      salary: buildSalaryDisplayFromJob(job),
      thumbnail: job.thumbnailUrl || job.thumbnail || '',
      videoUrl: job.videoUrl || '',
      thumbnailUrl: job.thumbnailUrl || job.thumbnail || '',
      aspectRatio:
        typeof job.aspectRatio === 'number' && job.aspectRatio > 0
          ? String(job.aspectRatio)
          : typeof job.aspectRatio === 'string' && job.aspectRatio.trim()
            ? job.aspectRatio.trim()
            : '2:3',
      createdAt: job.createdAt,
      videoViews: parseNumericValue(job.videoViews) ?? 0,
      likesCount: parseNumericValue(job.likesCount) ?? 0,
      bookmarksCount: parseNumericValue(job.bookmarksCount) ?? 0,
      sharesCount: parseNumericValue(job.sharesCount) ?? 0,
      commentsCount: parseNumericValue(job.commentsCount) ?? 0,
    }));

  return {
    items,
    total:
      parseNumericValue(payload?.totalDocs) ??
      parseNumericValue(payload?.total) ??
      items.length,
  };
}

async function getVideosFromJobsFallback(): Promise<VideoFeedResponse> {
  const jobsUrl = buildApiUrl(API_ENDPOINTS.jobs.list);
  console.warn('📹 [getVideos] video-feed route unavailable, falling back to jobs:', jobsUrl);

  const response = await fetch(jobsUrl, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const raw = await response.text().catch(() => '');
    let errorData: any = {};
    try {
      errorData = raw ? JSON.parse(raw) : {};
    } catch {
      errorData = { raw };
    }

    console.error('Get videos fallback (/jobs) error response:', {
      status: response.status,
      statusText: response.statusText,
      url: jobsUrl,
      ...errorData,
    });

    throw new Error(
      errorData.message ||
      errorData.error ||
      `Failed to fetch jobs fallback (${response.status})`
    );
  }

  const result = await response.json();
  const mapped = mapJobsPayloadToVideoFeed(result);
  console.log('📹 Jobs fallback mapped successfully:', mapped.total, 'videos');
  return mapped;
}

function extractJobsDocs(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.docs)) return payload.docs;
  if (Array.isArray(payload?.data)) return payload.data;
  if (payload?.doc && typeof payload.doc === 'object') return [payload.doc];
  return [];
}

function normalizeRouteParamValue(value: any): string {
  if (Array.isArray(value)) {
    const firstValid = value.find((v) => typeof v === 'string' && v.trim());
    return typeof firstValid === 'string' ? firstValid.trim() : '';
  }
  return typeof value === 'string' ? value.trim() : '';
}

async function getJobByIdFromJobsListFallback(jobId: string): Promise<any> {
  const normalizedJobId = normalizeRouteParamValue(jobId);
  const listUrl = `${buildApiUrl(API_ENDPOINTS.jobs.list)}?where[id][equals]=${encodeURIComponent(normalizedJobId)}&limit=1`;
  console.warn('📥 [getJobById] /jobs/:id unavailable, falling back to jobs list query:', listUrl);

  const response = await fetch(listUrl, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    },
  });

  if (!response.ok) {
    const raw = await response.text().catch(() => '');
    let errorData: any = {};
    try {
      errorData = raw ? JSON.parse(raw) : {};
    } catch {
      errorData = { raw };
    }

    console.error('Get job by ID fallback (/jobs list) error response:', {
      status: response.status,
      statusText: response.statusText,
      url: listUrl,
      ...errorData,
    });

    throw new Error(
      errorData.message ||
      errorData.error ||
      `Failed to fetch job via jobs list fallback (${response.status})`
    );
  }

  const result = await response.json();
  const docs = extractJobsDocs(result);
  const found = docs.find((job: any) => job?.id === normalizedJobId);

  if (!found) {
    // Some environments/proxies ignore Payload-style where[...] filters.
    // Retry with the plain published jobs list and locate the exact ID client-side.
    const broadListUrl = `${buildApiUrl(API_ENDPOINTS.jobs.list)}?limit=200`;
    console.warn('📥 [getJobById] Filter query was not honored, retrying broad jobs list lookup:', broadListUrl);

    const broadResponse = await fetch(broadListUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
      },
    });

    if (!broadResponse.ok) {
      const raw = await broadResponse.text().catch(() => '');
      let errorData: any = {};
      try {
        errorData = raw ? JSON.parse(raw) : {};
      } catch {
        errorData = { raw };
      }

      console.error('Get job by ID fallback (broad /jobs list) error response:', {
        status: broadResponse.status,
        statusText: broadResponse.statusText,
        url: broadListUrl,
        ...errorData,
      });

      throw new Error(
        errorData.message ||
        errorData.error ||
        `Failed to fetch job via broad jobs list fallback (${broadResponse.status})`
      );
    }

    const broadResult = await broadResponse.json();
    const broadDocs = extractJobsDocs(broadResult);
    const broadFound = broadDocs.find((job: any) => job?.id === normalizedJobId);

    if (!broadFound) {
      throw new Error(`Job not found in jobs list fallback (${normalizedJobId})`);
    }

    console.log('✅ Job fetched via broad jobs list fallback:', broadFound.id);
    return broadFound;
  }

  console.log('✅ Job fetched via jobs list fallback:', found.id);
  return found;
}

/**
 * Helper function to extract session token from Set-Cookie header
 */
function extractTokenFromHeaders(headers: Headers): string | undefined {
  const setCookie = headers.get('set-cookie');
  if (setCookie) {
    // Better Auth uses 'better-auth.session_token' cookie
    const match = setCookie.match(/better-auth\.session_token=([^;]+)/);
    if (match) {
      return match[1];
    }
  }
  return undefined;
}

/**
 * Register a new user using custom signup endpoint
 */
export async function registerUser(data: RegisterRequest): Promise<AuthResponse> {
  // Use mock data in development mode
  if (USE_MOCK_DATA) {
    console.log('🔧 MOCK MODE: Registering user:', { email: data.email, roles: data.roles });

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Create mock user
    const mockUser: User = {
      id: `mock-${Date.now()}`,
      email: data.email,
      roles: data.roles,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    console.log('✅ MOCK: Registration successful:', mockUser);

    return {
      user: mockUser,
      token: 'mock-jwt-token-' + Date.now(),
      message: 'User registered successfully (MOCK)',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    };
  }

  // Real API call using unified API
  try {
    const signupUrl = buildApiUrl(API_ENDPOINTS.auth.signup);
    console.log('Registering user:', { email: data.email, role: data.roles[0] });
    console.log('API URL:', signupUrl);

    // Use custom /signup endpoint that supports role parameter
    const response = await fetch(signupUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
      },
      body: JSON.stringify({
        email: data.email,
        password: data.password,
        role: data.roles[0] || 'candidate', // Send single role string
      }),
      credentials: 'include',
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Registration error response:', errorData);

      // Handle various error formats
      let errorMessage = 'Registration failed';
      if (typeof errorData.details === 'string') {
        errorMessage = errorData.details;
      } else if (typeof errorData.error === 'string') {
        errorMessage = errorData.error;
      } else if (errorData.error?.message) {
        // Parse Zod validation errors
        try {
          const zodErrors = JSON.parse(errorData.error.message);
          if (Array.isArray(zodErrors) && zodErrors.length > 0) {
            errorMessage = zodErrors.map((e: any) => e.message).join('. ');
          }
        } catch {
          errorMessage = errorData.error.message || JSON.stringify(errorData.error);
        }
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }

      throw new Error(errorMessage);
    }

    const result = await response.json();
    console.log('Registration successful:', result);

    // Extract session token from response or headers
    const sessionToken = result.token || extractTokenFromHeaders(response.headers);

    return {
      user: {
        id: result.user.id,
        email: result.user.email,
        roles: result.user.role ? [result.user.role] : data.roles,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      token: sessionToken,
      message: result.message || 'User registered successfully',
    };
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
}

/**
 * Login an existing user using Better Auth
 */
export async function loginUser(data: LoginRequest): Promise<AuthResponse> {
  // Use mock data in development mode
  if (USE_MOCK_DATA) {
    console.log('🔧 MOCK MODE: Logging in user:', data.email);

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Create mock user (in real app, would validate credentials)
    const mockUser: User = {
      id: `mock-${Date.now()}`,
      email: data.email,
      roles: ['candidate'], // Default to candidate for mock
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    console.log('✅ MOCK: Login successful:', mockUser);

    return {
      user: mockUser,
      token: 'mock-jwt-token-' + Date.now(),
      message: 'Login successful (MOCK)',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    };
  }

  // Real API call using unified API
  try {
    const loginUrl = buildApiUrl(API_ENDPOINTS.auth.login);
    console.log('Logging in user:', data.email);

    const response = await fetch(loginUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
      },
      body: JSON.stringify({
        email: data.email,
        password: data.password,
      }),
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      // Use console.log for expected business errors (wrong password, email not found)
      // to avoid showing red error box in Expo
      console.log('[LOGIN] Error response:', errorData);

      // Handle various error formats
      let errorMessage = 'Login failed';
      if (typeof errorData.details === 'string') {
        errorMessage = errorData.details;
      } else if (typeof errorData.error === 'string') {
        errorMessage = errorData.error;
      } else if (errorData.error?.message) {
        // Parse Zod validation errors
        try {
          const zodErrors = JSON.parse(errorData.error.message);
          if (Array.isArray(zodErrors) && zodErrors.length > 0) {
            errorMessage = zodErrors.map((e: any) => e.message).join('. ');
          }
        } catch {
          errorMessage = errorData.error.message || JSON.stringify(errorData.error);
        }
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }

      throw new Error(errorMessage);
    }

    const result = await response.json();
    console.log('[LOGIN] Success:', result.user?.email);
    console.log('[LOGIN] User data from server:', {
      name: result.user?.name,
      image: result.user?.image ? 'exists' : 'null'
    });

    return {
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,  // 🔥 FIX: Include name from server
        image: result.user.image,  // 🔥 FIX: Include image from server
        roles: result.user.role ? [result.user.role] : ['candidate'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      token: result.token,
      message: result.message || 'Login successful',
    };
  } catch (error) {
    // Use console.log for expected errors to avoid red error box
    console.log('[LOGIN] Error:', error instanceof Error ? error.message : error);
    throw error;
  }
}

/**
 * Get current user session using Better Auth
 */
export async function getCurrentUser(token?: string): Promise<User | null> {
  try {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com', // Required by Better Auth
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(buildApiUrl(API_ENDPOINTS.auth.session), {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      return null;
    }

    const result = await response.json();

    if (!result.user) {
      return null;
    }

    return {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
      image: result.user.image,
      roles: result.user.role ? [result.user.role] : ['candidate'],
      createdAt: result.user.createdAt,
      updatedAt: result.user.updatedAt,
    };
  } catch (error) {
    console.error('Get current user error:', error);
    return null;
  }
}

/**
 * Logout user using Better Auth
 */
export async function logoutUser(token?: string): Promise<void> {
  try {
    const headers: HeadersInit = {
      'Origin': 'https://jobumi.com', // Required by Better Auth
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    await fetch(buildApiUrl(API_ENDPOINTS.auth.logout), {
      method: 'POST',
      headers,
      credentials: 'include',
    });
  } catch (error) {
    console.error('Logout error:', error);
  }
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/**
 * Change user password
 */
export async function changePassword(data: ChangePasswordRequest, token: string): Promise<void> {
  try {
    console.log('🔐 Changing password...');

    const response = await fetch(buildApiUrl(API_ENDPOINTS.auth.changePassword), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      }),
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Change password error response:', errorData);

      // Handle specific error cases - check for password-related errors
      if (response.status === 400) {
        // Check if the error is about invalid current password
        const errorMessage = errorData.details || errorData.error || '';
        if (errorMessage.toLowerCase().includes('password') || errorMessage.toLowerCase().includes('incorrect')) {
          throw new Error('INVALID_CURRENT_PASSWORD');
        }
      }
      if (response.status === 401) {
        throw new Error('INVALID_CURRENT_PASSWORD');
      }
      throw new Error(errorData.message || errorData.error || 'Failed to change password');
    }

    console.log('✅ Password changed successfully');
  } catch (error) {
    console.error('Change password error:', error);
    throw error;
  }
}

/**
 * Get video feed from R2 bucket
 * Returns a list of videos repeated 10 times for extended scrolling
 */
export async function getVideos(): Promise<VideoFeedResponse> {
  try {
    const feedUrl = buildApiUrl(API_ENDPOINTS.videos.feed);
    console.log('📹 Fetching videos from:', feedUrl);

    const response = await fetch(feedUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const raw = await response.text().catch(() => '');
      let errorData: any = {};
      try {
        errorData = raw ? JSON.parse(raw) : {};
      } catch {
        errorData = { raw };
      }

      if (response.status === 404) {
        return await getVideosFromJobsFallback();
      }

      console.error('Get videos error response:', {
        status: response.status,
        statusText: response.statusText,
        url: feedUrl,
        ...errorData,
      });

      throw new Error(
        errorData.message ||
        errorData.error ||
        `Failed to fetch videos (${response.status})`
      );
    }

    const result = await response.json();

    if (!Array.isArray(result?.items) && (Array.isArray(result?.docs) || Array.isArray(result))) {
      const mapped = mapJobsPayloadToVideoFeed(result);
      console.log('📹 Video feed returned jobs-shaped payload, normalized:', mapped.total, 'videos');
      return mapped;
    }

    console.log('📹 Videos fetched successfully:', result.total, 'videos');

    return result;
  } catch (error) {
    console.error('Get videos error:', error);
    throw error;
  }
}

// =====================================================
// Job Offers API
// =====================================================

export interface JobOfferData {
  title: string;
  description: string;
  location?: string;

  // Salary fields
  salary?: number | string; // Display salary string or legacy number
  salaryMin?: number; // Minimum salary in base currency
  salaryMax?: number; // Maximum salary in base currency
  salaryCurrency?: string; // Currency code (USD, EUR, etc.)
  salaryPeriod?: string; // yearly, monthly, hourly
  salaryRange?: string; // Legacy field for display

  // Employment type
  type?: string; // full-time, part-time, contract, internship, freelance
  jobType?: string; // remote, hybrid, onsite
  status?: string; // draft, published, closed, expired

  // Company info
  company?: string;
  companyDescription?: string;
  companyVision?: string;

  // Job details
  responsibilities?: string[];
  requirements?: string[] | Array<{ skill: string; level: string }>;
  benefits?: string[];
  skills?: string[]; // Technical skills
  personalSkills?: string[]; // Soft skills

  // Video fields
  videoId?: string;
  streamUid?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  aspectRatio?: string; // e.g., "16:9", "9:16"
  videoDuration?: number; // Duration in seconds

  // Screening questions for candidates
  questions?: string[];

  // Timestamps
  expiresAt?: Date | string;
}

/**
 * Create a new job offer
 */
export async function createJob(companyId: string, data: JobOfferData, token?: string): Promise<any> {
  try {
    console.log('📤 Creating job offer:', data.title);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(buildApiUrl(API_ENDPOINTS.companies.jobs(companyId)), {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        id: generateUUID(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    });

    if (!response.ok) {
      // Try to get error as text first for debugging
      const errorText = await response.text();
      console.error('Create job error status:', response.status);
      console.error('Create job error text:', errorText);

      // Try to parse as JSON
      let errorData: any = {};
      try {
        errorData = JSON.parse(errorText);
      } catch (e) {
        // Not JSON, use raw text
        errorData = { error: errorText || `HTTP ${response.status}` };
      }

      throw new Error(errorData.error || `Failed to create job: ${response.status}`);
    }

    const result = await response.json();
    console.log('✅ Job created successfully:', result.id);
    return result;
  } catch (error) {
    console.error('Create job error:', error);
    throw error;
  }
}

/**
 * Get jobs for a company
 */
export async function getJobsByCompany(companyId: string, token?: string): Promise<any[]> {
  try {
    console.log('📥 Fetching jobs for company:', companyId);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(buildApiUrl(API_ENDPOINTS.companies.jobs(companyId)), {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Get jobs error response:', errorData);
      throw new Error(errorData.error || 'Failed to fetch jobs');
    }

    const result = await response.json();
    console.log('✅ Jobs fetched successfully:', result.length, 'jobs');
    return result;
  } catch (error) {
    console.error('Get jobs error:', error);
    throw error;
  }
}

/**
 * Delete a job (requires auth)
 */
export async function deleteJob(companyId: string, jobId: string, token: string): Promise<void> {
  try {
    console.log('🗑️ Deleting job:', jobId, 'from company:', companyId);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
      'Authorization': `Bearer ${token}`,
    };

    const response = await fetch(buildApiUrl(API_ENDPOINTS.companies.job(companyId, jobId)), {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Delete job error response:', errorData);
      throw new Error(errorData.error || 'Failed to delete job');
    }

    console.log('✅ Job deleted successfully:', jobId);
  } catch (error) {
    console.error('Delete job error:', error);
    throw error;
  }
}

/**
 * Update a job (requires auth)
 */
export async function updateJob(companyId: string, jobId: string, data: Partial<JobOfferData>, token: string): Promise<any> {
  try {
    console.log('📝 Updating job:', jobId, 'in company:', companyId);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
      'Authorization': `Bearer ${token}`,
    };

    const response = await fetch(buildApiUrl(API_ENDPOINTS.companies.job(companyId, jobId)), {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        ...data,
        updatedAt: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Update job error response:', JSON.stringify(errorData));

      // Handle various error formats including Zod validation errors
      let errorMessage = 'Failed to update job';
      if (typeof errorData.error === 'string') {
        errorMessage = errorData.error;
      } else if (errorData.error?.message) {
        // Parse Zod validation errors
        try {
          const zodErrors = JSON.parse(errorData.error.message);
          if (Array.isArray(zodErrors) && zodErrors.length > 0) {
            errorMessage = zodErrors.map((e: any) => `${e.path?.join('.')}: ${e.message}`).join('. ');
          }
        } catch {
          errorMessage = errorData.error.message || JSON.stringify(errorData.error);
        }
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }

      throw new Error(errorMessage);
    }

    const result = await response.json();
    console.log('✅ Job updated successfully:', result.id);
    return result;
  } catch (error) {
    console.error('Update job error:', error);
    throw error;
  }
}

/**
 * Get all published jobs (public API - no auth required)
 * Returns jobs sorted by creation date (newest first)
 */
export async function getAllPublishedJobs(): Promise<any[]> {
  try {
    console.log('📥 Fetching all published jobs...');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    const response = await fetch(buildApiUrl(API_ENDPOINTS.jobs.list), {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Get all jobs error response:', errorData);
      throw new Error(errorData.error || 'Failed to fetch jobs');
    }

    const result = await response.json();
    console.log('✅ All published jobs fetched successfully:', result.length, 'jobs');
    return result;
  } catch (error) {
    console.error('Get all jobs error:', error);
    throw error;
  }
}

/**
 * Get a single job by ID (public API - no auth required)
 * Returns job details including video information
 */
export async function getJobById(jobId: string): Promise<any> {
  try {
    const normalizedJobId = normalizeRouteParamValue(jobId);
    console.log('📥 Fetching job by ID:', normalizedJobId);

    if (!normalizedJobId) {
      throw new Error('Missing job ID');
    }

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    const byIdUrl = buildApiUrl(API_ENDPOINTS.jobs.byId(normalizedJobId));
    const response = await fetch(byIdUrl, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const raw = await response.text().catch(() => '');
      let errorData: any = {};
      try {
        errorData = raw ? JSON.parse(raw) : {};
      } catch {
        errorData = { raw };
      }

      if (response.status === 404) {
        return await getJobByIdFromJobsListFallback(normalizedJobId);
      }

      console.error('Get job by ID error response:', {
        status: response.status,
        statusText: response.statusText,
        url: byIdUrl,
        ...errorData,
      });
      throw new Error(errorData.message || errorData.error || `Failed to fetch job (${response.status})`);
    }

    const result = await response.json();
    const docs = extractJobsDocs(result);
    let normalizedResult = result;
    if (docs.length > 0) {
      normalizedResult = docs.find((job: any) => job?.id === normalizedJobId);
      if (!normalizedResult) {
        throw new Error(`Job not found in response payload (${normalizedJobId})`);
      }
    }
    console.log('✅ Job fetched successfully:', normalizedResult?.id || normalizedJobId);
    return normalizedResult;
  } catch (error) {
    console.error('Get job by ID error:', error);
    throw error;
  }
}

/**
 * Increment video view count for a job
 * POST /videos/job/{jobId}/view
 */
export async function incrementJobVideoViews(jobId: string): Promise<void> {
  try {
    console.log('👁️ Incrementing video views for job:', jobId);

    const url = buildApiUrl(`/videos/job/${jobId}/view`);
    console.log('👁️ [VIEW] Request URL:', url);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
      },
    });

    // 204 No Content is a success response
    if (response.status === 204) {
      console.log('✅ Video views incremented for job:', jobId);
      return;
    }

    // 404 means job not found in database - this is expected for cached/old data
    if (response.status === 404) {
      console.log('⚠️ [VIEW] Job not found in database (may be cached data):', jobId);
      return;
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.warn('⚠️ [VIEW] Failed to increment views:', response.status, errorData);
      // Don't throw - this is a non-critical operation
      return;
    }

    console.log('✅ Video views incremented for job:', jobId);
  } catch (error) {
    // Silent fail - view count is non-critical
    console.warn('Failed to increment video views:', error);
  }
}

// =====================================================
// Job Interactions API (Likes, Bookmarks, Shares)
// =====================================================

export interface JobInteractionStats {
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  videoViews: number;
  liked: boolean;
  bookmarked: boolean;
}

/**
 * Toggle like on a job (like/unlike)
 */
export async function toggleJobLike(jobId: string, token?: string): Promise<{ liked: boolean; likesCount: number }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Origin': 'https://jobumi.com',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(buildApiUrl(`/jobs/${jobId}/like`), {
    method: 'POST',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to toggle like');
  }

  return response.json();
}

/**
 * Toggle bookmark on a job (bookmark/unbookmark)
 */
export async function toggleJobBookmark(jobId: string, token?: string): Promise<{ bookmarked: boolean; bookmarksCount: number }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Origin': 'https://jobumi.com',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(buildApiUrl(`/jobs/${jobId}/bookmark`), {
    method: 'POST',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to toggle bookmark');
  }

  return response.json();
}

// =====================================================
// Feed Like/Bookmark API (用于 my_skill, my_company 等 Feed 类型)
// =====================================================

/**
 * Toggle like on a feed (like/unlike)
 */
export async function toggleFeedLike(feedId: string, token?: string): Promise<{ liked: boolean; likesCount: number }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Origin': 'https://jobumi.com',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(buildApiUrl(`/feed/${feedId}/like`), {
    method: 'POST',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to toggle feed like');
  }

  return response.json();
}

/**
 * Toggle bookmark on a feed (bookmark/unbookmark)
 */
export async function toggleFeedBookmark(feedId: string, token?: string): Promise<{ bookmarked: boolean }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Origin': 'https://jobumi.com',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(buildApiUrl(`/feed/${feedId}/bookmark`), {
    method: 'POST',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to toggle feed bookmark');
  }

  return response.json();
}

/**
 * Increment share count for a job
 */
export async function incrementJobShare(jobId: string): Promise<{ sharesCount: number }> {
  const response = await fetch(buildApiUrl(`/jobs/${jobId}/share`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to increment share');
  }

  return response.json();
}

/**
 * Get job interaction stats
 */
export async function getJobStats(jobId: string, token?: string): Promise<JobInteractionStats> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Origin': 'https://jobumi.com',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(buildApiUrl(`/jobs/${jobId}/stats`), {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to get job stats');
  }

  return response.json();
}

/**
 * Get batch interaction status for multiple jobs
 */
export async function getBatchJobInteractions(jobIds: string[], token?: string): Promise<{ likes: string[]; bookmarks: string[] }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Origin': 'https://jobumi.com',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(buildApiUrl('/jobs/interactions/batch'), {
    method: 'POST',
    headers,
    body: JSON.stringify({ jobIds }),
  });

  if (!response.ok) {
    return { likes: [], bookmarks: [] };
  }

  return response.json();
}

// =====================================================
// Candidate Profile API
// =====================================================

export interface CandidateProfileData {
  title: string;
  // Position applied for (from resume upload)
  positionApplied?: string;
  // Original CV/resume file name (e.g., "John-Doe.pdf")
  fileName?: string;
  bio?: string;
  skills?: string[];
  education?: Array<{
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate?: string;
  }>;
  experience?: Array<{
    company: string;
    position: string;
    description: string;
    startDate: string;
    endDate?: string;
  }>;
  languages?: Array<{
    language: string;
    proficiency: string;
  }>;
  preferredLocation?: string;
  preferredSalaryMin?: number;
  preferredSalaryMax?: number;
  preferredEmploymentType?: string;
  // Video fields
  videoUrl?: string;
  thumbnailUrl?: string;
  streamUid?: string;
}

/**
 * Create a candidate profile
 */
export async function createCandidateProfile(userId: string, data: CandidateProfileData, token?: string): Promise<any> {
  try {
    console.log('📤 Creating candidate profile:', data.title);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(buildApiUrl(API_ENDPOINTS.users.candidateProfiles(userId)), {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Create profile error response:', errorData);
      throw new Error(errorData.error || 'Failed to create profile');
    }

    const result = await response.json();
    console.log('✅ Profile created successfully:', result.id);
    return result;
  } catch (error) {
    console.error('Create profile error:', error);
    throw error;
  }
}

/**
 * Get candidate profiles for a user
 */
export async function getCandidateProfiles(userId: string, token?: string): Promise<any[]> {
  try {
    console.log('📥 Fetching candidate profiles for user:', userId);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(buildApiUrl(API_ENDPOINTS.users.candidateProfiles(userId)), {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Get profiles error response:', errorData);
      throw new Error(errorData.error || 'Failed to fetch profiles');
    }

    const result = await response.json();
    console.log('✅ Profiles fetched successfully:', result.length, 'profiles');
    return result;
  } catch (error) {
    console.error('Get profiles error:', error);
    throw error;
  }
}

/**
 * Update a candidate profile
 */
export async function updateCandidateProfile(userId: string, profileId: string, data: Partial<CandidateProfileData>, token?: string): Promise<any> {
  try {
    console.log('📤 Updating candidate profile:', profileId);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(buildApiUrl(API_ENDPOINTS.users.candidateProfile(userId, profileId)), {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Update profile error response:', errorData);
      throw new Error(errorData.error || 'Failed to update profile');
    }

    const result = await response.json();
    console.log('✅ Profile updated successfully:', result.id);
    return result;
  } catch (error) {
    console.error('Update profile error:', error);
    throw error;
  }
}

/**
 * Delete a candidate profile
 */
export async function deleteCandidateProfile(userId: string, profileId: string, token?: string): Promise<{ success: boolean }> {
  try {
    console.log('🗑️ Deleting candidate profile:', profileId);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(buildApiUrl(API_ENDPOINTS.users.candidateProfile(userId, profileId)), {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Delete profile error response:', errorData);
      throw new Error(errorData.error || 'Failed to delete profile');
    }

    console.log('✅ Profile deleted successfully');
    return { success: true };
  } catch (error) {
    console.error('Delete profile error:', error);
    throw error;
  }
}

// =====================================================
// Applications API
// =====================================================

/**
 * Create a job application
 */
export async function createApplication(
  jobId: string,
  profileId: string,
  coverLetter?: string,
  token?: string,
  answers?: Array<{ question: string; answer: string }>
): Promise<any> {
  try {
    console.log('📤 Creating application for job:', jobId);
    console.log('📝 With answers:', answers?.length || 0, 'questions');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(buildApiUrl(API_ENDPOINTS.jobs.applications(jobId)), {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        profileId,
        coverLetter,
        answers,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Create application error response:', errorData);
      throw new Error(errorData.error || 'Failed to create application');
    }

    const result = await response.json();
    console.log('✅ Application created successfully:', result.id);
    return result;
  } catch (error) {
    console.error('Create application error:', error);
    throw error;
  }
}

/**
 * Get applications for a user
 */
export async function getApplicationsByUser(userId: string, token?: string): Promise<any[]> {
  try {
    console.log('📥 Fetching applications for user:', userId);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Origin': 'https://jobumi.com',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(buildApiUrl(API_ENDPOINTS.users.applications(userId)), {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Get applications error response:', errorData);
      throw new Error(errorData.error || 'Failed to fetch applications');
    }

    const result = await response.json();
    console.log('✅ Applications fetched successfully:', result.length, 'applications');
    return result;
  } catch (error) {
    console.error('Get applications error:', error);
    throw error;
  }
}

// =====================================================
// Admin API
// =====================================================

/**
 * Admin: Get all jobs (including closed) - admin only
 */
export async function adminGetAllJobs(token: string): Promise<any[]> {
  try {
    console.log('📥 Admin fetching all jobs...');

    const response = await fetch(`${buildApiUrl(API_ENDPOINTS.admin.jobs)}?includeAll=true`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Admin get all jobs error response:', errorData);
      throw new Error(errorData.error || 'Failed to fetch jobs');
    }

    const result = await response.json();
    console.log('✅ Admin: All jobs fetched successfully:', result.length, 'jobs');
    return result;
  } catch (error) {
    console.error('Admin get all jobs error:', error);
    throw error;
  }
}

/**
 * Admin: Get all candidate profiles - admin only
 */
export async function adminGetAllProfiles(token: string): Promise<any[]> {
  try {
    console.log('📥 Admin fetching all candidate profiles...');

    const response = await fetch(buildApiUrl(API_ENDPOINTS.admin.candidateProfiles), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Admin get all profiles error response:', errorData);
      throw new Error(errorData.error || 'Failed to fetch profiles');
    }

    const result = await response.json();
    console.log('✅ Admin: All profiles fetched successfully:', result.length, 'profiles');
    return result;
  } catch (error) {
    console.error('Admin get all profiles error:', error);
    throw error;
  }
}

/**
 * Admin: Delete a job offer - admin only
 */
export async function adminDeleteJob(jobId: string, token: string): Promise<{ success: boolean; deletedFiles?: number }> {
  try {
    console.log('🗑️ Admin deleting job:', jobId);

    const response = await fetch(buildApiUrl(API_ENDPOINTS.admin.job(jobId)), {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Admin delete job error response:', errorData);
      throw new Error(errorData.error || 'Failed to delete job');
    }

    const result = await response.json();
    console.log('✅ Admin: Job deleted successfully');
    return result;
  } catch (error) {
    console.error('Admin delete job error:', error);
    throw error;
  }
}

/**
 * Admin: Delete a candidate profile - admin only
 */
export async function adminDeleteProfile(profileId: string, token: string): Promise<{ success: boolean; deletedFiles?: number }> {
  try {
    console.log('🗑️ Admin deleting profile:', profileId);

    const response = await fetch(buildApiUrl(API_ENDPOINTS.admin.candidateProfile(profileId)), {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Admin delete profile error response:', errorData);
      throw new Error(errorData.error || 'Failed to delete profile');
    }

    const result = await response.json();
    console.log('✅ Admin: Profile deleted successfully');
    return result;
  } catch (error) {
    console.error('Admin delete profile error:', error);
    throw error;
  }
}

/**
 * Get user by ID
 * Fetches user details from the API
 */
export async function getUserById(userId: string, token?: string): Promise<any> {
  try {
    console.log('📥 Fetching user by ID:', userId);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/v1/users/${userId}`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Get user error response:', errorData);
      throw new Error(errorData.error || 'Failed to get user');
    }

    const user = await response.json();
    console.log('✅ User fetched successfully:', user.name || user.email);
    return user;
  } catch (error) {
    console.error('Get user error:', error);
    throw error;
  }
}

/**
 * Update current user's profile
 * Updates name and/or image in the database
 */
export async function updateUserProfile(
  data: { name?: string; image?: string },
  token: string
): Promise<{ user: any; message: string }> {
  try {
    console.log('📤 Updating user profile:', data);

    const response = await fetch(buildApiUrl(API_ENDPOINTS.users.me), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const responseText = await response.text();
      console.error('Update user profile error - Status:', response.status);
      console.error('Update user profile error - Response:', responseText);
      let errorData: any = {};
      try {
        errorData = JSON.parse(responseText);
      } catch (e) {
        errorData = { raw: responseText };
      }
      throw new Error(errorData.error || errorData.message || `Failed to update profile (${response.status})`);
    }

    const result = await response.json();
    console.log('✅ User profile updated successfully');
    return result;
  } catch (error) {
    console.error('Update user profile error:', error);
    throw error;
  }
}

/**
 * Upload user avatar to R2 storage
 * Returns the public URL of the uploaded avatar
 */
export async function uploadUserAvatar(
  imageUri: string,
  userId: string,
  token: string,
  userRole: 'candidate' | 'recruiter' = 'candidate'
): Promise<{ url: string; key: string }> {
  try {
    console.log('📤 Uploading user avatar for user:', userId, 'role:', userRole);

    const formData = new FormData();

    // React Native FormData format
    // @ts-ignore - React Native special format
    formData.append('file', {
      uri: imageUri,
      type: 'image/jpeg',
      name: `${userId}.jpg`,
    });
    // Store in candidate/pics or company/pics based on user role
    const category = userRole === 'recruiter' ? 'company' : 'candidate';
    formData.append('category', category);
    formData.append('subCategory', 'pics');
    formData.append('entityId', userId);

    const response = await fetch(buildApiUrl(API_ENDPOINTS.storage.upload), {
      method: 'POST',
      headers: {
        'Origin': 'https://jobumi.com',
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Upload avatar error response:', errorData);
      throw new Error(errorData.error || 'Failed to upload avatar');
    }

    const result = await response.json();
    console.log('✅ Avatar uploaded successfully:', result.key);

    // Build public URL
    const publicUrl = `${R2_CONFIG.publicBaseUrl}/${result.key}`;

    return {
      url: publicUrl,
      key: result.key,
    };
  } catch (error) {
    console.error('Upload avatar error:', error);
    throw error;
  }
}
