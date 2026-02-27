/**
 * Notification API Service
 *
 * API calls for managing user notifications
 * Base URL: https://api.jobumi.com/api/v1/
 */

import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

export interface NotificationData {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: string | null; // JSON string with additional data
  read: boolean;
  createdAt: string;
}

export interface ParsedNotificationData {
  applicationId?: string;
  jobId?: string;
  jobTitle?: string;
  companyName?: string;
  oldStatus?: string;
  newStatus?: string;
  // Message notification data
  channelId?: string;
  unreadCount?: number;
  senderId?: string;
  senderName?: string;
  // Moment notification data
  feedId?: string;
  authorId?: string;
  authorName?: string;
  contentPreview?: string;
  // System notification data
  version?: string;
}

/**
 * Get all notifications for a user (basic stored notifications)
 */
export async function getUserNotifications(
  userId: string,
  token?: string
): Promise<NotificationData[]> {
  const url = buildApiUrl(API_ENDPOINTS.users.notifications(userId));

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to get notifications: ${response.status}`);
  }

  return response.json();
}

/**
 * Get aggregated notifications from all sources
 * This includes:
 * - Stored notifications (application status updates)
 * - Unread message notifications
 * - New application notifications (for recruiters)
 * - New Moment notifications from contacts
 * - System notifications
 */
export async function getAggregatedNotifications(
  userId: string,
  token?: string
): Promise<NotificationData[]> {
  const url = buildApiUrl(API_ENDPOINTS.users.aggregatedNotifications(userId));
  console.log('[NotificationAPI] Fetching aggregated notifications from:', url);

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  });

  console.log('[NotificationAPI] Response status:', response.status);

  if (!response.ok) {
    // Fallback to basic notifications if aggregated endpoint fails
    const errorText = await response.text();
    console.warn('[NotificationAPI] Aggregated endpoint failed:', response.status, errorText);
    console.warn('[NotificationAPI] Falling back to basic notifications');
    return getUserNotifications(userId, token);
  }

  const data = await response.json();
  console.log('[NotificationAPI] Received data:', JSON.stringify(data).substring(0, 500));
  return data;
}

/**
 * Mark a notification as read
 */
export async function markNotificationAsRead(
  userId: string,
  notificationId: string,
  token?: string
): Promise<NotificationData> {
  const url = buildApiUrl(`${API_ENDPOINTS.users.notifications(userId)}/${notificationId}`);

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
    body: JSON.stringify({ read: true }),
  });

  if (!response.ok) {
    throw new Error(`Failed to mark notification as read: ${response.status}`);
  }

  return response.json();
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsAsRead(
  userId: string,
  token?: string
): Promise<void> {
  const url = buildApiUrl(`${API_ENDPOINTS.users.notifications(userId)}/read-all`);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to mark all notifications as read: ${response.status}`);
  }
}

/**
 * Delete a notification
 */
export async function deleteNotification(
  userId: string,
  notificationId: string,
  token?: string
): Promise<void> {
  const url = buildApiUrl(`${API_ENDPOINTS.users.notifications(userId)}/${notificationId}`);

  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to delete notification: ${response.status}`);
  }
}

/**
 * Get unread notification count
 */
export async function getUnreadNotificationCount(
  userId: string,
  token?: string
): Promise<number> {
  const notifications = await getUserNotifications(userId, token);
  return notifications.filter(n => !n.read).length;
}

/**
 * Parse notification data JSON
 */
export function parseNotificationData(dataString?: string | null): ParsedNotificationData | null {
  if (!dataString) return null;
  try {
    return JSON.parse(dataString);
  } catch {
    return null;
  }
}

