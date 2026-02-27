import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  Dimensions,
  Platform,
  AppState,
  AppStateStatus,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Video, ResizeMode } from 'expo-av';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useJobStore, FullscreenReturnAction } from '@/src/store/job-store';
import { useVideoStore } from '@/src/store/video-store';
import { useThemeStore } from '@/src/store/theme-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useApplicationStore } from '@/src/store/application-store';
import { useTranslation } from '@/src/i18n';
import Colors from '@/constants/Colors';
import { VideoComments } from '@/components/VideoComments';
import { ShareToChatModal } from '@/components/ShareToChatModal';
import { LoginPromptModal } from '@/components/LoginPromptModal';
import { InfoPromptModal } from '@/components/InfoPromptModal';
import { adminDeleteJob, getJobById } from '@/src/services/api';
import { API_BASE_URL } from '@/src/config/api';
import {
  APPLICATION_STATUS_CONFIG,
  getStatusLabel,
  type ApplicationStatus,
} from '@/src/types/application';
import { formatCount } from '@/src/utils/format';

// Cloudflare Stream base URL for video playback
const STREAM_BASE_URL = 'https://customer-2cdfhbjy2vn7chf3.cloudflarestream.com';

const { width, height: screenHeight } = Dimensions.get('window');

const getSingleParam = (value: string | string[] | undefined): string | undefined => {
  if (Array.isArray(value)) {
    return value.find((v) => typeof v === 'string' && v.trim())?.trim();
  }
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

export default function JobDetailScreen() {
  const params = useLocalSearchParams<{
    jobId?: string | string[];
    videoUrl?: string | string[];
    isFullscreen?: string | string[];
    autoPlay?: string | string[];
    activeTab?: string | string[];
    showLoginModal?: string | string[];
    loginMessage?: string | string[];
    showShareModal?: string | string[];
  }>();
  const jobId = getSingleParam(params.jobId) || '';
  const videoUrl = getSingleParam(params.videoUrl);
  const isFullscreen = getSingleParam(params.isFullscreen);
  const autoPlay = getSingleParam(params.autoPlay);
  const activeTabParam = getSingleParam(params.activeTab);
  const showLoginModalParam = getSingleParam(params.showLoginModal);
  const loginMessageParam = getSingleParam(params.loginMessage);
  const showShareModalParam = getSingleParam(params.showShareModal);
  const router = useRouter();
  const navigation: any = useNavigation();
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslation();
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<Video>(null);
  const videoUrlFromParams = videoUrl ? decodeURIComponent(videoUrl) : undefined;

  // 标签页状态：'job_offer' 或 'comments'，支持从路由参数中读取
  const [activeTab, setActiveTab] = useState<'job_offer' | 'comments'>(
    activeTabParam === 'comments' ? 'comments' : 'job_offer'
  );

  // 分享模态框状态，支持从路由参数中读取
  const [showShareModal, setShowShareModal] = useState(showShareModalParam === 'true');

  // 登录提示模态框状态，支持从路由参数中读取
  const [showLoginModal, setShowLoginModal] = useState(showLoginModalParam === 'true');
  const [loginModalMessage, setLoginModalMessage] = useState(
    loginMessageParam ? decodeURIComponent(loginMessageParam) : ''
  );

  // 信息提示模态框状态 (用于 Recruiter 无法申请职位等提示)
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [infoModalMessage, setInfoModalMessage] = useState('');

  // 评论数量
  const [commentsCount, setCommentsCount] = useState(0);

  // 视频宽度全屏/常规切换 + 记录视频原始宽高比
  const [fitToWidth, setFitToWidth] = useState(isFullscreen === 'true');
  const [aspectRatio, setAspectRatio] = useState(16 / 9);

  // 获取职位列表和从全屏返回的参数
  const { jobs, setJobs, consumeFullscreenReturnParams } = useJobStore();
  const videoSectionRef = useRef<View>(null);

  // 全局视频状态
  const {
    isMuted, toggleMute, toggleLike, isLiked,
    toggleBookmark, isBookmarked, initialize,
    registerVideo, unregisterVideo, setActiveVideo, pauseAllVideos
  } = useVideoStore();

  // 认证状态
  const { isAuthenticated, user, sessionToken } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const isCandidate = user?.role === 'candidate';
  const isRecruiter = user?.role === 'recruiter';

  // Application store - check if user has applied to this job
  const { myApplications, getApplicationByJobId, refreshApplications } = useApplicationStore();
  const existingApplication = jobId ? getApplicationByJobId(jobId) : undefined;
  const hasApplied = !!existingApplication;

  // Admin 删除状态
  const [isDeleting, setIsDeleting] = useState(false);

  // 从 API 加载 job 数据的状态
  const [isLoadingJob, setIsLoadingJob] = useState(false);
  const [jobLoadError, setJobLoadError] = useState<string | null>(null);

  // 主题状态
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;

  // 🔥 生成唯一的视频标识（详情页视频）
  const videoPlayerId = `detail-${jobId}`;

  // 初始化视频状态
  useEffect(() => {
    initialize();
  }, []);

  // 🔥 注册视频播放器到全局管理器
  useEffect(() => {
    if (jobId && videoRef.current) {
      registerVideo(videoPlayerId, videoRef, () => setIsPlaying(false));
    }
    return () => {
      unregisterVideo(videoPlayerId);
    };
  }, [jobId, videoPlayerId, registerVideo, unregisterVideo]);

  // 🔥 当视频开始播放时，通知全局管理器
  useEffect(() => {
    if (isPlaying) {
      setActiveVideo(videoPlayerId);
    }
  }, [isPlaying, videoPlayerId, setActiveVideo]);

  // 🔥 App 状态监听：进入后台或锁屏时暂停视频
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // 应用进入后台或锁屏，暂停视频
        setIsPlaying(false);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, []);

  // 🔥 页面焦点监听：离开页面时暂停视频，获得焦点时刷新申请状态 + 处理从全屏返回的参数
  useFocusEffect(
    useCallback(() => {
      // 页面获得焦点时刷新申请状态（以便检测用户是否已申请）
      if (isCandidate && user?.id) {
        refreshApplications();
      }

      // 🔥 处理从全屏视频页面返回时的参数
      const returnParams = consumeFullscreenReturnParams();
      if (returnParams && returnParams.jobId === jobId) {
        // 根据 action 类型执行相应操作
        switch (returnParams.action) {
          case 'showLoginModal':
            setLoginModalMessage(returnParams.loginMessage || '');
            setShowLoginModal(true);
            break;
          case 'showShareModal':
            setShowShareModal(true);
            break;
          case 'showComments':
            setActiveTab('comments');
            break;
          case 'goToApply':
            // 延迟导航到申请页面，确保页面已完全渲染
            // 从 jobs store 中获取职位信息
            const jobFromStore = jobs.find((j: any) => j.id === jobId);
            setTimeout(() => {
              router.push({
                pathname: '/(tabs)/home/apply',
                params: {
                  jobId: jobId,
                  jobTitle: jobFromStore?.title || '',
                  company: typeof jobFromStore?.company === 'string' ? jobFromStore.company : jobFromStore?.company?.name || 'Company',
                },
              } as any);
            }, 100);
            break;
        }
      }

      return () => {
        // 页面失去焦点时暂停并卸载视频
        setIsPlaying(false);
        videoRef.current?.stopAsync?.().catch(() => {});
        videoRef.current?.unloadAsync?.().catch(() => {});
      };
    }, [isCandidate, user?.id, refreshApplications, consumeFullscreenReturnParams, jobId, jobs, router])
  );

  // 获取评论数量
  useEffect(() => {
    const fetchCommentsCount = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/videos/${jobId}/comments/count`
        );
        if (!response.ok) {
          const raw = await response.text().catch(() => '');
          console.log('Failed to fetch comments count:', {
            status: response.status,
            url: `${API_BASE_URL}/api/v1/videos/${jobId}/comments/count`,
            raw,
          });
          return;
        }

        const result = await response.json();
        if (result.success) {
          setCommentsCount(result.count || 0);
        }
      } catch (error) {
        console.log('Failed to fetch comments count:', error);
      }
    };
    if (jobId) {
      fetchCommentsCount();
    }
  }, [jobId]);

  // 底部导航栏高度
  const bottomTabBarHeight = 60 + insets.bottom;
  const fullscreenVideoHeight = screenHeight - bottomTabBarHeight;

  // 标记是否正在跳转到全屏视频流（用于彻底禁用详情页视频）
  const [isTransitioningToFullscreen, setIsTransitioningToFullscreen] = useState(false);

  // 全屏播放模式（当正在跳转时，禁用全屏覆盖层）
  const isFullscreenPlayMode = fitToWidth && isPlaying && !isTransitioningToFullscreen;

  // 进入全屏视频流模式
  const enterFullscreenVideoFeed = useCallback(async () => {
    // 🔥 关键：先标记正在跳转，这会立即：
    // 1. 使 isFullscreenPlayMode = false，全屏覆盖层不再渲染
    // 2. 普通视频区域的 shouldPlay 变为 false
    setIsTransitioningToFullscreen(true);
    setIsPlaying(false);

    // 🔥 使用全局视频管理器暂停所有视频
    await pauseAllVideos();

    // 强制暂停并卸载本地视频，确保完全停止
    try {
      await videoRef.current?.pauseAsync?.();
      await videoRef.current?.stopAsync?.();
      await videoRef.current?.unloadAsync?.();
    } catch (e) {
      // 忽略错误
    }

    // 🔥 关键：等待 React 完成一个渲染周期，确保视频组件已停止
    await new Promise(resolve => setTimeout(resolve, 100));

    // 使用 push 进入全屏视频页面，保留导航栈以便正确返回
    router.push({
      pathname: '/(tabs)/home/fullscreen-video',
      params: {
        jobId: jobId,
      },
    } as any);
  }, [jobId, router, pauseAllVideos]);

  // 全屏播放时隐藏导航栏标题
  useEffect(() => {
    if (navigation?.setOptions) {
      navigation.setOptions({ headerShown: !isFullscreenPlayMode });
    }
  }, [navigation, isFullscreenPlayMode]);

  // 当进入全屏播放模式时，自动跳转到全屏视频流
  useEffect(() => {
    if (fitToWidth && isPlaying && !isTransitioningToFullscreen) {
      enterFullscreenVideoFeed();
    }
  }, [fitToWidth, isPlaying, isTransitioningToFullscreen, enterFullscreenVideoFeed]);

  // 根据路由参数初始化视频放大和自动播放状态
  useEffect(() => {
    const shouldFullscreen = isFullscreen === 'true';
    setFitToWidth(shouldFullscreen);

    if (autoPlay === 'true') {
      setIsPlaying(true);
    } else if (!shouldFullscreen) {
      setIsPlaying(false);
    }
  }, [jobId, isFullscreen, autoPlay]);

  // 从 store 中获取职位数据（用于基本信息）
  const jobFromStore = jobs.find((j: any) => j.id === jobId);
  const [jobFromApi, setJobFromApi] = useState<any>(null);

  // 总是从 API 获取完整的 job 详情，因为 store 数据可能不完整
  useEffect(() => {
    const fetchJobFromApi = async () => {
      // 如果没有 jobId，不需要获取
      if (!jobId) return;

      setIsLoadingJob(true);
      setJobLoadError(null);

      try {
        console.log('📥 [JOB-DETAIL] Fetching job from API:', jobId);
        const apiJob = await getJobById(jobId);

        // 转换 API 返回的数据格式为前端使用的格式
        // 确保 company 字段格式一致
        const companyName = typeof apiJob.company === 'string' ? apiJob.company : apiJob.company?.name || 'Company';
        const transformedJob = {
          id: apiJob.id,
          title: apiJob.title || 'Untitled Position',
          company: {
            id: apiJob.companyId || `company-${apiJob.id}`,
            name: companyName,
            logo: apiJob.companyLogo || '',  // Use company logo from API
            description: apiJob.companyDescription || '',
            vision: apiJob.companyVision || '',
          },
          // 🔥 Company owner ID for ownership check
          companyOwnerId: apiJob.companyOwnerId || null,
          location: apiJob.location || 'Remote',
          salary: apiJob.salary || (apiJob.salaryMin && apiJob.salaryMax
            ? `${apiJob.salaryMin} - ${apiJob.salaryMax}`
            : 'Competitive'),
          salaryMin: apiJob.salaryMin,
          salaryMax: apiJob.salaryMax,
          salaryCurrency: apiJob.salaryCurrency,
          salaryPeriod: apiJob.salaryPeriod,
          jobType: apiJob.jobType || 'Hybrid',
          type: apiJob.type || 'Full-time',
          description: apiJob.description || '',
          responsibilities: apiJob.responsibilities || [],
          requirements: apiJob.requirements || [],
          benefits: apiJob.benefits || [],
          skills: apiJob.skills || [],
          personalSkills: apiJob.personalSkills || [],
          // 优先使用 R2 直接 URL
          videoUrl: apiJob.videoUrl || '',
          thumbnailUrl: apiJob.thumbnailUrl || '',
          // 字幕使用 videoId（而不是 job id）
          videoId: apiJob.videoId || '',
          aspectRatio: apiJob.aspectRatio || jobFromStore?.aspectRatio || '2:3',
          createdAt: apiJob.createdAt,
          // 计数字段
          videoViews: apiJob.videoViews || 0,
          likesCount: apiJob.likesCount || 0,
          bookmarksCount: apiJob.bookmarksCount || 0,
          sharesCount: apiJob.sharesCount || 0,
          commentsCount: apiJob.commentsCount || 0,
        };

        setJobFromApi(transformedJob);

        console.log('✅ [JOB-DETAIL] Job fetched from API:', transformedJob.title);
        console.log('🏢 [JOB-DETAIL] Company Logo from API:', apiJob.companyLogo);
        console.log('🏢 [JOB-DETAIL] Company ID:', apiJob.companyId);
        console.log('👤 [JOB-DETAIL] Company Owner ID:', apiJob.companyOwnerId);
        console.log('📹 [JOB-DETAIL] Video URL:', transformedJob.videoUrl);
        console.log('🖼️ [JOB-DETAIL] Thumbnail URL:', transformedJob.thumbnailUrl);
        console.log('🎬 [JOB-DETAIL] Video ID for subtitles:', transformedJob.videoId);
        console.log('📋 [JOB-DETAIL] Responsibilities:', transformedJob.responsibilities);
        console.log('📝 [JOB-DETAIL] Requirements:', transformedJob.requirements);
        console.log('🎁 [JOB-DETAIL] Benefits:', transformedJob.benefits);
      } catch (error: any) {
        console.error('❌ [JOB-DETAIL] Failed to fetch job from API:', error);
        setJobLoadError(error.message || 'Failed to load job details');
      } finally {
        setIsLoadingJob(false);
      }
    };

    fetchJobFromApi();
  }, [jobId]);

  // 优先使用 API 获取的完整数据，如果还没加载完成则使用 store 中的数据
  const job = jobFromApi || jobFromStore;

  // 🔥 Check if current user is the owner of this job (via company ownership)
  const isJobOwner = isRecruiter && user && job?.companyOwnerId === user.id;

  // 🔥 DEBUG: Log ownership check details
  console.log('🔍 [JOB-DETAIL] Ownership check:', {
    isRecruiter,
    userId: user?.id,
    companyOwnerId: job?.companyOwnerId,
    isJobOwner,
    match: user?.id === job?.companyOwnerId,
  });

  // 同步 job-store 中的计数变化到 jobFromApi（当用户点赞/收藏/分享时）
  useEffect(() => {
    if (jobFromApi && jobFromStore) {
      // 检查计数是否有变化
      const countsChanged =
        jobFromStore.likesCount !== jobFromApi.likesCount ||
        jobFromStore.bookmarksCount !== jobFromApi.bookmarksCount ||
        jobFromStore.sharesCount !== jobFromApi.sharesCount ||
        jobFromStore.commentsCount !== jobFromApi.commentsCount;

      if (countsChanged) {
        setJobFromApi((prev: any) => ({
          ...prev,
          likesCount: jobFromStore.likesCount ?? prev?.likesCount ?? 0,
          bookmarksCount: jobFromStore.bookmarksCount ?? prev?.bookmarksCount ?? 0,
          sharesCount: jobFromStore.sharesCount ?? prev?.sharesCount ?? 0,
          commentsCount: jobFromStore.commentsCount ?? prev?.commentsCount ?? 0,
        }));
      }
    }
  }, [jobFromStore?.likesCount, jobFromStore?.bookmarksCount, jobFromStore?.sharesCount, jobFromStore?.commentsCount]);

  // 播放/暂停视频
  const handlePlayVideo = useCallback(() => {
    setIsPlaying(prev => !prev);
  }, []);

  // 暂停视频
  const pauseVideoNow = useCallback(() => {
    setIsPlaying(false);
  }, []);

  // 格式化薪资周期显示（支持多语言）
  const formatSalaryPeriod = (period?: string) => {
    if (!period) return '';
    const periodLower = period.toLowerCase();
    if (periodLower === 'hourly' || periodLower === 'hour' || periodLower === 'per hour') {
      return t('salary.perHour');
    }
    if (periodLower === 'weekly' || periodLower === 'week' || periodLower === 'per week') {
      return t('salary.perWeek');
    }
    if (periodLower === 'monthly' || periodLower === 'month' || periodLower === 'per month') {
      return t('salary.perMonth');
    }
    if (periodLower === 'yearly' || periodLower === 'year' || periodLower === 'per year') {
      return t('salary.perYear');
    }
    return '';
  };

  // 清除薪资字符串中的周期文本（避免重复显示）
  const cleanSalaryText = (salary?: string) => {
    if (!salary) return '';
    // 移除 "per hour", "per month", "per year", "per week" 等
    return salary.replace(/\s*(per\s+)?(hour|month|year|week)\s*$/i, '').trim();
  };

  // Requirements 兼容 string[] 和 [{ skill, level }] 两种格式
  const formatRequirementItem = (item: any): string => {
    if (typeof item === 'string') return item;
    if (!item || typeof item !== 'object') return String(item ?? '');

    const skill = typeof item.skill === 'string' ? item.skill.trim() : '';
    const level = typeof item.level === 'string' ? item.level.trim() : '';

    if (skill && level) return `${skill} (${level})`;
    if (skill) return skill;
    if (typeof item.question === 'string' && item.question.trim()) return item.question.trim();

    return '';
  };

  // Get setPendingJobApply from auth store
  const { setPendingJobApply } = useAuthStore();

  // 申请职位
  const handleApply = useCallback(() => {
    if (!job) return;

    // Check if user is authenticated
    if (!isAuthenticated) {
      // Save pending job application info for redirect after login
      setPendingJobApply({
        jobId: job.id,
        jobTitle: job.title,
        company: typeof job.company === 'string' ? job.company : job.company?.name || 'Company',
      });
      // Show login prompt modal
      setIsPlaying(false); // Pause video
      setLoginModalMessage(t('common.loginToApply'));
      setShowLoginModal(true);
      return;
    }

    // Check if user is a candidate (only candidates can apply)
    if (!isCandidate) {
      setIsPlaying(false); // Pause video
      setInfoModalMessage(t('job.onlyCandidatesCanApply') || 'Only candidates can apply for jobs');
      setShowInfoModal(true);
      return;
    }

    // Navigate to Apply page with job info
    router.push({
      pathname: '/(tabs)/home/apply',
      params: {
        jobId: job.id,
        jobTitle: job.title,
        company: typeof job.company === 'string' ? job.company : job.company?.name || 'Company',
      },
    } as any);
  }, [job, router, isAuthenticated, isCandidate, setPendingJobApply, t]);

  // Admin 删除职位
  const handleAdminDelete = useCallback(() => {
    if (!job || !isAdmin || !sessionToken) return;

    Alert.alert(
      'Delete Job Offer',
      `Are you sure you want to permanently delete "${job.title}"?\n\nThis will remove:\n• The job listing\n• All associated video files\n• All applications for this job\n\nThis action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              await adminDeleteJob(job.id, sessionToken);
              Alert.alert('Success', 'Job offer deleted successfully', [
                { text: 'OK', onPress: () => router.back() }
              ]);
            } catch (error) {
              console.error('Failed to delete job:', error);
              Alert.alert('Error', 'Failed to delete job offer. Please try again.');
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }, [job, isAdmin, sessionToken, router]);

  // 当页面失去焦点时暂停视频
  useFocusEffect(
    useCallback(() => {
      return () => { pauseVideoNow(); };
    }, [pauseVideoNow])
  );

  // 组件卸载时释放资源
  useEffect(() => {
    return () => {
      try { 
        const v: any = videoRef.current; 
        v?.unloadAsync?.(); 
      } catch {}
    };
  }, []);

  // 显示加载状态
  if (isLoadingJob) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          {t('common.loading')}
        </Text>
      </View>
    );
  }

  // 显示错误状态
  if (jobLoadError && !job) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <MaterialIcons name="error-outline" size={48} color={colors.text} />
        <Text style={[styles.errorText, { color: colors.text }]}>
          {jobLoadError}
        </Text>
        <TouchableOpacity
          style={[styles.retryButton, { backgroundColor: colors.tint }]}
          onPress={() => router.back()}
        >
          <Text style={styles.retryButtonText}>{t('common.back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!job) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.text }]}>Job not found</Text>
      </View>
    );
  }

  const videoUrlToUse = videoUrlFromParams || job.videoUrl;

  // 渲染视频区域（共用）
  const renderVideoSection = () => {
    if (!videoUrlToUse || isFullscreenPlayMode) return null;
    return (
      <View
        ref={videoSectionRef}
        style={[styles.videoSection, { height: fitToWidth && aspectRatio > 0 ? width / aspectRatio : 300 }]}
      >
        <Video
          ref={videoRef}
          source={isTransitioningToFullscreen ? undefined : { uri: videoUrlToUse }}
          style={styles.video}
          resizeMode={ResizeMode.CONTAIN}
          isLooping
          shouldPlay={isPlaying && !isTransitioningToFullscreen}
          isMuted={isMuted}
          useNativeControls={false}
          progressUpdateIntervalMillis={200}
          onError={(error) => console.log('Video error:', error)}
          onReadyForDisplay={(event) => {
            try {
              const w = (event as any)?.naturalSize?.width;
              const h = (event as any)?.naturalSize?.height;
              if (w && h && h > 0) setAspectRatio(w / h);
            } catch {}
          }}
        />

        {/* 字幕功能已移至全屏播放界面 */}

        {/* 点击视频区域：播放/暂停切换 */}
        <TouchableOpacity
          style={styles.videoTapOverlay}
          activeOpacity={1}
          onPress={handlePlayVideo}
        >
          {!isPlaying && (
            <View style={styles.playButtonLarge}>
              <MaterialIcons name="play-arrow" size={50} color="white" />
            </View>
          )}

          {/* 右上角静音按钮 */}
          <TouchableOpacity
            style={styles.muteBtn}
            onPress={(e: any) => { e?.stopPropagation?.(); toggleMute(); }}
            activeOpacity={0.8}
          >
            <View style={styles.muteBtnContainer}>
              <Ionicons
                name={isMuted ? "volume-mute" : "volume-high"}
                size={20}
                color="#fff"
              />
            </View>
          </TouchableOpacity>

          {/* 右下角功能按钮组 */}
          <View style={styles.videoActionButtons}>
            {/* 喜欢按钮 (心形) */}
            <TouchableOpacity
              style={styles.videoActionBtn}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                if (!isAuthenticated) {
                  setIsPlaying(false);
                  setLoginModalMessage(t('common.loginToSave'));
                  setShowLoginModal(true);
                } else {
                  toggleLike(jobId);
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isAuthenticated && isLiked(jobId) ? "heart" : "heart-outline"}
                size={28}
                color={isAuthenticated && isLiked(jobId) ? "#FF3B30" : "#fff"}
              />
              <Text style={styles.actionBtnText}>{formatCount(job?.likesCount)}</Text>
            </TouchableOpacity>

            {/* 评论按钮 */}
            <TouchableOpacity
              style={styles.videoActionBtn}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                if (!isAuthenticated) {
                  setIsPlaying(false);
                  setLoginModalMessage(t('common.loginToComment'));
                  setShowLoginModal(true);
                } else {
                  setActiveTab('comments');
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="chatbubble-outline" size={26} color="#fff" />
              <Text style={styles.actionBtnText}>{formatCount(commentsCount || job?.commentsCount)}</Text>
            </TouchableOpacity>

            {/* 收藏按钮 (书签) */}
            <TouchableOpacity
              style={styles.videoActionBtn}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                if (!isAuthenticated) {
                  setIsPlaying(false);
                  setLoginModalMessage(t('common.loginToSave'));
                  setShowLoginModal(true);
                } else {
                  toggleBookmark(jobId);
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isAuthenticated && isBookmarked(jobId) ? "bookmark" : "bookmark-outline"}
                size={26}
                color={isAuthenticated && isBookmarked(jobId) ? "#1A3A5C" : "#fff"}
              />
              <Text style={styles.actionBtnText}>{formatCount(job?.bookmarksCount)}</Text>
            </TouchableOpacity>

            {/* 分享按钮 */}
            <TouchableOpacity
              style={styles.videoActionBtn}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                if (!isAuthenticated) {
                  setIsPlaying(false);
                  setLoginModalMessage(t('common.loginToShare'));
                  setShowLoginModal(true);
                } else {
                  setShowShareModal(true);
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="share-outline" size={26} color="#fff" />
              <Text style={styles.actionBtnText}>{formatCount(job?.sharesCount)}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.aspectToggleBtn}
            onPress={(e: any) => { e?.stopPropagation?.(); setFitToWidth((v) => !v); }}
            activeOpacity={0.8}
          >
            <MaterialIcons name={fitToWidth ? 'fullscreen-exit' : 'fullscreen'} size={20} color="#fff" />
          </TouchableOpacity>
        </TouchableOpacity>
      </View>
    );
  };

  // 渲染 Tab 切换器
  const renderTabSwitcher = () => (
    <View style={[styles.tabContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
      <TouchableOpacity
        style={[
          styles.tabButton,
          activeTab === 'job_offer' && styles.tabButtonActive,
          activeTab === 'job_offer' && { borderBottomColor: colors.tint },
        ]}
        onPress={() => setActiveTab('job_offer')}
      >
        <Text style={[
          styles.tabButtonText,
          { color: activeTab === 'job_offer' ? colors.tint : colors.textSecondary },
        ]}>
          {t('jobDetail.jobOffer')}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.tabButton,
          activeTab === 'comments' && styles.tabButtonActive,
          activeTab === 'comments' && { borderBottomColor: colors.tint },
        ]}
        onPress={() => setActiveTab('comments')}
      >
        <Text style={[
          styles.tabButtonText,
          { color: activeTab === 'comments' ? colors.tint : colors.textSecondary },
        ]}>
          {t('jobDetail.comments')}
        </Text>
      </TouchableOpacity>
    </View>
  );

  // Comments Tab 模式：不使用 ScrollView，让 VideoComments 的 FlatList 自己处理滚动
  if (activeTab === 'comments') {
    return (
      <View style={styles.pageContainer}>
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          {renderVideoSection()}
          {renderTabSwitcher()}
          <View style={styles.commentsContainer}>
            <VideoComments
              videoId={jobId}
              onCommentCountChange={(count) => {
                setCommentsCount(count);
                // 同时更新 job store 中的计数
                if (job?.id) {
                  useJobStore.getState().updateJobCounts(job.id, { commentsCount: count });
                }
              }}
            />
          </View>
        </View>

        {/* 分享模态框 */}
        <ShareToChatModal
          visible={showShareModal}
          onClose={() => setShowShareModal(false)}
          jobId={jobId}
          jobTitle={job.title}
        />

        {/* 登录提示模态框 */}
        <LoginPromptModal
          visible={showLoginModal}
          onClose={() => setShowLoginModal(false)}
          message={loginModalMessage}
        />

        {/* 信息提示模态框 (Recruiter 无法申请职位) */}
        <InfoPromptModal
          visible={showInfoModal}
          onClose={() => setShowInfoModal(false)}
          title={t('common.notice')}
          message={infoModalMessage}
          icon="briefcase-outline"
        />
      </View>
    );
  }

  // Job Offer Tab 模式：使用 ScrollView
  return (
    <View style={styles.pageContainer}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isFullscreenPlayMode}
      >
        {renderVideoSection()}
        {renderTabSwitcher()}

        {/* Company Header */}
        <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          {job.company?.logo ? (
            <Image
              source={{ uri: typeof job.company.logo === 'string' ? job.company.logo : '' }}
              style={styles.companyLogo}
            />
          ) : (
            <View style={[styles.logoPlaceholder, { backgroundColor: colors.tint }]}>
              <Text style={styles.logoText}>
                {typeof job.company === 'string' ? job.company[0] : job.company?.name?.[0] || 'C'}
              </Text>
            </View>
          )}
          <View style={styles.headerInfo}>
            <Text style={[styles.jobTitle, { color: colors.text }]}>{job.title}</Text>
            <Text style={[styles.companyName, { color: colors.textSecondary }]}>
              {typeof job.company === 'string' ? job.company : job.company?.name || 'Company'}
            </Text>
          </View>
        </View>

        {/* Job Info */}
        <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>📍 {t('job.location')}</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>{job.location}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>💼 {t('job.jobType')}</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>{job.jobType || 'Full-time'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>🏠 {t('job.remoteType')}</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>{job.remoteType || 'Hybrid'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>💰 {t('job.salary')}</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>CAD {cleanSalaryText(job.salary)} {formatSalaryPeriod(job.salaryPeriod)}</Text>
          </View>
        </View>

        {/* Job Description */}
        <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('job.description')}</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {job.description || 'No description available.'}
          </Text>
        </View>

        {/* Responsibilities */}
        {job.responsibilities && job.responsibilities.length > 0 && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Responsibilities</Text>
            {job.responsibilities.map((item: string, index: number) => (
              <View key={index} style={styles.listItem}>
                <Text style={[styles.bulletPoint, { color: colors.tint }]}>•</Text>
                <Text style={[styles.listItemText, { color: colors.textSecondary }]}>{item}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Requirements */}
        {job.requirements && job.requirements.length > 0 && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Requirements</Text>
            {job.requirements.map((item: any, index: number) => {
              const requirementText = formatRequirementItem(item);
              if (!requirementText) return null;

              return (
                <View key={index} style={styles.listItem}>
                  <Text style={[styles.bulletPoint, { color: colors.tint }]}>•</Text>
                  <Text style={[styles.listItemText, { color: colors.textSecondary }]}>{requirementText}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Benefits */}
        {job.benefits && job.benefits.length > 0 && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Benefits</Text>
            {job.benefits.map((item: string, index: number) => (
              <View key={index} style={styles.listItem}>
                <Text style={[styles.bulletPoint, { color: colors.tint }]}>•</Text>
                <Text style={[styles.listItemText, { color: colors.textSecondary }]}>{item}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Skills */}
        {job.skills && job.skills.length > 0 && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('job.requiredSkills')}</Text>
            <View style={styles.skillsContainer}>
              {job.skills.map((skill: string, index: number) => (
                <View key={index} style={[styles.skillTag, { backgroundColor: isDark ? colors.cardAlt : '#E8F4FF' }]}>
                  <Text style={[styles.skillText, { color: colors.tint }]}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Experience */}
        {job.experience && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('job.experienceRequired')}</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>{job.experience}</Text>
          </View>
        )}

        {/* Company Description */}
        {job.company && typeof job.company === 'object' && job.company.description && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('job.aboutCompany')}</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>{job.company.description}</Text>
            {job.company.website && (
              <TouchableOpacity>
                <Text style={[styles.link, { color: colors.tint }]}>{job.company.website}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Company Vision */}
        {job.company && typeof job.company === 'object' && job.company.vision && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Company Vision</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>{job.company.vision}</Text>
          </View>
        )}

        {/* Apply Button / Application Status / Edit Button */}
        <View style={[styles.buttonContainer, { backgroundColor: colors.background }]}>
          {/* 🔥 Show Edit button for job owner (Recruiter) */}
          {isJobOwner ? (
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => {
                // Navigate to job edit page
                router.push({
                  pathname: '/(tabs)/post/recruiter/edit-job',
                  params: { jobId: job.id },
                } as any);
              }}
            >
              <MaterialIcons name="edit" size={20} color="#FFFFFF" />
              <Text style={styles.editButtonText}>{t('job.edit')}</Text>
            </TouchableOpacity>
          ) : hasApplied && existingApplication ? (
            // Show application status if already applied - clickable to view application details
            <TouchableOpacity
              style={styles.applicationStatusContainer}
              onPress={() => {
                router.push({
                  pathname: '/(tabs)/my-jobs/application-detail',
                  params: { applicationId: existingApplication.id },
                } as any);
              }}
              activeOpacity={0.7}
            >
              <View style={[
                styles.applicationStatusBadge,
                { backgroundColor: APPLICATION_STATUS_CONFIG[existingApplication.status]?.backgroundColor || '#E3F2FD' }
              ]}>
                <Ionicons
                  name={APPLICATION_STATUS_CONFIG[existingApplication.status]?.icon as any || 'checkmark-circle'}
                  size={20}
                  color={APPLICATION_STATUS_CONFIG[existingApplication.status]?.color || '#2196F3'}
                />
                <Text style={[
                  styles.applicationStatusText,
                  { color: APPLICATION_STATUS_CONFIG[existingApplication.status]?.color || '#2196F3' }
                ]}>
                  {getStatusLabel(existingApplication.status, language)}
                </Text>
              </View>
              <Text style={[styles.applicationDateText, { color: colors.mutedText }]}>
                Applied on {new Date(existingApplication.createdAt).toLocaleDateString()}
              </Text>
              <Text style={[styles.viewApplicationHint, { color: colors.tint }]}>
                Tap to view application details →
              </Text>
            </TouchableOpacity>
          ) : (
            // Show Apply Now button if not applied
            <TouchableOpacity style={[styles.applyButton, { backgroundColor: colors.tint }]} onPress={handleApply}>
              <Text style={styles.applyButtonText}>{t('job.applyNow')}</Text>
            </TouchableOpacity>
          )}

          {/* Admin Delete Button */}
          {isAdmin && (
            <TouchableOpacity
              style={[styles.adminDeleteButton, isDeleting && styles.adminDeleteButtonDisabled]}
              onPress={handleAdminDelete}
              disabled={isDeleting}
            >
              <MaterialIcons name="delete-forever" size={20} color="#FFFFFF" />
              <Text style={styles.adminDeleteButtonText}>
                {isDeleting ? 'Deleting...' : 'Admin: Delete Job Offer'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* 全屏播放时的覆盖层 */}
      {videoUrlToUse && isFullscreenPlayMode && (
        <View style={[styles.fullscreenOverlay, {
          top: 0,
          height: fullscreenVideoHeight
        }]}>
          <Video
            ref={videoRef}
            source={isTransitioningToFullscreen ? undefined : { uri: videoUrlToUse }}
            style={styles.fullscreenVideo}
            resizeMode={ResizeMode.COVER}
            isLooping
            shouldPlay={isPlaying && !isTransitioningToFullscreen}
            isMuted={isMuted}
            useNativeControls={false}
            onError={(error) => console.log('Video error:', error)}
            onReadyForDisplay={(event) => {
              try {
                const w = (event as any)?.naturalSize?.width;
                const h = (event as any)?.naturalSize?.height;
                if (w && h && h > 0) setAspectRatio(w / h);
              } catch {}
            }}
          />

          {/* 覆盖在全屏视频上的捕获层 */}
          <TouchableOpacity
            style={styles.videoTapOverlay}
            activeOpacity={1}
            onPress={handlePlayVideo}
          >
            {!isPlaying && (
              <View style={styles.playButtonLarge}>
                <MaterialIcons name="play-arrow" size={50} color="white" />
              </View>
            )}

            {/* 右上角静音按钮 */}
            <TouchableOpacity
              style={styles.muteBtn}
              onPress={(e: any) => { e?.stopPropagation?.(); toggleMute(); }}
              activeOpacity={0.8}
            >
              <View style={styles.muteBtnContainer}>
                <Ionicons
                  name={isMuted ? "volume-mute" : "volume-high"}
                  size={20}
                  color="#fff"
                />
              </View>
            </TouchableOpacity>

            {/* 右下角功能按钮组 */}
            <View style={styles.videoActionButtons}>
              {/* 喜欢按钮 (心形) */}
              <TouchableOpacity
                style={styles.videoActionBtn}
                onPress={(e: any) => {
                  e?.stopPropagation?.();
                  if (!isAuthenticated) {
                    setIsPlaying(false);
                    setLoginModalMessage(t('common.loginToSave'));
                    setShowLoginModal(true);
                  } else {
                    toggleLike(jobId);
                  }
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={isAuthenticated && isLiked(jobId) ? "heart" : "heart-outline"}
                  size={28}
                  color={isAuthenticated && isLiked(jobId) ? "#FF3B30" : "#fff"}
                />
                <Text style={styles.actionBtnText}>{formatCount(job?.likesCount)}</Text>
              </TouchableOpacity>

              {/* 评论按钮 */}
              <TouchableOpacity
                style={styles.videoActionBtn}
                onPress={(e: any) => {
                  e?.stopPropagation?.();
                  if (!isAuthenticated) {
                    setIsPlaying(false);
                    setLoginModalMessage(t('common.loginToComment'));
                    setShowLoginModal(true);
                  } else {
                    setActiveTab('comments');
                  }
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="chatbubble-outline" size={26} color="#fff" />
                <Text style={styles.actionBtnText}>{formatCount(commentsCount || job?.commentsCount)}</Text>
              </TouchableOpacity>

              {/* 收藏按钮 (书签) */}
              <TouchableOpacity
                style={styles.videoActionBtn}
                onPress={(e: any) => {
                  e?.stopPropagation?.();
                  if (!isAuthenticated) {
                    setIsPlaying(false);
                    setLoginModalMessage(t('common.loginToSave'));
                    setShowLoginModal(true);
                  } else {
                    toggleBookmark(jobId);
                  }
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={isAuthenticated && isBookmarked(jobId) ? "bookmark" : "bookmark-outline"}
                  size={26}
                  color={isAuthenticated && isBookmarked(jobId) ? "#1A3A5C" : "#fff"}
                />
                <Text style={styles.actionBtnText}>{formatCount(job?.bookmarksCount)}</Text>
              </TouchableOpacity>

              {/* 分享按钮 */}
              <TouchableOpacity
                style={styles.videoActionBtn}
                onPress={(e: any) => {
                  e?.stopPropagation?.();
                  if (!isAuthenticated) {
                    setIsPlaying(false);
                    setLoginModalMessage(t('common.loginToShare'));
                    setShowLoginModal(true);
                  } else {
                    setShowShareModal(true);
                  }
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="share-outline" size={26} color="#fff" />
                <Text style={styles.actionBtnText}>{formatCount(job?.sharesCount)}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.aspectToggleBtn}
              onPress={(e: any) => { e?.stopPropagation?.(); setFitToWidth((v) => !v); }}
              activeOpacity={0.8}
            >
              <MaterialIcons name={fitToWidth ? 'fullscreen-exit' : 'fullscreen'} size={20} color="#fff" />
            </TouchableOpacity>
          </TouchableOpacity>
        </View>
      )}

      {/* 分享到聊天模态框 */}
      <ShareToChatModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        jobId={jobId}
        jobTitle={job?.title}
      />

      {/* 登录提示模态框 */}
      <LoginPromptModal
        visible={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        message={loginModalMessage}
      />

      {/* 信息提示模态框 (Recruiter 无法申请职位) */}
      <InfoPromptModal
        visible={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        title={t('common.notice')}
        message={infoModalMessage}
        icon="briefcase-outline"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pageContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
  },
  videoSection: {
    width: width,
    height: 300,
    backgroundColor: '#000',
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  fullscreenOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  fullscreenVideo: {
    width: '100%',
    height: '100%',
  },
  videoTapOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aspectToggleBtn: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  muteBtn: {
    position: 'absolute',
    top: 4,
    right: 10,
    zIndex: 10,
  },
  muteBtnContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoActionButtons: {
    position: 'absolute',
    bottom: 10,
    right: 16,
    gap: 16,
    alignItems: 'center',
  },
  videoActionBtn: {
    alignItems: 'center',
    gap: 0,
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '500',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  header: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  companyLogo: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  logoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#0047AB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  companyName: {
    fontSize: 14,
    color: '#666',
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bulletPoint: {
    fontSize: 16,
    marginRight: 8,
    marginTop: -2,
  },
  listItemText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillTag: {
    backgroundColor: '#E8F4FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  skillText: {
    fontSize: 13,
    color: '#0066CC',
    fontWeight: '600',
  },
  link: {
    fontSize: 14,
    color: '#0066CC',
    marginTop: 8,
  },
  buttonContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  applyButton: {
    backgroundColor: '#0047AB',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  // 🔥 Edit Button Styles (for job owner)
  editButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 999,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  // Application Status Styles (when already applied)
  applicationStatusContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  applicationStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    gap: 8,
  },
  applicationStatusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  applicationDateText: {
    fontSize: 12,
    marginTop: 8,
  },
  viewApplicationHint: {
    fontSize: 13,
    marginTop: 8,
    fontWeight: '500',
  },
  // Tab Switcher Styles
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomWidth: 2,
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  commentsContainer: {
    flex: 1,
    minHeight: 400,
  },
  commentBadge: {
    position: 'absolute',
    top: -6,
    right: -10,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  commentBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  // Admin Delete Button Styles
  adminDeleteButton: {
    backgroundColor: '#DC2626',
    borderRadius: 999,
    paddingVertical: 14,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  adminDeleteButtonDisabled: {
    opacity: 0.6,
  },
  adminDeleteButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  // Loading and Error States
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
