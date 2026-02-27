/**
 * Notification Store
 *
 * Manages system notifications for the user
 */

import { create } from 'zustand';
import {
  getUserNotifications,
  getAggregatedNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  type NotificationData,
} from '@/src/services/notification-api';
import { useAuthStore } from './auth-store';

interface NotificationState {
  notifications: NotificationData[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;

  // Actions
  loadNotifications: (userId: string) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  removeNotification: (notificationId: string) => Promise<void>;
  refreshNotifications: () => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,

  loadNotifications: async (userId: string) => {
    set({ isLoading: true, error: null });

    try {
      const token = useAuthStore.getState().sessionToken;
      console.log('[NotificationStore] Loading notifications for user:', userId);
      console.log('[NotificationStore] Token available:', !!token);

      // Use aggregated notifications to get real-time data from all sources
      const notifications = await getAggregatedNotifications(userId, token || undefined);

      console.log('[NotificationStore] Received notifications:', notifications.length);
      console.log('[NotificationStore] Notification types:', notifications.map(n => n.type));

      // Sort by createdAt descending (newest first)
      const sorted = notifications.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      const unreadCount = sorted.filter(n => !n.read).length;
      console.log('[NotificationStore] Unread count:', unreadCount);

      set({ notifications: sorted, unreadCount, isLoading: false });
    } catch (error) {
      console.error('[NotificationStore] Failed to load notifications:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to load notifications',
        isLoading: false,
      });
    }
  },

  markAsRead: async (notificationId: string) => {
    const { notifications } = get();
    const user = useAuthStore.getState().user;
    const token = useAuthStore.getState().sessionToken;

    if (!user) return;

    try {
      await markNotificationAsRead(user.id, notificationId, token || undefined);

      // Update local state
      const updated = notifications.map(n =>
        n.id === notificationId ? { ...n, read: true } : n
      );
      const unreadCount = updated.filter(n => !n.read).length;

      set({ notifications: updated, unreadCount });
    } catch (error) {
      console.error('[NotificationStore] Failed to mark as read:', error);
    }
  },

  markAllAsRead: async () => {
    const { notifications } = get();
    const user = useAuthStore.getState().user;
    const token = useAuthStore.getState().sessionToken;

    if (!user) return;

    try {
      await markAllNotificationsAsRead(user.id, token || undefined);

      // Update local state
      const updated = notifications.map(n => ({ ...n, read: true }));
      set({ notifications: updated, unreadCount: 0 });
    } catch (error) {
      console.error('[NotificationStore] Failed to mark all as read:', error);
    }
  },

  removeNotification: async (notificationId: string) => {
    const { notifications } = get();
    const user = useAuthStore.getState().user;
    const token = useAuthStore.getState().sessionToken;

    if (!user) return;

    try {
      await deleteNotification(user.id, notificationId, token || undefined);

      // Update local state
      const updated = notifications.filter(n => n.id !== notificationId);
      const unreadCount = updated.filter(n => !n.read).length;

      set({ notifications: updated, unreadCount });
    } catch (error) {
      console.error('[NotificationStore] Failed to delete notification:', error);
    }
  },

  refreshNotifications: async () => {
    const user = useAuthStore.getState().user;
    if (user) {
      await get().loadNotifications(user.id);
    }
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set({
      notifications: [],
      unreadCount: 0,
      isLoading: false,
      error: null,
    });
  },
}));

