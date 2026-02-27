import { create } from 'zustand';

// 使用 any 类型以兼容不同的 Job 类型定义
type Job = any;

// 从全屏视频页面返回时要执行的操作类型
export type FullscreenReturnAction = 'showLoginModal' | 'showShareModal' | 'showComments' | 'goToApply' | null;

// 从全屏视频页面返回时的参数
export interface FullscreenReturnParams {
  action: FullscreenReturnAction;
  jobId: string;
  loginMessage?: string;
}

interface JobState {
  jobs: Job[];
  selectedJob: Job | null;
  currentJobIndex: number;
  // 从全屏视频页面返回时的参数
  fullscreenReturnParams: FullscreenReturnParams | null;

  // Actions
  setJobs: (jobs: Job[]) => void;
  setSelectedJob: (job: Job | null) => void;
  setCurrentJobIndex: (index: number) => void;
  getNextJob: () => Job | null;
  getPreviousJob: () => Job | null;
  reset: () => void;
  // Update job counts (likes, bookmarks, shares, comments)
  updateJobCounts: (jobId: string, counts: Partial<{
    likesCount: number;
    bookmarksCount: number;
    sharesCount: number;
    commentsCount: number;
  }>) => void;
  // 设置从全屏返回时的参数
  setFullscreenReturnParams: (params: FullscreenReturnParams | null) => void;
  // 消费并清除返回参数
  consumeFullscreenReturnParams: () => FullscreenReturnParams | null;
}

export const useJobStore = create<JobState>((set, get) => ({
  jobs: [],
  selectedJob: null,
  currentJobIndex: -1,
  fullscreenReturnParams: null,

  // 设置从全屏返回时的参数
  setFullscreenReturnParams: (params: FullscreenReturnParams | null) => {
    set({ fullscreenReturnParams: params });
  },

  // 消费并清除返回参数（原子操作）
  consumeFullscreenReturnParams: () => {
    const params = get().fullscreenReturnParams;
    if (params) {
      set({ fullscreenReturnParams: null });
    }
    return params;
  },

  setJobs: (newJobs: Job[]) => {
    const state = get();
    // 合并计数：如果 store 中已有该 job 且计数更高，则保留 store 中的计数
    // 这样可以避免 API 刷新覆盖用户刚刚操作后的计数
    const mergedJobs = newJobs.map((newJob: Job) => {
      const existingJob = state.jobs.find((j: Job) => j.id === newJob.id);
      if (existingJob) {
        return {
          ...newJob,
          likesCount: Math.max(existingJob.likesCount || 0, newJob.likesCount || 0),
          bookmarksCount: Math.max(existingJob.bookmarksCount || 0, newJob.bookmarksCount || 0),
          sharesCount: Math.max(existingJob.sharesCount || 0, newJob.sharesCount || 0),
          commentsCount: Math.max(existingJob.commentsCount || 0, newJob.commentsCount || 0),
        };
      }
      return newJob;
    });
    set({ jobs: mergedJobs });
  },

  setSelectedJob: (job: Job | null) => {
    set({ selectedJob: job });
  },

  setCurrentJobIndex: (index: number) => {
    set({ currentJobIndex: index });
  },

  getNextJob: () => {
    const state = get();
    const nextIndex = state.currentJobIndex + 1;
    if (nextIndex < state.jobs.length) {
      return state.jobs[nextIndex];
    }
    return null;
  },

  getPreviousJob: () => {
    const state = get();
    const prevIndex = state.currentJobIndex - 1;
    if (prevIndex >= 0) {
      return state.jobs[prevIndex];
    }
    return null;
  },

  reset: () => {
    set({
      jobs: [],
      selectedJob: null,
      currentJobIndex: -1,
    });
  },

  // Update job counts (likes, bookmarks, shares, comments)
  updateJobCounts: (jobId: string, counts: Partial<{
    likesCount: number;
    bookmarksCount: number;
    sharesCount: number;
    commentsCount: number;
  }>) => {
    const state = get();

    // Update in jobs array
    const updatedJobs = state.jobs.map((job: Job) => {
      if (job.id === jobId) {
        return { ...job, ...counts };
      }
      return job;
    });

    // Update selectedJob if it matches
    let updatedSelectedJob = state.selectedJob;
    if (state.selectedJob && state.selectedJob.id === jobId) {
      updatedSelectedJob = { ...state.selectedJob, ...counts };
    }

    set({ jobs: updatedJobs, selectedJob: updatedSelectedJob });
  },
}));

