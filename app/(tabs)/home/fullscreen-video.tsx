import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Platform,
  AppState,
  AppStateStatus,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Video, ResizeMode } from 'expo-av';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useJobStore, FullscreenReturnParams } from '@/src/store/job-store';
import { useVideoStore } from '@/src/store/video-store';
import { useThemeStore } from '@/src/store/theme-store';
import { useAuthStore, PendingActionType } from '@/src/store/auth-store';
import { useApplicationStore } from '@/src/store/application-store';
import { useSettingsStore } from '@/src/store/settings-store';
import { APPLICATION_STATUS_CONFIG, getStatusLabel } from '@/src/types/application';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import Colors from '@/constants/Colors';
import { LoginPromptModal } from '@/components/LoginPromptModal';
import { InfoPromptModal } from '@/components/InfoPromptModal';
import { ShareToChatModal } from '@/components/ShareToChatModal';
import { SubtitleText } from '@/components/SubtitleText';
import { SubtitleCCButton } from '@/components/SubtitleCCButton';
import { useSubtitleState } from '@/src/hooks/useSubtitleState';
import { useTranslation } from '@/src/i18n';
import { formatCount } from '@/src/utils/format';
import { useVideoViewTracker } from '@/src/hooks/useVideoViewTracker';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SCREEN_ASPECT_RATIO = SCREEN_WIDTH / SCREEN_HEIGHT;
const PORTRAIT_FULLSCREEN_MAX_RATIO = 2 / 3;

const getSingleParam = (value: string | string[] | undefined): string | undefined => {
  if (Array.isArray(value)) {
    return value.find((v) => typeof v === 'string' && v.trim())?.trim();
  }
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

// 解析 aspect ratio（支持小数格式如 "1.77778", "0.5625"）
const parseAspectRatio = (aspectRatio?: string | number): number => {
  if (!aspectRatio) return 2 / 3; // 默认 2:3

  // 如果是数字，直接返回
  if (typeof aspectRatio === 'number') {
    return aspectRatio > 0 ? aspectRatio : 2 / 3;
  }

  const value = aspectRatio.trim();

  // 兼容比例格式 "16:9" / "9/16"
  if (value.includes(':') || value.includes('/')) {
    const parts = value.split(/[:/]/);
    if (parts.length === 2) {
      const w = parseFloat(parts[0]);
      const h = parseFloat(parts[1]);
      if (!isNaN(w) && !isNaN(h) && h > 0) {
        return w / h;
      }
    }
  }

  // 如果是字符串，尝试解析为小数
  if (/^\d*\.?\d+$/.test(value)) {
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue > 0) {
      return numValue;
    }
  }

  return 2 / 3; // 默认值
};

// 根据视频 aspect ratio 计算全屏时的视频尺寸
// 如果视频较宽（aspectRatio > 屏幕比例），宽度填满屏幕，高度自适应
// 如果视频较高（aspectRatio < 屏幕比例），高度填满屏幕，宽度自适应
const calculateFullscreenVideoSize = (aspectRatio?: string | number): { width: number; height: number } => {
  const videoAspectRatio = parseAspectRatio(aspectRatio);

  // 🔥 DEBUG: Log fullscreen video size calculation
  console.log(`📐 [FULLSCREEN] Input aspectRatio=${aspectRatio}, parsed=${videoAspectRatio.toFixed(4)}`);
  console.log(`📐 [FULLSCREEN] Screen: ${SCREEN_WIDTH}x${SCREEN_HEIGHT}, ratio=${SCREEN_ASPECT_RATIO.toFixed(4)}`);

  if (videoAspectRatio <= Math.max(SCREEN_ASPECT_RATIO, PORTRAIT_FULLSCREEN_MAX_RATIO)) {
    // 视频比较高：高度填满屏幕，宽度自适应
    const videoHeight = SCREEN_HEIGHT;
    const videoWidth = SCREEN_HEIGHT * videoAspectRatio;
    console.log(`📐 [FULLSCREEN] Portrait mode: ${videoWidth.toFixed(0)}x${videoHeight.toFixed(0)}`);
    return { width: videoWidth, height: videoHeight };
  } else {
    // 视频比较宽：宽度填满屏幕，高度自适应
    const videoWidth = SCREEN_WIDTH;
    const videoHeight = SCREEN_WIDTH / videoAspectRatio;
    console.log(`📐 [FULLSCREEN] Landscape mode: ${videoWidth.toFixed(0)}x${videoHeight.toFixed(0)}`);
    return { width: videoWidth, height: videoHeight };
  }
};

export default function FullscreenVideoScreen() {
  const params = useLocalSearchParams<{ jobId?: string | string[] }>();
  const jobId = getSingleParam(params.jobId) || '';
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslation();

  // 全局视频状态
  const {
    isMuted, toggleMute, toggleLike, isLiked,
    toggleBookmark, isBookmarked, initialize,
    registerVideo, unregisterVideo, setActiveVideo, pauseAllVideos
  } = useVideoStore();

  // 认证状态
  const { isAuthenticated, user, setPendingJobApply } = useAuthStore();
  const isCandidate = user?.role === 'candidate';

  // Application store - check if user has applied to jobs
  const { getApplicationByJobId, refreshApplications } = useApplicationStore();

  // 🔥 视频观看统计追踪器
  const { startTracking, stopTracking, cleanup: cleanupViewTracker } = useVideoViewTracker();

  // Refresh applications when screen is focused
  useFocusEffect(
    useCallback(() => {
      if (isCandidate && user?.id) {
        refreshApplications();
      }
    }, [isCandidate, user?.id, refreshApplications])
  );

  // 登录提示模态框状态
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginModalMessage, setLoginModalMessage] = useState('');

  // 信息提示模态框状态 (用于 Recruiter 无法申请职位等提示)
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [infoModalMessage, setInfoModalMessage] = useState('');

  // 分享模态框状态
  const [showShareModal, setShowShareModal] = useState(false);

  // 毛玻璃效果开关：从全局设置中获取
  const { blurEffectEnabled: showBlurEffect, loadSettings } = useSettingsStore();

  // 加载设置
  useEffect(() => {
    loadSettings();
  }, []);

  // 主题状态
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;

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

  // 获取职位列表和设置返回参数的方法
  const { jobs, setFullscreenReturnParams } = useJobStore();

  // 底部导航栏高度
  const bottomTabBarHeight = -50 + insets.bottom;
  const videoHeight = SCREEN_HEIGHT - bottomTabBarHeight;

  // 当前视频索引
  const currentIndex = jobs.findIndex((j: any) => j.id === jobId);
  const [activeIndex, setActiveIndex] = useState(currentIndex >= 0 ? currentIndex : 0);

  // 当路由参数或列表数据变化时，同步当前索引（避免 jobId 参数为数组/异步列表加载导致定位到第一个视频）
  useEffect(() => {
    if (currentIndex >= 0) {
      setActiveIndex((prev) => (prev === currentIndex ? prev : currentIndex));
    }
  }, [currentIndex]);

  // 视频引用（用于当前活动视频）
  const currentVideoRef = useRef<Video | null>(null);
  const videoRefs = useRef<{ [key: number]: Video | null }>({});

  // 播放状态
  const [isPlaying, setIsPlaying] = useState(true);

  // 字幕相关状态
  const [videoPositionMillis, setVideoPositionMillis] = useState(0);

  // 获取当前视频的 videoId（用于字幕）
  const currentVideoId = jobs[activeIndex]?.videoId;
  const currentJobId = jobs[activeIndex]?.id;

  // 🔥 生成唯一的视频标识（全屏播放视频）
  const videoPlayerId = `fullscreen-${currentJobId || jobId}`;

  // 使用共享的字幕状态 hook
  const subtitleState = useSubtitleState(currentVideoId, 'jd', videoPositionMillis);

  // 初始化视频状态
  useEffect(() => {
    initialize();
  }, []);

  // 🔥 注册视频播放器到全局管理器
  useEffect(() => {
    if (currentJobId && currentVideoRef.current) {
      registerVideo(videoPlayerId, currentVideoRef, () => setIsPlaying(false));
    }
    return () => {
      unregisterVideo(videoPlayerId);
    };
  }, [currentJobId, videoPlayerId, registerVideo, unregisterVideo]);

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
        // 应用进入后台或锁屏，暂停视频并停止追踪
        const currentJob = jobs[activeIndex];
        if (currentJob?.id) {
          stopTracking(currentJob.id);
        }
        setIsPlaying(false);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, [activeIndex, jobs, stopTracking]);

  // 🔥 页面焦点监听：离开页面时暂停视频
  useFocusEffect(
    useCallback(() => {
      // 页面获得焦点时不做任何操作
      return () => {
        // 页面失去焦点时暂停视频并停止追踪
        const currentJob = jobs[activeIndex];
        if (currentJob?.id) {
          stopTracking(currentJob.id);
        }
        setIsPlaying(false);
      };
    }, [activeIndex, jobs, stopTracking])
  );

  // 🔥 组件卸载时清理视频追踪器
  useEffect(() => {
    return () => {
      cleanupViewTracker();
    };
  }, [cleanupViewTracker]);

  // 确保切换视频后自动播放
  useEffect(() => {
    // 立即设置播放状态
    setIsPlaying(true);

    // 停止所有其他视频
    Object.keys(videoRefs.current).forEach((key) => {
      const index = parseInt(key);
      const videoRef = videoRefs.current[index];
      if (videoRef && index !== activeIndex) {
        videoRef.pauseAsync().catch(err => console.log('Pause error:', err));
      }
    });

    // 确保当前视频开始播放
    const currentVideoRef = videoRefs.current[activeIndex];
    if (currentVideoRef) {
      currentVideoRef.playAsync().catch(err => console.log('Play error:', err));
    }

    // 🔥 开始追踪视频播放时间（达到阈值时自动增加观看次数）
    const currentJob = jobs[activeIndex];
    if (currentJob?.id) {
      // 停止之前视频的追踪
      jobs.forEach((job: any, index: number) => {
        if (index !== activeIndex && job?.id) {
          stopTracking(job.id);
        }
      });
      // 开始追踪当前视频
      startTracking(currentJob.id, currentJob.videoDuration);
    }
  }, [activeIndex, jobs, startTracking, stopTracking]);

  // 手势动画值
  const translateY = useSharedValue(0);
  const contextY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const contextX = useSharedValue(0);

  // 切换到下一个视频
  const goToNext = useCallback(() => {
    const nextIndex = (activeIndex + 1) % jobs.length;
    setActiveIndex(nextIndex);
    // 切换视频后恢复播放状态
    setIsPlaying(true);
  }, [activeIndex, jobs.length]);

  // 切换到上一个视频
  const goToPrevious = useCallback(() => {
    const prevIndex = activeIndex === 0 ? jobs.length - 1 : activeIndex - 1;
    setActiveIndex(prevIndex);
    // 切换视频后恢复播放状态
    setIsPlaying(true);
  }, [activeIndex, jobs.length]);

  // 返回到当前视频的详情页（根据 videoType 跳转到不同的详情页）
  const goToJobDetail = useCallback(() => {
    const currentJob = jobs[activeIndex];
    const currentJobId = currentJob?.id;
    const videoType = (currentJob as any)?.videoType;

    if (currentJobId) {
      // 根据 videoType 跳转到不同的详情页
      if (videoType === 'my_skill') {
        router.replace({
          pathname: '/(tabs)/home/skill-detail',
          params: { skillId: currentJobId },
        } as any);
      } else if (videoType === 'my_company') {
        router.replace({
          pathname: '/(tabs)/home/company-detail',
          params: { companyId: currentJobId },
        } as any);
      } else {
        // job_offer 或其他类型
        router.replace({
          pathname: `/(tabs)/home/${currentJobId}` as any,
          params: {
            isFullscreen: 'false',
            autoPlay: 'false',
          },
        } as any);
      }
    } else {
      router.back();
    }
  }, [router, jobs, activeIndex]);

  // 切换播放/暂停 - 必须在 tapGesture 之前定义
  const togglePlayPause = useCallback(() => {
    setIsPlaying(prev => !prev);
  }, []);

  // 点击手势 - 单击屏幕中央区域暂停/播放
  const tapGesture = Gesture.Tap()
    .onEnd((event) => {
      // 只在屏幕中央区域响应点击（避免与边缘按钮冲突）
      const tapX = event.x;
      const tapY = event.y;
      const marginX = 70; // 左右边距
      const marginTop = 120; // 顶部边距（避开返回按钮和静音按钮）
      const marginBottom = 280; // 底部边距（避开职位信息和右侧按钮）

      const isInCenterArea =
        tapX > marginX &&
        tapX < SCREEN_WIDTH - marginX &&
        tapY > marginTop &&
        tapY < SCREEN_HEIGHT - marginBottom;

      if (isInCenterArea) {
        runOnJS(togglePlayPause)();
      }
    });

  // 滑动手势 - 支持上下滑动切换视频和右滑返回
  // 添加 activeOffset 确保只有明确的滑动才激活手势，点击按钮不会触发
  const panGesture = Gesture.Pan()
    .activeOffsetY([-10, 10]) // 垂直方向需要移动 10px 才激活（降低阈值）
    .activeOffsetX([-10, 10]) // 水平方向需要移动 10px 才激活（降低阈值）
    .onStart(() => {
      contextY.value = translateY.value;
      contextX.value = translateX.value;
    })
    .onUpdate((event) => {
      // 判断主要滑动方向
      const isVertical = Math.abs(event.translationY) > Math.abs(event.translationX);

      if (isVertical) {
        // 垂直滑动 - 切换视频
        translateY.value = contextY.value + event.translationY;
      } else {
        // 水平滑动 - 只允许向右滑动
        if (event.translationX > 0) {
          translateX.value = contextX.value + event.translationX;
        }
      }
    })
    .onEnd((event) => {
      const isVertical = Math.abs(event.translationY) > Math.abs(event.translationX);

      if (isVertical) {
        // 垂直滑动逻辑
        const threshold = videoHeight * 0.15; // 降低到 15% 的屏幕高度，更敏感
        const velocity = Math.abs(event.velocityY);

        // 如果滑动速度快，降低距离要求
        const effectiveThreshold = velocity > 500 ? threshold * 0.5 : threshold;

        if (event.translationY < -effectiveThreshold) {
          // 向上滑动 - 下一个视频（无回弹动画）
          runOnJS(goToNext)();
          translateY.value = 0;
        } else if (event.translationY > effectiveThreshold) {
          // 向下滑动 - 上一个视频（无回弹动画）
          runOnJS(goToPrevious)();
          translateY.value = 0;
        } else {
          // 回弹到原位
          translateY.value = withSpring(0, {
            damping: 20,
            stiffness: 90,
          });
        }
      } else {
        // 水平滑动逻辑
        const swipeThreshold = SCREEN_WIDTH * 0.3; // 30% 的屏幕宽度

        if (event.translationX > swipeThreshold) {
          // 向右滑动 - 返回职位详情页
          runOnJS(goToJobDetail)();
          translateX.value = 0;
        } else {
          // 回弹到原位
          translateX.value = withSpring(0, {
            damping: 20,
            stiffness: 90,
          });
        }
      }
    });

  // 组合手势 - Tap 和 Pan 同时支持
  // Race: 第一个激活的手势会获取控制权
  // Simultaneous: 多个手势可以同时激活
  // Exclusive: 互斥，只有一个可以激活
  const combinedGesture = Gesture.Race(tapGesture, panGesture);

  // 当前视频动画样式
  const currentVideoStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: translateY.value },
        { translateX: translateX.value },
      ],
      opacity: interpolate(
        Math.abs(translateY.value) + Math.abs(translateX.value),
        [0, videoHeight * 0.5],
        [1, 0.5],
        Extrapolate.CLAMP
      ),
    };
  });
  
  // 下一个视频动画样式
  const nextVideoStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: videoHeight + translateY.value }],
      opacity: interpolate(
        translateY.value,
        [-videoHeight * 0.5, 0],
        [1, 0],
        Extrapolate.CLAMP
      ),
    };
  });
  
  // 上一个视频动画样式
  const prevVideoStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: -videoHeight + translateY.value }],
      opacity: interpolate(
        translateY.value,
        [0, videoHeight * 0.5],
        [0, 1],
        Extrapolate.CLAMP
      ),
    };
  });

  // 获取视频数据
  const getJobAtIndex = (index: number) => {
    if (index < 0 || index >= jobs.length) return null;
    return jobs[index];
  };

  const currentJob = getJobAtIndex(activeIndex);
  const nextJob = getJobAtIndex((activeIndex + 1) % jobs.length);
  const prevJob = getJobAtIndex(activeIndex === 0 ? jobs.length - 1 : activeIndex - 1);

  if (!currentJob) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No videos available</Text>
      </View>
    );
  }

  // 渲染单个视频项 - 只渲染视频本身，在 GestureDetector 内部使用
  const renderVideoOnly = (job: any, style: any, index: number, position: 'prev' | 'current' | 'next') => {
    if (!job) return null;

    const isCurrentVideo = index === activeIndex;

    // 根据视频 aspect ratio 计算视频尺寸
    const videoSize = calculateFullscreenVideoSize(job.aspectRatio);

    return (
      <Animated.View key={`video-${position}-${job.id}`} style={[styles.videoContainer, style]}>
        {/* 视频播放器 - 居中显示 */}
        <View style={styles.videoWrapper}>
          <Video
            ref={(ref) => {
              videoRefs.current[index] = ref;
              // 🔥 如果是当前视频，同时赋给 currentVideoRef
              if (isCurrentVideo) {
                currentVideoRef.current = ref;
              }
            }}
            source={{ uri: job.videoUrl }}
            style={[
              styles.video,
              {
                width: videoSize.width,
                height: videoSize.height,
              }
            ]}
            resizeMode={ResizeMode.CONTAIN}
            isLooping
            shouldPlay={isCurrentVideo && isPlaying}
            isMuted={isMuted}
            useNativeControls={false}
            progressUpdateIntervalMillis={200}
            onError={(error) => console.log('Video error:', error)}
            onPlaybackStatusUpdate={(status) => {
              if (isCurrentVideo && status.isLoaded && status.positionMillis !== undefined) {
                setVideoPositionMillis(status.positionMillis);
              }
            }}
          />
        </View>

        {/* 字幕文本 - 渲染在视频区域中间偏下位置 */}
        {isCurrentVideo && job.videoId && (
          <SubtitleText
            currentCue={subtitleState.currentCue}
            subtitlesEnabled={subtitleState.subtitlesEnabled}
          />
        )}
      </Animated.View>
    );
  };

  // 处理需要登录的操作
  const handleAuthenticatedAction = (
    action: () => void,
    loginMessage: string,
    actionType: PendingActionType
  ) => {
    if (!isAuthenticated) {
      const job = currentJob;
      if (job) {
        // 保存 pending job action 信息，登录后跳转到职位详情页
        setPendingJobApply({
          jobId: job.id,
          jobTitle: job.title,
          company: typeof job.company === 'string' ? job.company : job.company?.name || 'Company',
          action: actionType,
        });
        // 设置返回参数，然后使用 router.back() 退出全屏
        setFullscreenReturnParams({
          action: 'showLoginModal',
          jobId: job.id,
          loginMessage: loginMessage,
        });
        router.back();
      }
    } else {
      action();
    }
  };

  // 渲染当前视频的 UI 控件 - 在 GestureDetector 外部使用
  const renderCurrentVideoUI = () => {
    const job = currentJob;
    if (!job) return null;

    const isItemLiked = isLiked(job.id);

    return (
      <View style={styles.uiOverlay} pointerEvents="box-none">
        {/* 点击暂停/播放现在由 GestureDetector 的 tapGesture 处理 */}

        {/* 播放/暂停图标 - 屏幕正中间，不响应触摸事件 */}
        {!isPlaying && (
          <View style={styles.playPauseIconContainer} pointerEvents="none">
            <View style={styles.playPauseIcon}>
              <Ionicons name="play" size={60} color="white" />
            </View>
          </View>
        )}

        {/* 右上角静音按钮 */}
        <TouchableOpacity
          style={styles.muteButton}
          onPress={() => toggleMute()}
        >
          <View style={styles.muteBtnContainer}>
            <Ionicons
              name={isMuted ? "volume-mute" : "volume-high"}
              size={24}
              color="white"
            />
          </View>
        </TouchableOpacity>

        {/* 右下角操作按钮 */}
        <View style={[styles.rightActions, { bottom: bottomTabBarHeight + 50 }]}>
          {/* 喜欢按钮 (心形) */}
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleAuthenticatedAction(
              () => toggleLike(job.id),
              t('common.loginToSave'),
              'like'
            )}
          >
            <Ionicons
              name={isAuthenticated && isItemLiked ? "heart" : "heart-outline"}
              size={32}
              color={isAuthenticated && isItemLiked ? "#FF3B30" : "white"}
            />
            <Text style={styles.actionText}>{formatCount(job.likesCount)}</Text>
          </TouchableOpacity>

          {/* 评论按钮 */}
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              if (!isAuthenticated) {
                // 未登录：设置返回参数并退出全屏
                setPendingJobApply({
                  jobId: job.id,
                  jobTitle: job.title,
                  company: typeof job.company === 'string' ? job.company : job.company?.name || 'Company',
                  action: 'comment',
                });
                setFullscreenReturnParams({
                  action: 'showLoginModal',
                  jobId: job.id,
                  loginMessage: t('common.loginToComment'),
                });
                router.back();
              } else {
                // 已登录：设置返回参数并退出全屏到职位详情页的评论子页面
                setFullscreenReturnParams({
                  action: 'showComments',
                  jobId: job.id,
                });
                router.back();
              }
            }}
          >
            <Ionicons name="chatbubble-outline" size={28} color="white" />
            <Text style={styles.actionText}>{formatCount(job.commentsCount)}</Text>
          </TouchableOpacity>

          {/* 收藏按钮 (书签) */}
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleAuthenticatedAction(
              () => toggleBookmark(job.id),
              t('common.loginToSave'),
              'bookmark'
            )}
          >
            <Ionicons
              name={isAuthenticated && isBookmarked(job.id) ? "bookmark" : "bookmark-outline"}
              size={28}
              color={isAuthenticated && isBookmarked(job.id) ? "#1A3A5C" : "white"}
            />
            <Text style={styles.actionText}>{formatCount(job.bookmarksCount)}</Text>
          </TouchableOpacity>

          {/* 分享按钮 - 退出全屏到职位详情页并显示分享模态框 */}
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              if (!isAuthenticated) {
                // 未登录：设置返回参数并退出全屏
                setPendingJobApply({
                  jobId: job.id,
                  jobTitle: job.title,
                  company: typeof job.company === 'string' ? job.company : job.company?.name || 'Company',
                  action: 'share',
                });
                setFullscreenReturnParams({
                  action: 'showLoginModal',
                  jobId: job.id,
                  loginMessage: t('common.loginToShare'),
                });
                router.back();
              } else {
                // 已登录：设置返回参数并退出全屏到职位详情页显示分享模态框
                setFullscreenReturnParams({
                  action: 'showShareModal',
                  jobId: job.id,
                });
                router.back();
              }
            }}
          >
            <Ionicons name="share-outline" size={28} color="white" />
            <Text style={styles.actionText}>{formatCount(job.sharesCount)}</Text>
          </TouchableOpacity>

          {/* CC 字幕按钮 - 使用共享的字幕状态 */}
          {job.videoId && (
            <SubtitleCCButton state={subtitleState} />
          )}
        </View>

        {/* 左下角全屏切换按钮 */}
        <TouchableOpacity
          style={[styles.fullscreenToggleBtn, { bottom: bottomTabBarHeight + 30 }]}
          onPress={() => goToJobDetail()}
          activeOpacity={0.8}
        >
          <MaterialIcons name="fullscreen-exit" size={24} color="#fff" />
        </TouchableOpacity>

        {/* 底部信息区域 - Apply 按钮距离屏幕底部固定 */}
        {/* showBlurEffect 控制是否显示毛玻璃效果 */}
        {/* pointerEvents="box-none" 让手势能穿透到 GestureDetector */}
        <View style={styles.bottomInfoWrapper} pointerEvents="box-none">
          {showBlurEffect && (
            <BlurView
              intensity={25}
              tint="light"
              style={[StyleSheet.absoluteFill, styles.bottomBlurView]}
              pointerEvents="none"
            />
          )}
          {/* 底部信息内容 - 从下往上布局 */}
          <View style={styles.bottomInfoContent} pointerEvents="box-none">
            <Text style={styles.jobTitle} numberOfLines={2}>{job.title}</Text>

            <View style={styles.companyInfo}>
              <Text style={styles.companyName}>
                {typeof job.company === 'string' ? job.company : job.company?.name || 'Company'}
              </Text>
            </View>

            {/* 根据 videoType 显示不同的元信息 */}
            {(() => {
              const videoType = (job as any).videoType;
              // my_skill: Candidate 发布的技能展示视频
              if (videoType === 'my_skill') {
                return (
                  <View style={styles.jobMeta}>
                    {job.location && (
                      <View style={styles.metaItem}>
                        <Ionicons name="location-outline" size={14} color="#fff" />
                        <Text style={styles.metaText}>{job.location}</Text>
                      </View>
                    )}
                    {(job as any).tags && (job as any).tags.length > 0 && (
                      <View style={styles.metaItem}>
                        <Ionicons name="pricetag-outline" size={14} color="#fff" />
                        <Text style={styles.metaText}>{(job as any).tags.slice(0, 3).join(', ')}</Text>
                      </View>
                    )}
                  </View>
                );
              }
              // my_company: Recruiter 发布的公司介绍视频
              if (videoType === 'my_company') {
                return (
                  <View style={styles.jobMeta}>
                    {job.location && (
                      <View style={styles.metaItem}>
                        <Ionicons name="location-outline" size={14} color="#fff" />
                        <Text style={styles.metaText}>{job.location}</Text>
                      </View>
                    )}
                    {(job as any).tags && (job as any).tags.length > 0 && (
                      <View style={styles.metaItem}>
                        <Ionicons name="pricetag-outline" size={14} color="#fff" />
                        <Text style={styles.metaText}>{(job as any).tags.slice(0, 3).join(', ')}</Text>
                      </View>
                    )}
                  </View>
                );
              }
              // course: 课程视频（暂未实现，预留支持）
              if (videoType === 'course') {
                return (
                  <View style={styles.jobMeta}>
                    {(job as any).tags && (job as any).tags.length > 0 && (
                      <View style={styles.metaItem}>
                        <Ionicons name="school-outline" size={14} color="#fff" />
                        <Text style={styles.metaText}>{(job as any).tags.slice(0, 3).join(', ')}</Text>
                      </View>
                    )}
                  </View>
                );
              }
              // job_offer: 默认 - 招聘视频，显示完整职位信息
              return (
                <View style={styles.jobMeta}>
                  <View style={styles.metaItem}>
                    <Ionicons name="location-outline" size={14} color="#fff" />
                    <Text style={styles.metaText}>{job.location}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="briefcase-outline" size={14} color="#fff" />
                    <Text style={styles.metaText}>{job.jobType || 'Full-time'}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="cash-outline" size={14} color="#fff" />
                    <Text style={styles.metaText}>{cleanSalaryText(job.salary)} {formatSalaryPeriod(job.salaryPeriod)}</Text>
                  </View>
                </View>
              );
            })()}

            {/* Apply 按钮 or 申请状态 or Chat Me 按钮 */}
            {(() => {
              const videoType = (job as any).videoType;

              // my_skill 类型：显示 Chat Me 按钮或 Edit 按钮
              if (videoType === 'my_skill') {
                const ownerId = (job as any).userId || (job as any).ownerId;
                const ownerName = (job as any).userName || 'User';
                const skillId = job.id;
                const isOwner = isAuthenticated && user?.id === ownerId;

                // 如果是发布者，显示 Edit 按钮
                if (isOwner) {
                  const handleEdit = () => {
                    console.log('[Edit] Navigating to edit skill:', skillId);
                    router.replace({
                      pathname: '/(tabs)/my-jobs/edit-skills',
                      params: { skillId: skillId },
                    } as any);
                  };

                  return (
                    <TouchableOpacity
                      style={[styles.applyBtn, { backgroundColor: '#2196F3' }]}
                      onPress={handleEdit}
                    >
                      <Text style={styles.applyBtnText}>{t('common.edit')}</Text>
                    </TouchableOpacity>
                  );
                }

                // 不是发布者，显示 Chat Me 按钮
                const handleChatMe = () => {
                  console.log('[Chat Me] ownerId:', ownerId, 'ownerName:', ownerName, 'isAuthenticated:', isAuthenticated);

                  if (!isAuthenticated) {
                    // 未登录：设置 pending action，退出全屏并显示登录模态框
                    setPendingJobApply({
                      jobId: skillId,
                      jobTitle: job.title || 'My Skill',
                      company: ownerName,
                      action: 'chat_skill',
                      skillId: skillId,
                      ownerId: ownerId,
                      ownerName: ownerName,
                    });
                    // 设置返回参数，退出全屏后显示登录模态框
                    setFullscreenReturnParams({
                      action: 'showLoginModal',
                      jobId: skillId,
                      loginMessage: t('common.loginToChat') || 'Please log in to chat',
                    });
                    router.back();
                    return;
                  }

                  // 已登录：跳转到 skill-detail 页面并自动触发聊天
                  // 这样可以确保 Stream Chat 连接已建立
                  console.log('[Chat Me] Redirecting to skill-detail with autoChat');
                  router.replace({
                    pathname: '/(tabs)/home/skill-detail',
                    params: { skillId: skillId, autoChat: 'true' },
                  } as any);
                };

                return (
                  <TouchableOpacity
                    style={[styles.applyBtn, { backgroundColor: '#4CAF50' }]}
                    onPress={handleChatMe}
                  >
                    <Text style={styles.applyBtnText}>{t('skill.chatMe')}</Text>
                  </TouchableOpacity>
                );
              }

              // job_offer 类型：显示 Apply Now 或申请状态
              const existingApplication = getApplicationByJobId(job.id);
              const hasApplied = !!existingApplication;

              if (hasApplied && existingApplication) {
                // Show application status badge - clickable to view application details
                const statusConfig = APPLICATION_STATUS_CONFIG[existingApplication.status];
                return (
                  <TouchableOpacity
                    style={[styles.applicationStatusBtn, { backgroundColor: statusConfig?.backgroundColor || '#E3F2FD' }]}
                    onPress={() => {
                      // Navigate to application detail page
                      router.push({
                        pathname: '/(tabs)/my-jobs/application-detail',
                        params: { applicationId: existingApplication.id },
                      } as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name={statusConfig?.icon as any || 'checkmark-circle'}
                      size={18}
                      color={statusConfig?.color || '#2196F3'}
                    />
                    <Text style={[styles.applicationStatusText, { color: statusConfig?.color || '#2196F3' }]}>
                      {getStatusLabel(existingApplication.status, language)}
                    </Text>
                  </TouchableOpacity>
                );
              }

              // Show Apply Now button
              return (
                <TouchableOpacity
                  style={[styles.applyBtn, { backgroundColor: colors.tint }]}
                  onPress={() => {
                    // Check if user is authenticated
                    if (!isAuthenticated) {
                      // 未登录：设置返回参数并退出全屏
                      setPendingJobApply({
                        jobId: job.id,
                        jobTitle: job.title,
                        company: typeof job.company === 'string' ? job.company : job.company?.name || 'Company',
                        action: 'apply',
                      });
                      setFullscreenReturnParams({
                        action: 'showLoginModal',
                        jobId: job.id,
                        loginMessage: t('common.loginToApply'),
                      });
                      router.back();
                      return;
                    }

                    // Check if user is a candidate (only candidates can apply)
                    if (!isCandidate) {
                      // 非 Candidate：直接返回职位详情页
                      router.back();
                      return;
                    }

                    // Candidate 已登录：设置返回参数并退出全屏，然后跳转到申请页面
                    setFullscreenReturnParams({
                      action: 'goToApply',
                      jobId: job.id,
                    });
                    router.back();
                  }}
                >
                  <Text style={styles.applyBtnText}>{t('job.applyNow')}</Text>
                </TouchableOpacity>
              );
            })()}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* 左上角返回按钮 - 始终显示 */}
      <TouchableOpacity
        style={[styles.topLeftBackBtn, { top: insets.top + 10 }]}
        onPress={goToJobDetail}
        activeOpacity={0.8}
      >
        <View style={styles.backBtnCircle}>
          <Ionicons name="chevron-back" size={24} color="white" />
        </View>
      </TouchableOpacity>

      {/* 手势检测容器 - 支持整个屏幕上下滑动翻页 + 点击暂停 */}
      <GestureDetector gesture={combinedGesture}>
        <View style={styles.gestureContainer}>
          {/* 上一个视频 */}
          {prevJob && renderVideoOnly(prevJob, prevVideoStyle, activeIndex === 0 ? jobs.length - 1 : activeIndex - 1, 'prev')}

          {/* 当前视频 */}
          {renderVideoOnly(currentJob, currentVideoStyle, activeIndex, 'current')}

          {/* 下一个视频 */}
          {nextJob && renderVideoOnly(nextJob, nextVideoStyle, (activeIndex + 1) % jobs.length, 'next')}
        </View>
      </GestureDetector>

      {/* 当前视频的 UI 控件 - 在 GestureDetector 外部，确保按钮可点击 */}
      {renderCurrentVideoUI()}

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

      {/* 分享到聊天模态框 */}
      <ShareToChatModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        jobId={jobs[activeIndex]?.id || ''}
        jobTitle={jobs[activeIndex]?.title}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  errorText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    zIndex: 100,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topLeftBackBtn: {
    position: 'absolute',
    left: 16,
    zIndex: 200,
  },
  backBtnCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBarTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  gestureContainer: {
    flex: 1,
  },
  uiOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50, // 在 GestureDetector 之上
  },
  videoContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
  },
  videoWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  video: {
    // width 和 height 由内联样式动态设置
  },
  // videoTouchArea 已移除 - 点击暂停/播放现在由 GestureDetector 的 tapGesture 处理
  playPauseIconContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2, // 在 videoTouchArea 之上，但在按钮之下
  },
  playPauseIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  muteButton: {
    position: 'absolute',
    top: 60,
    right: 16,
    zIndex: 100, // 高 zIndex，确保按钮可点击
  },
  muteBtnContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightActions: {
    position: 'absolute',
    right: 20,
    // bottom 通过内联样式动态设置
    gap: 24,
    alignItems: 'center',
    zIndex: 100, // 高 zIndex，确保按钮可点击
  },
  actionBtn: {
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  bottomInfoWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    // Apply 按钮距离屏幕底部 300px，加上按钮高度和内边距
    paddingBottom: 80,
    zIndex: 5,
  },
  bottomBlurView: {
    // 毛玻璃效果的圆角
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  bottomInfoContent: {
    paddingHorizontal: 16,
    paddingTop: 20, // 顶部内边距
    paddingRight: 80, // 为右侧按钮留出空间
    paddingBottom: 16, // 底部内边距
    gap: 6,
  },
  companyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },
  companyName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.9,
  },
  jobTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 26,
  },
  jobMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.9,
  },
  applyBtn: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  applyBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  applicationStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 8,
    gap: 6,
  },
  applicationStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  fullscreenToggleBtn: {
    position: 'absolute',
    left: 16,
    // bottom 通过内联样式动态设置
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100, // 高 zIndex，确保按钮可点击
  },
});
