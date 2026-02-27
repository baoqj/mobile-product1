import { useRef, useCallback } from 'react';
import { incrementJobVideoViews } from '@/src/services/api';

/**
 * 视频观看统计规则：
 * 1. 播放超过 10 秒
 * 2. 或播放超过 50% 的视频时长
 * 只要满足任一条件，就计为一次有效播放
 */

const VIEW_THRESHOLD_SECONDS = 10; // 10秒阈值
const VIEW_THRESHOLD_PERCENT = 0.5; // 50%阈值

interface VideoPlaybackState {
  startTime: number | null; // 开始播放的时间戳
  playedDuration: number; // 累计播放时长（秒）
  videoDuration: number | null; // 视频总时长（秒）
  isPlaying: boolean;
  hasCountedView: boolean; // 是否已经计入观看次数
}

/**
 * Hook 用于追踪视频播放时间并在达到阈值时增加观看次数
 *
 * 使用方法：
 * 1. 调用 startTracking(jobId, videoDuration) 开始追踪
 * 2. 调用 stopTracking(jobId) 暂停追踪
 * 3. 调用 resetTracking(jobId) 重置追踪状态
 */
export function useVideoViewTracker() {
  // 存储每个视频的播放状态
  const trackingState = useRef<Map<string, VideoPlaybackState>>(new Map());
  const intervalRefs = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  /**
   * 检查并记录视频观看
   */
  const checkAndRecordView = useCallback((jobId: string) => {
    const state = trackingState.current.get(jobId);
    if (!state || state.hasCountedView) return;

    const { playedDuration, videoDuration } = state;

    // 检查是否达到阈值
    const reachedTimeThreshold = playedDuration >= VIEW_THRESHOLD_SECONDS;
    const reachedPercentThreshold = videoDuration && videoDuration > 0
      ? (playedDuration / videoDuration) >= VIEW_THRESHOLD_PERCENT
      : false;

    if (reachedTimeThreshold || reachedPercentThreshold) {
      console.log(`👁️ [VIEW_TRACKER] Recording view for job ${jobId}:`, {
        playedDuration,
        videoDuration,
        reachedTimeThreshold,
        reachedPercentThreshold,
      });

      // 标记为已计入
      state.hasCountedView = true;
      trackingState.current.set(jobId, state);

      // 调用 API 增加观看次数
      incrementJobVideoViews(jobId);
    }
  }, []);

  /**
   * 开始追踪视频播放
   * @param jobId 职位ID
   * @param videoDuration 视频总时长（秒），可选
   */
  const startTracking = useCallback((jobId: string, videoDuration?: number) => {
    let state = trackingState.current.get(jobId);

    // 如果已经计入观看次数，不再追踪
    if (state?.hasCountedView) {
      console.log(`👁️ [VIEW_TRACKER] Already counted view for ${jobId}, skipping`);
      return;
    }

    // 如果已经在播放中，不重复开始
    if (state?.isPlaying) {
      return;
    }

    // 初始化或更新状态
    if (!state) {
      state = {
        startTime: Date.now(),
        playedDuration: 0,
        videoDuration: videoDuration ?? null,
        isPlaying: true,
        hasCountedView: false,
      };
    } else {
      state.startTime = Date.now();
      state.isPlaying = true;
      if (videoDuration !== undefined) {
        state.videoDuration = videoDuration;
      }
    }

    trackingState.current.set(jobId, state);

    console.log(`▶️ [VIEW_TRACKER] Started tracking for ${jobId}, duration: ${videoDuration ?? 'unknown'}s`);

    // 每秒检查一次是否达到阈值
    const interval = setInterval(() => {
      const currentState = trackingState.current.get(jobId);
      if (!currentState || !currentState.isPlaying || !currentState.startTime) {
        return;
      }

      // 更新累计播放时长
      const elapsed = (Date.now() - currentState.startTime) / 1000;
      currentState.playedDuration += elapsed;
      currentState.startTime = Date.now(); // 重置开始时间以计算下一秒

      trackingState.current.set(jobId, currentState);

      // 检查是否达到阈值
      checkAndRecordView(jobId);

      // 如果已计入观看，清除定时器
      if (currentState.hasCountedView) {
        clearInterval(interval);
        intervalRefs.current.delete(jobId);
      }
    }, 1000);

    // 清除之前的定时器
    const prevInterval = intervalRefs.current.get(jobId);
    if (prevInterval) {
      clearInterval(prevInterval);
    }
    intervalRefs.current.set(jobId, interval);
  }, [checkAndRecordView]);

  /**
   * 停止追踪视频播放（暂停或切换视频时调用）
   */
  const stopTracking = useCallback((jobId: string) => {
    const state = trackingState.current.get(jobId);
    if (!state || !state.isPlaying) return;

    // 更新累计播放时长
    if (state.startTime) {
      const elapsed = (Date.now() - state.startTime) / 1000;
      state.playedDuration += elapsed;
    }

    state.isPlaying = false;
    state.startTime = null;
    trackingState.current.set(jobId, state);

    // 清除定时器
    const interval = intervalRefs.current.get(jobId);
    if (interval) {
      clearInterval(interval);
      intervalRefs.current.delete(jobId);
    }

    console.log(`⏸️ [VIEW_TRACKER] Stopped tracking for ${jobId}, total: ${state.playedDuration.toFixed(1)}s`);

    // 停止时也检查一次
    checkAndRecordView(jobId);
  }, [checkAndRecordView]);

  /**
   * 重置视频的追踪状态（用于重新计数，通常不需要调用）
   */
  const resetTracking = useCallback((jobId: string) => {
    trackingState.current.delete(jobId);
    const interval = intervalRefs.current.get(jobId);
    if (interval) {
      clearInterval(interval);
      intervalRefs.current.delete(jobId);
    }
    console.log(`🔄 [VIEW_TRACKER] Reset tracking for ${jobId}`);
  }, []);

  /**
   * 更新视频时长（如果初始时长未知，后来获取到了可以更新）
   */
  const updateVideoDuration = useCallback((jobId: string, videoDuration: number) => {
    const state = trackingState.current.get(jobId);
    if (state) {
      state.videoDuration = videoDuration;
      trackingState.current.set(jobId, state);
      console.log(`📐 [VIEW_TRACKER] Updated duration for ${jobId}: ${videoDuration}s`);
      // 更新时长后检查是否已达到阈值
      checkAndRecordView(jobId);
    }
  }, [checkAndRecordView]);

  /**
   * 检查视频是否已经计入观看次数
   */
  const hasCountedView = useCallback((jobId: string): boolean => {
    const state = trackingState.current.get(jobId);
    return state?.hasCountedView ?? false;
  }, []);

  /**
   * 清理所有追踪状态（组件卸载时调用）
   */
  const cleanup = useCallback(() => {
    intervalRefs.current.forEach((interval) => clearInterval(interval));
    intervalRefs.current.clear();
    trackingState.current.clear();
    console.log(`🧹 [VIEW_TRACKER] Cleaned up all tracking states`);
  }, []);

  return {
    startTracking,
    stopTracking,
    resetTracking,
    updateVideoDuration,
    hasCountedView,
    cleanup,
  };
}
