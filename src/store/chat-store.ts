/**
 * Chat Store - Stream Chat 状态管理
 * 处理连接状态、channel 管理和未读消息计数
 */

import { create } from 'zustand';
import { Channel, Event } from 'stream-chat';
import {
  getStreamClient,
  connectStreamUser,
  disconnectStreamUser,
  getOrCreateDirectChannel,
  getOrCreateJobChannel,
  StreamUser,
} from '@/src/services/stream-chat';
import { useAuthStore } from './auth-store';
import { API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

interface ChannelUnreadInfo {
  channelId: string;
  unreadCount: number;
  lastReadAt: string | null;
}

interface ChatState {
  // 连接状态
  isConnected: boolean;
  isConnecting: boolean;
  connectionError: string | null;

  // 当前 channel
  currentChannel: Channel | null;

  // 未读计数
  totalUnreadCount: number;
  channelUnreads: ChannelUnreadInfo[];

  // Actions
  connect: (user: StreamUser) => Promise<void>;
  disconnect: () => Promise<void>;
  openDirectChat: (userId: string, userName?: string) => Promise<Channel>;
  openJobChat: (jobId: string, jobTitle: string, memberIds: string[]) => Promise<Channel>;
  setCurrentChannel: (channel: Channel | null) => void;
  clearCurrentChannel: () => void;

  // 未读消息管理
  refreshUnreadCount: () => Promise<void>;
  markChannelAsRead: (channelId: string) => Promise<void>;
  getUnreadCount: () => number;
}

export const useChatStore = create<ChatState>((set, get) => ({
  // 初始状态
  isConnected: false,
  isConnecting: false,
  connectionError: null,
  currentChannel: null,
  totalUnreadCount: 0,
  channelUnreads: [],

  /**
   * 连接到 Stream Chat
   */
  connect: async (user: StreamUser) => {
    // 如果已经在连接或已连接，跳过
    if (get().isConnecting || get().isConnected) {
      console.log('[ChatStore] Already connecting or connected');
      return;
    }
    
    set({ isConnecting: true, connectionError: null });
    
    try {
      await connectStreamUser(user);
      
      // 监听未读消息变化
      const client = getStreamClient();
      
      client.on((event: Event) => {
        if (event.total_unread_count !== undefined) {
          set({ totalUnreadCount: event.total_unread_count });
        }
      });
      
      // 获取初始未读数
      const initialUnread = (client.user as any)?.total_unread_count || 0;
      
      set({
        isConnected: true,
        isConnecting: false,
        totalUnreadCount: initialUnread,
      });
      
      console.log('[ChatStore] Connected successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Connection failed';
      console.error('[ChatStore] Connection error:', errorMessage);
      set({
        connectionError: errorMessage,
        isConnecting: false,
        isConnected: false,
      });
      throw error;
    }
  },

  /**
   * 断开连接
   */
  disconnect: async () => {
    try {
      await disconnectStreamUser();
      set({
        isConnected: false,
        currentChannel: null,
        totalUnreadCount: 0,
        connectionError: null,
      });
      console.log('[ChatStore] Disconnected');
    } catch (error) {
      console.error('[ChatStore] Disconnect error:', error);
    }
  },

  /**
   * 打开 1v1 私聊
   */
  openDirectChat: async (userId: string, userName?: string) => {
    if (!get().isConnected) {
      throw new Error('Not connected to chat');
    }
    
    const channel = await getOrCreateDirectChannel(userId, userName);
    set({ currentChannel: channel });
    return channel;
  },

  /**
   * 打开 Job 相关聊天
   */
  openJobChat: async (jobId: string, jobTitle: string, memberIds: string[]) => {
    if (!get().isConnected) {
      throw new Error('Not connected to chat');
    }
    
    const channel = await getOrCreateJobChannel(jobId, jobTitle, memberIds);
    set({ currentChannel: channel });
    return channel;
  },

  /**
   * 设置当前 channel
   */
  setCurrentChannel: (channel: Channel | null) => {
    set({ currentChannel: channel });
  },

  /**
   * 清除当前 channel
   */
  clearCurrentChannel: () => {
    set({ currentChannel: null });
  },

  /**
   * 从后端刷新未读消息计数
   */
  refreshUnreadCount: async () => {
    const sessionToken = useAuthStore.getState().getSessionToken();
    if (!sessionToken) {
      console.log('[ChatStore] No session token for refresh unread');
      return;
    }

    try {
      const response = await fetch(buildApiUrl(API_ENDPOINTS.chat.unread), {
        headers: {
          'Authorization': `Bearer ${sessionToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        set({
          totalUnreadCount: data.totalUnread,
          channelUnreads: data.channels,
        });
        console.log('[ChatStore] Unread count refreshed:', data.totalUnread);
      }
    } catch (error) {
      console.error('[ChatStore] Failed to refresh unread count:', error);
    }
  },

  /**
   * 标记 channel 为已读
   */
  markChannelAsRead: async (channelId: string) => {
    const sessionToken = useAuthStore.getState().getSessionToken();
    if (!sessionToken) return;

    try {
      const response = await fetch(buildApiUrl(API_ENDPOINTS.chat.read), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ channelId }),
      });

      if (response.ok) {
        // 更新本地状态
        const { channelUnreads } = get();
        const updatedUnreads = channelUnreads.map(c =>
          c.channelId === channelId ? { ...c, unreadCount: 0 } : c
        );
        const newTotal = updatedUnreads.reduce((sum, c) => sum + c.unreadCount, 0);

        set({
          channelUnreads: updatedUnreads,
          totalUnreadCount: newTotal,
        });
        console.log('[ChatStore] Channel marked as read:', channelId);
      }
    } catch (error) {
      console.error('[ChatStore] Failed to mark channel as read:', error);
    }
  },

  /**
   * 获取当前未读消息数
   */
  getUnreadCount: () => {
    return get().totalUnreadCount;
  },
}));

