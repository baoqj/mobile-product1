import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Video } from 'expo-av';
import { toggleJobLike, toggleJobBookmark, toggleFeedLike, toggleFeedBookmark } from '../services/api';
import { useAuthStore } from './auth-store';
import { useJobStore } from './job-store';

// 视频播放器注册信息
interface RegisteredVideo {
  ref: React.RefObject<Video | null>;
  pause: () => void; // 暂停回调
}

interface VideoState {
  // 全局静音状态
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
  toggleMute: () => void;

  // 喜欢的视频 ID 集合 (心形按钮，服务器同步)
  likeIds: Set<string>;
  toggleLike: (id: string) => Promise<{ liked: boolean; likesCount: number } | null>;
  isLiked: (id: string) => boolean;
  setLikeIds: (ids: string[]) => void;

  // 收藏的职位 ID 集合 (书签按钮，服务器同步)
  bookmarkIds: Set<string>;
  toggleBookmark: (id: string) => Promise<{ bookmarked: boolean; bookmarksCount: number } | null>;
  isBookmarked: (id: string) => boolean;
  setBookmarkIds: (ids: string[]) => void;

  // Feed 专用的点赞和收藏方法 (用于 my_skill, my_company 等)
  feedLikeIds: Set<string>;
  toggleFeedLike: (id: string) => Promise<{ liked: boolean; likesCount: number } | null>;
  isFeedLiked: (id: string) => boolean;
  setFeedLikeIds: (ids: string[]) => void;

  feedBookmarkIds: Set<string>;
  toggleFeedBookmark: (id: string) => Promise<{ bookmarked: boolean } | null>;
  isFeedBookmarked: (id: string) => boolean;
  setFeedBookmarkIds: (ids: string[]) => void;

  // 🔥 全局视频播放管理
  activeVideoId: string | null; // 当前正在播放的视频唯一标识
  registeredVideos: Map<string, RegisteredVideo>; // 注册的视频播放器

  // 注册视频播放器
  registerVideo: (id: string, ref: React.RefObject<Video | null>, pause: () => void) => void;
  // 注销视频播放器
  unregisterVideo: (id: string) => void;
  // 设置当前活动视频（会自动暂停其他所有视频）
  setActiveVideo: (id: string | null) => Promise<void>;
  // 暂停所有视频
  pauseAllVideos: () => Promise<void>;
  // 检查指定视频是否是当前活动视频
  isActiveVideo: (id: string) => boolean;

  // 初始化
  initialize: () => Promise<void>;
  reset: () => Promise<void>;
}

const STORAGE_KEYS = {
  MUTED: '@video_muted',
  LIKES: '@video_likes',
  BOOKMARKS: '@video_bookmarks',
  FEED_LIKES: '@feed_likes',
  FEED_BOOKMARKS: '@feed_bookmarks',
};

export const useVideoStore = create<VideoState>((set, get) => ({
  isMuted: false,
  likeIds: new Set<string>(),
  bookmarkIds: new Set<string>(),
  feedLikeIds: new Set<string>(),
  feedBookmarkIds: new Set<string>(),
  activeVideoId: null,
  registeredVideos: new Map<string, RegisteredVideo>(),

  setIsMuted: (muted: boolean) => {
    set({ isMuted: muted });
    AsyncStorage.setItem(STORAGE_KEYS.MUTED, JSON.stringify(muted));
  },

  toggleMute: () => {
    const newMuted = !get().isMuted;
    set({ isMuted: newMuted });
    AsyncStorage.setItem(STORAGE_KEYS.MUTED, JSON.stringify(newMuted));
  },

  // Like 方法 (服务器同步)
  toggleLike: async (id: string) => {
    const { likeIds } = get();
    const token = useAuthStore.getState().sessionToken;

    // 先乐观更新本地状态
    const newSet = new Set(likeIds);
    const wasLiked = newSet.has(id);

    if (wasLiked) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }

    set({ likeIds: newSet });
    AsyncStorage.setItem(STORAGE_KEYS.LIKES, JSON.stringify(Array.from(newSet)));

    // 调用后端 API 同步
    try {
      const result = await toggleJobLike(id, token || undefined);
      // 根据服务器响应更新本地状态
      if (result.liked !== !wasLiked) {
        const correctedSet = new Set(likeIds);
        if (result.liked) {
          correctedSet.add(id);
        } else {
          correctedSet.delete(id);
        }
        set({ likeIds: correctedSet });
        AsyncStorage.setItem(STORAGE_KEYS.LIKES, JSON.stringify(Array.from(correctedSet)));
      }
      // Update job counts in job store
      useJobStore.getState().updateJobCounts(id, { likesCount: result.likesCount });
      return result;
    } catch (error) {
      console.error('Failed to toggle like:', error);
      // 回滚本地状态
      set({ likeIds });
      AsyncStorage.setItem(STORAGE_KEYS.LIKES, JSON.stringify(Array.from(likeIds)));
      return null;
    }
  },

  isLiked: (id: string) => {
    return get().likeIds.has(id);
  },

  setLikeIds: (ids: string[]) => {
    set({ likeIds: new Set(ids) });
    AsyncStorage.setItem(STORAGE_KEYS.LIKES, JSON.stringify(ids));
  },

  // Bookmark 方法 (服务器同步)
  toggleBookmark: async (id: string) => {
    const { bookmarkIds } = get();
    const token = useAuthStore.getState().sessionToken;

    // 先乐观更新本地状态
    const newSet = new Set(bookmarkIds);
    const wasBookmarked = newSet.has(id);

    if (wasBookmarked) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }

    set({ bookmarkIds: newSet });
    AsyncStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(Array.from(newSet)));

    // 调用后端 API 同步
    try {
      const result = await toggleJobBookmark(id, token || undefined);
      // 根据服务器响应更新本地状态
      if (result.bookmarked !== !wasBookmarked) {
        const correctedSet = new Set(bookmarkIds);
        if (result.bookmarked) {
          correctedSet.add(id);
        } else {
          correctedSet.delete(id);
        }
        set({ bookmarkIds: correctedSet });
        AsyncStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(Array.from(correctedSet)));
      }
      // Update job counts in job store
      useJobStore.getState().updateJobCounts(id, { bookmarksCount: result.bookmarksCount });
      return result;
    } catch (error) {
      console.error('Failed to toggle bookmark:', error);
      // 回滚本地状态
      set({ bookmarkIds });
      AsyncStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(Array.from(bookmarkIds)));
      return null;
    }
  },

  isBookmarked: (id: string) => {
    return get().bookmarkIds.has(id);
  },

  setBookmarkIds: (ids: string[]) => {
    set({ bookmarkIds: new Set(ids) });
    AsyncStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(ids));
  },

  // =====================================================
  // Feed 专用的点赞和收藏方法 (用于 my_skill, my_company 等)
  // =====================================================

  // Feed Like 方法
  toggleFeedLike: async (id: string) => {
    const { feedLikeIds } = get();
    const token = useAuthStore.getState().sessionToken;

    // 先乐观更新本地状态
    const newSet = new Set(feedLikeIds);
    const wasLiked = newSet.has(id);

    if (wasLiked) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }

    set({ feedLikeIds: newSet });
    AsyncStorage.setItem(STORAGE_KEYS.FEED_LIKES, JSON.stringify(Array.from(newSet)));

    // 调用后端 API 同步
    try {
      const result = await toggleFeedLike(id, token || undefined);
      // 根据服务器响应更新本地状态
      if (result.liked !== !wasLiked) {
        const correctedSet = new Set(feedLikeIds);
        if (result.liked) {
          correctedSet.add(id);
        } else {
          correctedSet.delete(id);
        }
        set({ feedLikeIds: correctedSet });
        AsyncStorage.setItem(STORAGE_KEYS.FEED_LIKES, JSON.stringify(Array.from(correctedSet)));
      }
      return result;
    } catch (error) {
      console.error('Failed to toggle feed like:', error);
      // 回滚本地状态
      set({ feedLikeIds });
      AsyncStorage.setItem(STORAGE_KEYS.FEED_LIKES, JSON.stringify(Array.from(feedLikeIds)));
      return null;
    }
  },

  isFeedLiked: (id: string) => {
    return get().feedLikeIds.has(id);
  },

  setFeedLikeIds: (ids: string[]) => {
    set({ feedLikeIds: new Set(ids) });
    AsyncStorage.setItem(STORAGE_KEYS.FEED_LIKES, JSON.stringify(ids));
  },

  // Feed Bookmark 方法
  toggleFeedBookmark: async (id: string) => {
    const { feedBookmarkIds } = get();
    const token = useAuthStore.getState().sessionToken;

    // 先乐观更新本地状态
    const newSet = new Set(feedBookmarkIds);
    const wasBookmarked = newSet.has(id);

    if (wasBookmarked) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }

    set({ feedBookmarkIds: newSet });
    AsyncStorage.setItem(STORAGE_KEYS.FEED_BOOKMARKS, JSON.stringify(Array.from(newSet)));

    // 调用后端 API 同步
    try {
      const result = await toggleFeedBookmark(id, token || undefined);
      // 根据服务器响应更新本地状态
      if (result.bookmarked !== !wasBookmarked) {
        const correctedSet = new Set(feedBookmarkIds);
        if (result.bookmarked) {
          correctedSet.add(id);
        } else {
          correctedSet.delete(id);
        }
        set({ feedBookmarkIds: correctedSet });
        AsyncStorage.setItem(STORAGE_KEYS.FEED_BOOKMARKS, JSON.stringify(Array.from(correctedSet)));
      }
      return result;
    } catch (error) {
      console.error('Failed to toggle feed bookmark:', error);
      // 回滚本地状态
      set({ feedBookmarkIds });
      AsyncStorage.setItem(STORAGE_KEYS.FEED_BOOKMARKS, JSON.stringify(Array.from(feedBookmarkIds)));
      return null;
    }
  },

  isFeedBookmarked: (id: string) => {
    return get().feedBookmarkIds.has(id);
  },

  setFeedBookmarkIds: (ids: string[]) => {
    set({ feedBookmarkIds: new Set(ids) });
    AsyncStorage.setItem(STORAGE_KEYS.FEED_BOOKMARKS, JSON.stringify(ids));
  },

  // 🔥 注册视频播放器
  registerVideo: (id: string, ref: React.RefObject<Video | null>, pause: () => void) => {
    const { registeredVideos } = get();
    const newMap = new Map(registeredVideos);
    newMap.set(id, { ref, pause });
    set({ registeredVideos: newMap });
    console.log(`[VideoStore] Registered video: ${id}, total: ${newMap.size}`);
  },

  // 🔥 注销视频播放器
  unregisterVideo: (id: string) => {
    const { registeredVideos, activeVideoId } = get();
    const newMap = new Map(registeredVideos);
    newMap.delete(id);
    // 如果注销的是当前活动视频，清除 activeVideoId
    const newActiveId = activeVideoId === id ? null : activeVideoId;
    set({ registeredVideos: newMap, activeVideoId: newActiveId });
    console.log(`[VideoStore] Unregistered video: ${id}, remaining: ${newMap.size}`);
  },

  // 🔥 设置当前活动视频（会自动暂停其他所有视频）
  setActiveVideo: async (id: string | null) => {
    const { registeredVideos, activeVideoId } = get();

    // 如果已经是当前活动视频，不做任何事
    if (id === activeVideoId) return;

    console.log(`[VideoStore] Setting active video: ${id}, previous: ${activeVideoId}`);

    // 暂停所有其他视频
    const pausePromises: Promise<unknown>[] = [];
    registeredVideos.forEach((video, videoId) => {
      if (videoId !== id) {
        try {
          // 调用暂停回调
          video.pause();
          // 尝试直接暂停视频
          if (video.ref.current) {
            pausePromises.push(
              video.ref.current.pauseAsync?.().catch(() => {})
            );
          }
        } catch (e) {
          console.log(`[VideoStore] Error pausing video ${videoId}:`, e);
        }
      }
    });

    // 等待所有暂停操作完成
    await Promise.all(pausePromises);

    // 更新活动视频
    set({ activeVideoId: id });
  },

  // 🔥 暂停所有视频
  pauseAllVideos: async () => {
    const { registeredVideos } = get();
    console.log(`[VideoStore] Pausing all ${registeredVideos.size} videos`);

    const pausePromises: Promise<unknown>[] = [];
    registeredVideos.forEach((video, videoId) => {
      try {
        // 调用暂停回调
        video.pause();
        // 尝试直接暂停视频
        if (video.ref.current) {
          pausePromises.push(
            video.ref.current.pauseAsync?.().catch(() => {})
          );
          pausePromises.push(
            video.ref.current.stopAsync?.().catch(() => {})
          );
        }
      } catch (e) {
        console.log(`[VideoStore] Error pausing video ${videoId}:`, e);
      }
    });

    await Promise.all(pausePromises);
    set({ activeVideoId: null });
  },

  // 🔥 检查指定视频是否是当前活动视频
  isActiveVideo: (id: string) => {
    return get().activeVideoId === id;
  },

  initialize: async () => {
    try {
      // 加载静音状态
      const mutedStr = await AsyncStorage.getItem(STORAGE_KEYS.MUTED);
      if (mutedStr !== null) {
        set({ isMuted: JSON.parse(mutedStr) });
      }

      // 加载喜欢列表 (本地缓存)
      const likesStr = await AsyncStorage.getItem(STORAGE_KEYS.LIKES);
      if (likesStr !== null) {
        const likesArray = JSON.parse(likesStr);
        set({ likeIds: new Set(likesArray) });
      }

      // 加载收藏列表 (本地缓存)
      const bookmarksStr = await AsyncStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      if (bookmarksStr !== null) {
        const bookmarksArray = JSON.parse(bookmarksStr);
        set({ bookmarkIds: new Set(bookmarksArray) });
      }

      // 加载 Feed 喜欢列表 (本地缓存)
      const feedLikesStr = await AsyncStorage.getItem(STORAGE_KEYS.FEED_LIKES);
      if (feedLikesStr !== null) {
        const feedLikesArray = JSON.parse(feedLikesStr);
        set({ feedLikeIds: new Set(feedLikesArray) });
      }

      // 加载 Feed 收藏列表 (本地缓存)
      const feedBookmarksStr = await AsyncStorage.getItem(STORAGE_KEYS.FEED_BOOKMARKS);
      if (feedBookmarksStr !== null) {
        const feedBookmarksArray = JSON.parse(feedBookmarksStr);
        set({ feedBookmarkIds: new Set(feedBookmarksArray) });
      }
    } catch (error) {
      console.error('Failed to load video preferences:', error);
    }
  },

  reset: async () => {
    // 先暂停所有视频
    await get().pauseAllVideos();

    set({
      isMuted: false,
      likeIds: new Set<string>(),
      bookmarkIds: new Set<string>(),
      feedLikeIds: new Set<string>(),
      feedBookmarkIds: new Set<string>(),
      activeVideoId: null,
      registeredVideos: new Map<string, RegisteredVideo>(),
    });
    try {
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.MUTED),
        AsyncStorage.removeItem(STORAGE_KEYS.LIKES),
        AsyncStorage.removeItem(STORAGE_KEYS.BOOKMARKS),
        AsyncStorage.removeItem(STORAGE_KEYS.FEED_LIKES),
        AsyncStorage.removeItem(STORAGE_KEYS.FEED_BOOKMARKS),
      ]);
    } catch (error) {
      console.error('Failed to clear video preferences:', error);
    }
  },
}));

