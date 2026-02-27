/**
 * Application API Service
 *
 * API calls for managing job applications
 * Base URL: https://api.jobumi.com/api/v1/
 */

import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';
import type { ApplicationStatus } from '@/src/types/application';

export interface ApplicationData {
  id: string;
  jobId: string;
  userId: string;
  profileId: string;
  status: ApplicationStatus;
  coverLetter?: string | null;
  seenByRecruiter: boolean;
  profileSnapshot?: any;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationWithDetails extends ApplicationData {
  jobTitle?: string;
  companyName?: string;
  companyLogo?: string;
  jobLocation?: string;
}

/**
 * Create a new application for a job
 */
export async function createApplication(
  jobId: string,
  profileId: string,
  coverLetter?: string,
  token?: string
): Promise<ApplicationData> {
  const url = buildApiUrl(API_ENDPOINTS.jobs.applications(jobId));

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
    body: JSON.stringify({ profileId, coverLetter }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `Failed to create application: ${response.status}`);
  }

  return response.json();
}

/**
 * Get applications for a specific job (Recruiter only)
 */
export async function getJobApplications(
  jobId: string,
  token?: string
): Promise<ApplicationData[]> {
  const url = buildApiUrl(API_ENDPOINTS.jobs.applications(jobId));
  console.log('🌐 [API] getJobApplications URL:', url);
  console.log('🔑 [API] getJobApplications token present:', !!token);

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  });

  console.log('📡 [API] getJobApplications response status:', response.status);

  if (!response.ok) {
    const errorBody = await response.text().catch(() => 'Unable to read error body');
    console.error('❌ [API] getJobApplications error body:', errorBody);
    throw new Error(`Failed to get applications: ${response.status} - ${errorBody}`);
  }

  const data = await response.json();
  console.log('✅ [API] getJobApplications returned:', data.length, 'applications');
  return data;
}

/**
 * Get applications for the current user (Candidate only)
 */
export async function getUserApplications(
  userId: string,
  token?: string
): Promise<ApplicationData[]> {
  const url = buildApiUrl(API_ENDPOINTS.users.applications(userId));

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to get user applications: ${response.status}`);
  }

  return response.json();
}

/**
 * Get application details by ID
 */
export async function getApplicationById(
  applicationId: string,
  token?: string
): Promise<ApplicationData> {
  const url = buildApiUrl(API_ENDPOINTS.applications.byId(applicationId));

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to get application: ${response.status}`);
  }

  return response.json();
}

/**
 * Update application status
 */
export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus,
  token?: string
): Promise<ApplicationData> {
  const url = buildApiUrl(API_ENDPOINTS.applications.status(applicationId));

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `Failed to update status: ${response.status}`);
  }

  return response.json();
}

/**
 * Get all candidates across all recruiter's job offers
 */
export async function getRecruiterCandidates(
  search?: string,
  token?: string
): Promise<ApplicationWithDetails[]> {
  let url = buildApiUrl(API_ENDPOINTS.recruiter.candidates);
  if (search && search.trim()) {
    url += `?search=${encodeURIComponent(search.trim())}`;
  }
  console.log('🌐 [API] getRecruiterCandidates URL:', url);

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => 'Unable to read error body');
    console.error('❌ [API] getRecruiterCandidates error:', errorBody);
    throw new Error(`Failed to get recruiter candidates: ${response.status}`);
  }

  const data = await response.json();
  console.log('✅ [API] getRecruiterCandidates returned:', data.length, 'candidates');
  return data;
}

/**
 * Withdraw an application (Candidate only)
 */
export async function withdrawApplication(
  applicationId: string,
  token?: string
): Promise<ApplicationData> {
  return updateApplicationStatus(applicationId, 'withdrawn', token);
}

