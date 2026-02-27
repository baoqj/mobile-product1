import { useState, useEffect, useCallback } from 'react';
import { Job, JobsResponse, JobFilters } from '../types';
import { getVideos, VideoFeedItem } from '../services/api';

interface UseJobsOptions extends JobFilters {
  pageSize?: number;
}

interface UseJobsResult {
  data: JobsResponse | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  isRefetching: boolean;
}

export function useJobs(options: UseJobsOptions = {}): UseJobsResult {
  const {
    searchQuery = '',
    location = '',
    salary = '',
    jobType = '',
    pageSize = 10,
  } = options;

  const [data, setData] = useState<JobsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefetching, setIsRefetching] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      setIsError(false);
      setError(null);

      // Use video-feed API as primary source (contains complete job data from D1)
      console.log('📥 [useJobs] Fetching video feed...');
      const videoFeed = await getVideos().catch(() => ({ items: [] }));
      console.log('📥 [useJobs] Video feed items:', videoFeed.items.length);

      // Transform VideoFeedItem to Job type
      const allJobs: Job[] = videoFeed.items.map((item: VideoFeedItem) => ({
        id: item.id,
        title: item.title || 'Untitled Position',
        company: {
          id: (item as any).companyId || `company-${item.id}`,
          name: item.company || 'Company',
          logo: '',
          description: (item as any).companyDescription || '',
        },
        location: item.location || 'Remote',
        salary: (item as any).salaryRange || item.salary || 'Competitive',
        salaryMin: (item as any).salaryMin,
        salaryMax: (item as any).salaryMax,
        salaryCurrency: (item as any).salaryCurrency,
        salaryPeriod: (item as any).salaryPeriod,
        jobType: ((item as any).jobType || 'Hybrid') as 'Onsite' | 'Hybrid' | 'Remote',
        type: (item as any).type, // full-time, part-time, etc.
        requiredSkills: (item as any).skills || [],
        personalSkills: (item as any).personalSkills || [],
        videoUrl: item.videoUrl,
        thumbnailUrl: item.thumbnailUrl,
        // videoId 用于字幕文件查找（与 job.id 不同）
        videoId: (item as any).videoId || '',
        aspectRatio: (item as any).aspectRatio || '2:3',
        videoDuration: (item as any).videoDuration,
        videoViews: item.videoViews || 0,
        // 计数字段
        likesCount: item.likesCount || 0,
        bookmarksCount: item.bookmarksCount || 0,
        sharesCount: item.sharesCount || 0,
        commentsCount: item.commentsCount || 0,
        description: (item as any).description || `${item.title} position at ${item.company}`,
        createdAt: item.createdAt,
        expiresAt: (item as any).expiresAt,
        status: (item as any).status || 'published',
        // Extended job fields
        responsibilities: (item as any).responsibilities || [],
        requirements: (item as any).requirements || [],
        benefits: (item as any).benefits || [],
        // Video category and type - use API data if available
        videoCategory: (item as any).ownerRole || 'recruiter',
        videoType: (item as any).videoType || 'job_offer',
        ownerRole: (item as any).ownerRole,
        tags: (item as any).tags || [],
        // 发布者信息 (用于 My Skill Chat Me 功能)
        userId: (item as any).userId,
        userName: (item as any).userName,
        userAvatar: (item as any).userAvatar,
      }));

      // Sort by creation date (newest first)
      const jobs = allJobs.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });

      console.log('📥 [useJobs] Total jobs:', jobs.length);

      // Filter jobs based on criteria
      let filteredJobs = [...jobs];

      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filteredJobs = filteredJobs.filter(
          (job) =>
            job.title.toLowerCase().includes(query) ||
            job.description.toLowerCase().includes(query) ||
            job.company?.name.toLowerCase().includes(query)
        );
      }

      if (location) {
        filteredJobs = filteredJobs.filter((job) =>
          job.location.toLowerCase().includes(location.toLowerCase())
        );
      }

      if (jobType) {
        filteredJobs = filteredJobs.filter((job) => job.jobType === jobType);
      }

      if (salary) {
        // Simple salary filter - in real app would parse and compare ranges
        filteredJobs = filteredJobs.filter((job) =>
          job.salary.toLowerCase().includes(salary.toLowerCase())
        );
      }

      const response: JobsResponse = {
        data: filteredJobs.slice(0, pageSize),
        total: filteredJobs.length,
        page: 1,
        pageSize,
        hasMore: filteredJobs.length > pageSize,
      };

      setData(response);
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setIsError(true);
      setError(err as Error);
    } finally {
      setIsLoading(false);
      setIsRefetching(false);
    }
  }, [searchQuery, location, salary, jobType, pageSize]);

  const refetch = useCallback(() => {
    setIsRefetching(true);
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    setIsLoading(true);
    fetchJobs();
  }, [fetchJobs]);

  return {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  };
}

// Infinite scroll version for future use
interface UseInfiniteJobsResult {
  data: { pages: JobsResponse[] } | null;
  isLoading: boolean;
  isError: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  isFetchingNextPage: boolean;
  refetch: () => void;
  isRefetching: boolean;
}

export function useInfiniteJobs(
  options: UseJobsOptions = {}
): UseInfiniteJobsResult {
  const { data, isLoading, isError, refetch, isRefetching } = useJobs(options);

  return {
    data: data ? { pages: [data] } : null,
    isLoading,
    isError,
    hasNextPage: data?.hasMore || false,
    fetchNextPage: () => {
      // TODO: Implement pagination
    },
    isFetchingNextPage: false,
    refetch,
    isRefetching,
  };
}
