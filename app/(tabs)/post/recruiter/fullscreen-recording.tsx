import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Animated,
  Alert,
  ActivityIndicator,
  TextInput,
  PanResponder,
  Platform,
  NativeModules,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { usePostStore } from '@/src/store/post-store';
import { generateRecruiterPrompt } from '@/src/services/groq-ai';

const { width, height } = Dimensions.get('window');

// 获取系统语言
const getSystemLanguage = (): string => {
  const locale = Platform.OS === 'ios'
    ? NativeModules.SettingsManager?.settings?.AppleLocale ||
      NativeModules.SettingsManager?.settings?.AppleLanguages?.[0]
    : NativeModules.I18nManager?.localeIdentifier;

  if (locale?.startsWith('zh')) return 'zh';
  if (locale?.startsWith('fr')) return 'fr';
  if (locale?.startsWith('es')) return 'es';
  return 'en';
};

// 支持的语言
const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
];

// AI 提示词关键词数据
interface KeywordCategory {
  title: string;
  keywords: string[];
}

const KEYWORD_CATEGORIES: KeywordCategory[] = [
  {
    title: '职位名称',
    keywords: ['Software Engineer', 'Product Manager', 'Designer', 'Data Analyst', 'Marketing Manager'],
  },
  {
    title: '职位描述',
    keywords: ['Innovative', 'Fast-paced', 'Collaborative', 'Remote-friendly', 'Growth-oriented'],
  },
  {
    title: '工作职责',
    keywords: ['Develop features', 'Lead projects', 'Analyze data', 'Design UI/UX', 'Manage team'],
  },
  {
    title: '技能要求',
    keywords: ['React', 'TypeScript', 'Python', 'SQL', 'AWS', 'Figma', 'Communication'],
  },
  {
    title: '工作经验',
    keywords: ['Entry-level', '2-3 years', '5+ years', 'Senior', 'Lead'],
  },
  {
    title: '薪资福利',
    keywords: ['Competitive salary', 'Health insurance', 'Stock options', 'Flexible hours', 'Remote work'],
  },
  {
    title: '公司介绍',
    keywords: ['Startup', 'Tech company', 'Fortune 500', 'B2B SaaS', 'E-commerce'],
  },
  {
    title: '公司愿景',
    keywords: ['Innovation', 'Sustainability', 'Customer-first', 'Global impact', 'Industry leader'],
  },
];

export default function FullscreenRecordingScreen() {
  const router = useRouter();
  const { updateRecruiterFormData, setHasUnsavedChanges, recruiterFormData } = usePostStore();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [isRecording, setIsRecording] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedVideoUri, setRecordedVideoUri] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [showPrompt, setShowPrompt] = useState(true);
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [promptText, setPromptText] = useState(
    'Introduce the key responsibilities and daily tasks for this position. Explain what a typical day looks like and what the candidate will be working on.'
  );

  // AI 关键词面板状态
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [selectedKeywords, setSelectedKeywords] = useState<Record<string, string[]>>({});
  const [customKeywords, setCustomKeywords] = useState<Record<string, string[]>>({});
  const [newKeywordInput, setNewKeywordInput] = useState<Record<string, string>>({});
  const [selectedLanguage, setSelectedLanguage] = useState<string>(getSystemLanguage());

  // 提示词区域状态
  const [promptFontSize, setPromptFontSize] = useState(16);
  const [promptHeight, setPromptHeight] = useState(height * 0.3); // 初始高度 30%
  const [showPromptMinimized, setShowPromptMinimized] = useState(false); // 提示词是否最小化
  const promptHeightAnim = useRef(new Animated.Value(height * 0.3)).current;

  const recordButtonScale = useRef(new Animated.Value(1)).current;
  const timerInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoRef = useRef<any>(null);
  const cameraReadyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!permission) {
      requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    // 组件挂载时重置相机状态
    setIsCameraReady(false);
    console.log('FullscreenRecording component mounted, waiting for camera...');

    // 备用方案：如果 onCameraReady 没有触发，使用延迟自动启用
    // 这是一个安全网，确保相机在合理时间后可用
    cameraReadyTimeoutRef.current = setTimeout(() => {
      if (!isCameraReady) {
        console.log('Camera ready timeout - enabling camera after 3 seconds');
        setIsCameraReady(true);
      }
    }, 3000); // 3 秒后自动启用

    return () => {
      // 清理计时器
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
      if (cameraReadyTimeoutRef.current) {
        clearTimeout(cameraReadyTimeoutRef.current);
      }
      console.log('FullscreenRecording component unmounted');
    };
  }, []);

  // 当录制的视频 URI 改变时，重置相关状态
  useEffect(() => {
    if (recordedVideoUri) {
      // 有新视频：重置视频加载状态
      console.log('📹 New video recorded, resetting video loaded state');
      setIsVideoLoaded(false);
    } else {
      // 清除视频（重新录制）：重置相机状态
      console.log('🎥 Video cleared, resetting camera state for re-recording');
      setIsCameraReady(false);
      setIsVideoLoaded(false);

      // 清除之前的超时（如果有）
      if (cameraReadyTimeoutRef.current) {
        clearTimeout(cameraReadyTimeoutRef.current);
        cameraReadyTimeoutRef.current = null;
      }

      // 设置超时以确保相机就绪（备用方案）
      // 如果 onCameraReady 没有触发，3秒后自动启用相机
      cameraReadyTimeoutRef.current = setTimeout(() => {
        console.log('⏰ Camera ready timeout (re-recording) - enabling camera after 3 seconds');
        setIsCameraReady(true);
        cameraReadyTimeoutRef.current = null;
      }, 3000);
    }
  }, [recordedVideoUri]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleRecordPress = async () => {
    // **重要：先检查是否是重新录制，再检查相机是否就绪**
    // 如果已经有录制的视频，重新录制（不需要检查相机状态）
    if (recordedVideoUri) {
      console.log('🔄 Retaking video, clearing previous recording...');
      setRecordedVideoUri(null);
      setRecordingTime(0); // 归零计时器
      setIsPlaying(false);
      setIsVideoLoaded(false); // 重置视频加载状态
      // 清除可能存在的计时器
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
        timerInterval.current = null;
      }

      // 重要：清除 recordedVideoUri 后，React 会重新渲染并显示相机组件
      // 相机组件会重新挂载并触发 onCameraReady 回调
      // useEffect 会设置 3 秒超时确保相机就绪
      console.log('⏳ Camera will re-initialize automatically...');
      return;
    }

    // **优化点：更严格的检查，防止异步问题**
    // 只有在开始新录制或停止录制时才检查相机状态
    if (!cameraRef.current || !isCameraReady) {
      // 检查 isRecording 状态可以避免重复弹出 Alert
      if (!isRecording) {
        console.warn('⚠️ Camera not ready, blocking record action');
        console.log('📊 Camera state:', {
          hasCameraRef: !!cameraRef.current,
          isCameraReady,
          isRecording,
          hasRecordedVideo: !!recordedVideoUri,
        });
        Alert.alert('Camera not ready', 'Please wait for the camera to initialize');
      }
      return; // 立即退出，防止调用 recordAsync()
    }

    if (isRecording) {
      // 停止录制
      try {
        cameraRef.current.stopRecording();
        setIsRecording(false);
        if (timerInterval.current) {
          clearInterval(timerInterval.current);
        }

        // 动画：按钮恢复
        Animated.spring(recordButtonScale, {
          toValue: 1,
          useNativeDriver: true,
        }).start();
      } catch (error) {
        console.error('Error stopping recording:', error);
        setIsRecording(false);
        if (timerInterval.current) {
          clearInterval(timerInterval.current);
        }
      }
    } else {
      // 开始录制 - 再次检查相机状态
      if (!cameraRef.current || !isCameraReady) {
        console.warn('Camera became unavailable before recording started');
        Alert.alert('Error', 'Camera is not available');
        return;
      }

      try {
        console.log('Starting video recording...');
        setIsRecording(true);
        setRecordingTime(0);

        // 启动计时器
        timerInterval.current = setInterval(() => {
          setRecordingTime(prev => prev + 1);
        }, 1000);

        // 动画：按钮缩小
        Animated.spring(recordButtonScale, {
          toValue: 0.8,
          useNativeDriver: true,
        }).start();

        // **关键修复：根据 expo-camera issue #27528，添加 600ms 延迟**
        // 参考：https://github.com/expo/expo/issues/27528#issuecomment-2099022627
        // 这个延迟确保相机在 video 模式下完全准备好
        console.log('Waiting 600ms for camera to be fully ready...');
        await new Promise(resolve => setTimeout(resolve, 600));

        // 再次检查相机引用
        if (!cameraRef.current) {
          throw new Error('Camera reference lost');
        }

        console.log('Calling recordAsync...');
        const video = await cameraRef.current.recordAsync({
          maxDuration: 60, // 最大 60 秒
        });

        console.log('Recording completed:', video?.uri);

        // 录制完成后，清除计时器和状态
        // 这会在以下情况触发：
        // 1. 用户点击停止按钮（已在上面处理）
        // 2. 达到最大时长
        // 3. 镜头翻转导致录制停止（expo-camera 原生行为）
        setIsRecording(false);
        if (timerInterval.current) {
          clearInterval(timerInterval.current);
          timerInterval.current = null;
        }

        if (video) {
          // 保存录制的视频 URI
          console.log('📹 New video recorded, resetting video loaded state');
          setRecordedVideoUri(video.uri);
          setIsVideoLoaded(false); // 重置视频加载状态
          setIsPlaying(false); // 重置播放状态
        }
      } catch (error) {
        console.error('Error recording video:', error);

        // 检查错误类型
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('Error details:', errorMessage);

        Alert.alert('Error', 'Failed to record video. Please try again.');
        setIsRecording(false);
        if (timerInterval.current) {
          clearInterval(timerInterval.current);
        }

        // 恢复按钮动画
        Animated.spring(recordButtonScale, {
          toValue: 1,
          useNativeDriver: true,
        }).start();
      }
    }
  };

  const handleSwitchCamera = () => {
    // 允许在任何时候切换镜头（包括录制时）
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const handleTogglePrompt = () => {
    if (showPromptMinimized) {
      // 从最小化恢复
      setShowPromptMinimized(false);
      setShowPrompt(true);
    } else {
      // 关闭提示词
      setShowPrompt(false);
      setShowPromptMinimized(true);
    }
  };

  const handleMinimizePrompt = () => {
    setShowPrompt(false);
    setShowPromptMinimized(true);
  };

  const handleRestorePrompt = () => {
    setShowPrompt(true);
    setShowPromptMinimized(false);
  };

  const handleIncreaseFontSize = () => {
    setPromptFontSize(prev => Math.min(prev + 2, 24)); // 最大 24
  };

  const handleDecreaseFontSize = () => {
    setPromptFontSize(prev => Math.max(prev - 2, 12)); // 最小 12
  };

  // 创建拖拽手势处理器
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        // 计算新的高度（向上拖拽增加高度，向下拖拽减少高度）
        const newHeight = promptHeight - gestureState.dy;
        const minHeight = 200;
        const maxHeight = height - 200;

        // 限制高度范围
        const clampedHeight = Math.max(minHeight, Math.min(maxHeight, newHeight));
        promptHeightAnim.setValue(clampedHeight);
      },
      onPanResponderRelease: (_, gestureState) => {
        // 更新最终高度
        const newHeight = promptHeight - gestureState.dy;
        const minHeight = 200;
        const maxHeight = height - 200;
        const clampedHeight = Math.max(minHeight, Math.min(maxHeight, newHeight));

        setPromptHeight(clampedHeight);

        // 平滑动画到最终位置
        Animated.spring(promptHeightAnim, {
          toValue: clampedHeight,
          useNativeDriver: false,
        }).start();
      },
    })
  ).current;

  const handleToggleAIPanel = () => {
    setShowAIPanel(prev => !prev);
    // 关闭 AI 面板时，关闭提示词显示
    if (showAIPanel) {
      setShowPrompt(false);
    }
  };

  const handleKeywordToggle = (category: string, keyword: string) => {
    setSelectedKeywords(prev => {
      const categoryKeywords = prev[category] || [];
      const isSelected = categoryKeywords.includes(keyword);

      if (isSelected) {
        // 取消选择
        return {
          ...prev,
          [category]: categoryKeywords.filter(k => k !== keyword),
        };
      } else {
        // 添加选择
        return {
          ...prev,
          [category]: [...categoryKeywords, keyword],
        };
      }
    });
  };

  const handleAddCustomKeyword = (category: string) => {
    const input = newKeywordInput[category]?.trim();
    if (!input) return;

    setCustomKeywords(prev => {
      const categoryKeywords = prev[category] || [];
      if (categoryKeywords.includes(input)) {
        return prev; // 已存在，不重复添加
      }
      return {
        ...prev,
        [category]: [...categoryKeywords, input],
      };
    });

    // 自动选中新添加的关键词
    setSelectedKeywords(prev => {
      const categoryKeywords = prev[category] || [];
      return {
        ...prev,
        [category]: [...categoryKeywords, input],
      };
    });

    // 清空输入框
    setNewKeywordInput(prev => ({
      ...prev,
      [category]: '',
    }));
  };

  const handleGeneratePromptFromKeywords = async () => {
    // 收集所有选中的关键词
    const allKeywords: string[] = [];
    Object.values(selectedKeywords).forEach(keywords => {
      allKeywords.push(...keywords);
    });

    if (allKeywords.length === 0) {
      Alert.alert('No keywords selected', 'Please select at least one keyword to generate a prompt.');
      return;
    }

    setIsGeneratingPrompt(true);
    setShowAIPanel(false); // 关闭 AI 面板
    setShowPrompt(true); // 显示提示词
    setShowPromptMinimized(false); // 确保提示词可见

    try {
      // 构建上下文，包含选中的关键词
      const keywordsByCategory: Record<string, string[]> = {};
      KEYWORD_CATEGORIES.forEach(cat => {
        const keywords = selectedKeywords[cat.title] || [];
        if (keywords.length > 0) {
          keywordsByCategory[cat.title] = keywords;
        }
      });

      // 调用 Groq AI 生成提示词（带语言参数）
      const context = {
        jobTitle: recruiterFormData.jobTitle || keywordsByCategory['职位名称']?.[0],
        location: recruiterFormData.location,
        workType: recruiterFormData.jobType,
        skills: recruiterFormData.skills || keywordsByCategory['技能要求'],
        description: recruiterFormData.description,
        keywords: keywordsByCategory,
        language: selectedLanguage, // 添加语言参数
      };

      const generatedPrompt = await generateRecruiterPrompt(context);
      setPromptText(generatedPrompt);
    } catch (error) {
      console.error('Error generating prompt:', error);
      Alert.alert('Error', 'Failed to generate prompt. Please try again.');
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const handleGeneratePrompt = async () => {
    setIsGeneratingPrompt(true);
    setShowPrompt(true); // 显示提示词区域
    setShowPromptMinimized(false); // 确保提示词可见

    try {
      // 从 store 中获取职位信息
      const context = {
        jobTitle: recruiterFormData.jobTitle,
        location: recruiterFormData.location,
        workType: recruiterFormData.jobType,
        skills: recruiterFormData.skills,
        description: recruiterFormData.description,
        language: selectedLanguage, // 使用当前选择的语言
      };

      // 调用 Groq AI 生成口播稿
      const generatedPrompt = await generateRecruiterPrompt(context);
      setPromptText(generatedPrompt);
    } catch (error) {
      console.error('Error generating prompt:', error);
      Alert.alert('Error', 'Failed to generate prompt. Please try again.');
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const handleVideoPress = async () => {
    // 点击视频区域：播放/暂停切换
    console.log('📹 Video pressed. videoRef:', !!videoRef.current, 'isPlaying:', isPlaying, 'isVideoLoaded:', isVideoLoaded);

    if (!videoRef.current) {
      console.warn('⚠️ Video ref is null');
      return;
    }

    if (!isVideoLoaded) {
      console.warn('⚠️ Video not loaded yet');
      return;
    }

    try {
      // 获取当前播放状态
      const status = await videoRef.current.getStatusAsync();
      console.log('📊 Current video status:', {
        isLoaded: status.isLoaded,
        isPlaying: status.isLoaded ? status.isPlaying : false,
        positionMillis: status.isLoaded ? status.positionMillis : 0,
        durationMillis: status.isLoaded ? status.durationMillis : 0,
      });

      if (!status.isLoaded) {
        console.warn('⚠️ Video status shows not loaded');
        return;
      }

      if (status.isPlaying) {
        // 正在播放 -> 暂停
        console.log('⏸️ Pausing video...');
        await videoRef.current.pauseAsync();
      } else {
        // 暂停或播放完成 -> 播放
        console.log('▶️ Playing video...');
        await videoRef.current.playAsync();
      }
    } catch (error) {
      console.error('❌ Error toggling video playback:', error);
    }
  };

  const handleSaveVideo = () => {
    if (recordedVideoUri) {
      console.log('📹 [FULLSCREEN] Saving new recorded video, clearing previous upload state');
      // 保存新视频到 store，同时清除之前的上传状态（因为是新视频）
      updateRecruiterFormData({
        videoUri: recordedVideoUri,
        // 清除之前的上传状态，新视频需要重新上传
        videoId: undefined,
        batchFolder: undefined,
        streamUid: undefined,
      });
      setHasUnsavedChanges(true);

      // 返回上一页
      router.back();
    }
  };

  const handleCameraReady = useCallback(() => {
    console.log('✅ Camera is ready! (onCameraReady callback triggered)');

    // 清除备用超时
    if (cameraReadyTimeoutRef.current) {
      console.log('🧹 Clearing camera ready timeout');
      clearTimeout(cameraReadyTimeoutRef.current);
      cameraReadyTimeoutRef.current = null;
    }

    setIsCameraReady(true);
    console.log('📊 Camera state updated: isCameraReady = true');
  }, []);

  if (!permission) {
    return (
      <View style={styles.container}>
        <Text>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>Camera permission is required</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* 1. 底层：全屏相机预览或视频预览 */}
      {recordedVideoUri ? (
        // 显示录制的视频 - 包裹在 TouchableOpacity 中以支持点击播放/暂停
        <>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            onPress={handleVideoPress}
            activeOpacity={1}
          >
            <Video
              ref={videoRef}
              source={{ uri: recordedVideoUri }}
              style={StyleSheet.absoluteFill}
              resizeMode={ResizeMode.COVER}
              isLooping={false}
              shouldPlay={false}
              onLoad={() => {
                console.log('✅ Video loaded successfully');
                setIsVideoLoaded(true);
              }}
              onPlaybackStatusUpdate={(status: any) => {
                if (status.isLoaded) {
                  // 首次加载时设置状态
                  if (!isVideoLoaded) {
                    console.log('✅ Video is loaded (from status update)');
                    setIsVideoLoaded(true);
                  }

                  // 同步播放状态（仅用于 UI 显示）
                  if (status.isPlaying !== isPlaying) {
                    console.log('🔄 Syncing play state:', status.isPlaying);
                    setIsPlaying(status.isPlaying);
                  }

                  // 播放完成后，重置到开头以便重播
                  if (status.didJustFinish) {
                    console.log('✅ Video playback finished, resetting to start');
                    setIsPlaying(false);
                    // 重置视频位置到开头
                    videoRef.current?.setPositionAsync(0);
                  }
                }
              }}
              onError={(error) => {
                console.error('❌ Video load error:', error);
              }}
            />
          </TouchableOpacity>

          {/* 视频加载指示器 */}
          {!isVideoLoaded && (
            <View style={styles.videoLoadingContainer}>
              <ActivityIndicator size="large" color="white" />
              <Text style={styles.videoLoadingText}>Loading video...</Text>
            </View>
          )}
        </>
      ) : (
        // 显示相机预览 - 始终使用 video 模式
        // 使用 key 强制组件在重新录制时完全重新挂载
        <CameraView
          key={`camera-${facing}`}
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
          mode="video"
          onCameraReady={handleCameraReady}
        />
      )}

      {/* 2. 上层：UI 悬浮层 */}
      {/* pointerEvents="box-none" 允许点击事件穿透到下层的视频 */}
      <View style={styles.overlay} pointerEvents="box-none">
        {/* 顶部控制栏 */}
        <View style={styles.topControls}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={32} color="white" />
          </TouchableOpacity>

          <View style={styles.recordingIndicator}>
            {isRecording && <View style={styles.redDot} />}
            <Text style={styles.timerText}>{formatTime(recordingTime)}</Text>
            {isRecording && <Text style={styles.recText}>REC</Text>}
          </View>

          <TouchableOpacity
            style={[styles.aiButton, showAIPanel && styles.aiButtonActive]}
            onPress={handleToggleAIPanel}
          >
            <Ionicons name="sparkles" size={24} color={showAIPanel ? '#FFD700' : 'white'} />
          </TouchableOpacity>
        </View>

        {/* 中间区域：AI 关键词面板、提示词浮窗或播放按钮 */}
        <View style={styles.middleArea}>
          {/* AI 关键词选择面板 */}
          {showAIPanel && !recordedVideoUri && (
            <View style={styles.aiPanel}>
              <View style={styles.aiPanelHeader}>
                <Text style={styles.aiPanelTitle}>Select Keywords for AI Prompt</Text>
                <TouchableOpacity onPress={handleToggleAIPanel}>
                  <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.aiPanelScroll}
                showsVerticalScrollIndicator={false}
              >
                {/* 语言选择器 - 移到滚动区域内 */}
                <View style={styles.languageSelector}>
                  <Text style={styles.languageSelectorLabel}>Language:</Text>
                  <View style={styles.languageButtons}>
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <TouchableOpacity
                        key={lang.code}
                        style={[
                          styles.languageButton,
                          selectedLanguage === lang.code && styles.languageButtonSelected,
                        ]}
                        onPress={() => setSelectedLanguage(lang.code)}
                      >
                        <Text style={styles.languageFlag}>{lang.flag}</Text>
                        <Text style={[
                          styles.languageButtonText,
                          selectedLanguage === lang.code && styles.languageButtonTextSelected,
                        ]}>
                          {lang.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                {KEYWORD_CATEGORIES.map((category) => {
                  const allKeywords = [
                    ...category.keywords,
                    ...(customKeywords[category.title] || []),
                  ];

                  return (
                    <View key={category.title} style={styles.categorySection}>
                      <Text style={styles.categoryTitle}>{category.title}</Text>

                      <View style={styles.keywordsContainer}>
                        {allKeywords.map((keyword) => {
                          const isSelected = selectedKeywords[category.title]?.includes(keyword);
                          return (
                            <TouchableOpacity
                              key={keyword}
                              style={[
                                styles.keywordChip,
                                isSelected && styles.keywordChipSelected,
                              ]}
                              onPress={() => handleKeywordToggle(category.title, keyword)}
                            >
                              <Text style={[
                                styles.keywordText,
                                isSelected && styles.keywordTextSelected,
                              ]}>
                                {keyword}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}

                        {/* 添加自定义关键词按钮 */}
                        <TouchableOpacity
                          style={styles.addKeywordButton}
                          onPress={() => {
                            Alert.prompt(
                              'Add Custom Keyword',
                              `Add a custom keyword for ${category.title}`,
                              (text) => {
                                if (text?.trim()) {
                                  setNewKeywordInput(prev => ({
                                    ...prev,
                                    [category.title]: text.trim(),
                                  }));
                                  handleAddCustomKeyword(category.title);
                                }
                              }
                            );
                          }}
                        >
                          <Ionicons name="add-circle-outline" size={20} color="white" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              {/* 生成提示词按钮 */}
              <TouchableOpacity
                style={styles.generateButton}
                onPress={handleGeneratePromptFromKeywords}
                disabled={isGeneratingPrompt}
              >
                {isGeneratingPrompt ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={20} color="white" />
                    <Text style={styles.generateButtonText}>Generate Prompt</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* 提示词浮窗 - 可拖拽调整大小 */}
          {showPrompt && !recordedVideoUri && !showAIPanel && (
            <Animated.View
              style={[
                styles.promptOverlay,
                { height: promptHeightAnim }
              ]}
            >
              {/* 拖拽手柄 */}
              <View
                {...panResponder.panHandlers}
                style={styles.promptDragHandle}
              >
                <View style={styles.promptDragBar} />
              </View>

              {/* 控制按钮区域 */}
              <View style={styles.promptControls}>
                {/* 左侧：字体大小调整 */}
                <View style={styles.fontSizeControls}>
                  <TouchableOpacity
                    style={styles.fontSizeButton}
                    onPress={handleDecreaseFontSize}
                  >
                    <Ionicons name="remove" size={18} color="white" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.fontSizeButton}
                    onPress={handleIncreaseFontSize}
                  >
                    <Ionicons name="add" size={18} color="white" />
                  </TouchableOpacity>
                </View>

                {/* 右侧：关闭按钮 */}
                <TouchableOpacity
                  style={styles.promptCloseButton}
                  onPress={handleMinimizePrompt}
                >
                  <Ionicons name="close" size={20} color="white" />
                </TouchableOpacity>
              </View>

              {/* 提示词内容 */}
              {isGeneratingPrompt ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="white" />
                  <Text style={styles.loadingText}>Generating prompt...</Text>
                </View>
              ) : (
                <ScrollView
                  style={styles.promptScrollView}
                  contentContainerStyle={styles.promptContent}
                  showsVerticalScrollIndicator={false}
                >
                  <Text style={[styles.promptText, { fontSize: promptFontSize }]}>
                    {promptText}
                  </Text>
                </ScrollView>
              )}
            </Animated.View>
          )}

          {/* 恢复提示词按钮（最小化时显示） */}
          {showPromptMinimized && !recordedVideoUri && !showAIPanel && (
            <TouchableOpacity
              style={styles.restorePromptButton}
              onPress={handleRestorePrompt}
            >
              <Ionicons name="chatbox-ellipses-outline" size={24} color="white" />
            </TouchableOpacity>
          )}

          {/* 视频预览时的播放/暂停按钮 */}
          {recordedVideoUri && (
            <View style={styles.playButtonContainer} pointerEvents="none">
              {!isPlaying && (
                <Ionicons name="play-circle" size={80} color="white" />
              )}
            </View>
          )}
        </View>

        {/* 底部控制栏 */}
        <View style={styles.bottomControls}>
          {/* 左侧：切换镜头按钮（录制时）或取消按钮（预览时） */}
          <View style={styles.sideButtonContainer}>
            {recordedVideoUri ? (
              <TouchableOpacity
                style={styles.smallButton}
                onPress={() => {
                  // 返回第一步原页面，让用户重新选择录制或上传
                  router.back();
                }}
              >
                <Ionicons name="close" size={28} color="white" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[
                  styles.smallButton,
                  (!isCameraReady || isRecording) && styles.smallButtonDisabled,
                ]}
                onPress={handleSwitchCamera}
                disabled={!isCameraReady || isRecording}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="camera-reverse-outline"
                  size={28}
                  color={(!isCameraReady || isRecording) ? 'rgba(255, 255, 255, 0.3)' : 'white'}
                />
              </TouchableOpacity>
            )}
          </View>

          {/* 中间：录制/重录按钮 */}
          <View style={styles.recordButtonContainer}>
            <Animated.View style={{ transform: [{ scale: recordButtonScale }] }}>
              <TouchableOpacity
                style={[
                  styles.recordButton,
                  isRecording && styles.recordButtonActive,
                  recordedVideoUri && styles.recordButtonRetake,
                  !isCameraReady && !recordedVideoUri && styles.recordButtonDisabled,
                ]}
                onPress={handleRecordPress}
                activeOpacity={0.8}
                disabled={!isCameraReady && !recordedVideoUri}
              >
                {recordedVideoUri ? (
                  <Ionicons name="refresh" size={40} color="white" />
                ) : (
                  <View style={[
                    styles.recordButtonInner,
                    isRecording && styles.recordButtonInnerActive,
                  ]} />
                )}
              </TouchableOpacity>
            </Animated.View>
          </View>

          {/* 右侧：AI提示词按钮（录制时）或保存按钮（预览时） */}
          <View style={styles.sideButtonContainer}>
            {recordedVideoUri ? (
              <TouchableOpacity
                style={styles.smallButton}
                onPress={handleSaveVideo}
              >
                <Ionicons name="checkmark" size={28} color="white" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[
                  styles.smallButton,
                  !isCameraReady && styles.smallButtonDisabled,
                ]}
                onPress={handleGeneratePrompt}
                disabled={!isCameraReady}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="bulb-outline"
                  size={28}
                  color={!isCameraReady ? 'rgba(255, 255, 255, 0.3)' : 'white'}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* 相机未就绪提示 - 阻止所有用户交互 */}
      {!isCameraReady && !recordedVideoUri && (
        <View
          style={styles.loadingOverlay}
          pointerEvents="auto"
        >
          <ActivityIndicator size="large" color="white" />
          <Text style={styles.loadingText}>Initializing camera...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },

  // UI 悬浮层 - 覆盖在相机之上
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    justifyContent: 'space-between',
  },

  // 顶部控制栏
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  redDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF0000',
  },
  timerText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  recText: {
    color: '#FF0000',
    fontSize: 16,
    fontWeight: '700',
  },
  aiButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiButtonActive: {
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    borderRadius: 22,
  },

  // 中间区域
  middleArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // AI 关键词面板
  aiPanel: {
    position: 'absolute',
    top: 20,
    left: 16,
    right: 16,
    bottom: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    borderRadius: 16,
    padding: 16,
    maxHeight: height * 0.7,
  },
  aiPanelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
  },
  aiPanelTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  languageSelector: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
  },
  languageSelectorLabel: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  languageButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    gap: 4,
  },
  languageButtonSelected: {
    backgroundColor: '#0047AB',
    borderColor: '#0066FF',
  },
  languageFlag: {
    fontSize: 16,
  },
  languageButtonText: {
    color: 'white',
    fontSize: 12,
  },
  languageButtonTextSelected: {
    fontWeight: '600',
  },
  aiPanelScroll: {
    flex: 1,
  },
  categorySection: {
    marginBottom: 20,
  },
  categoryTitle: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  keywordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  keywordChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  keywordChipSelected: {
    backgroundColor: '#0047AB',
    borderColor: '#0066FF',
  },
  keywordText: {
    color: 'white',
    fontSize: 13,
  },
  keywordTextSelected: {
    color: 'white',
    fontWeight: '600',
  },
  addKeywordButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFD700',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 24,
    marginTop: 12,
    gap: 8,
  },
  generateButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },

  // 提示词浮窗
  promptOverlay: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  promptDragHandle: {
    width: '100%',
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  promptDragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  promptControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  fontSizeControls: {
    flexDirection: 'row',
    gap: 8,
  },
  fontSizeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  promptCloseButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  promptScrollView: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  promptContent: {
    flexGrow: 1,
  },
  promptText: {
    color: 'white',
    lineHeight: 24,
    textAlign: 'center',
  },
  restorePromptButton: {
    position: 'absolute',
    right: 20,
    bottom: 120,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: 'white',
    fontSize: 14,
  },

  // 底部控制栏
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingBottom: 40,
  },
  sideButtonContainer: {
    width: 80, // 固定宽度，确保左右对称
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  smallButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    opacity: 0.5,
  },
  recordButton: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 5,
    borderColor: 'rgba(255, 255, 255, 0.4)', // 浅色边框
  },
  recordButtonActive: {
    borderColor: 'rgba(255, 0, 0, 0.6)', // 录制时红色边框
  },
  recordButtonRetake: {
    borderColor: 'rgba(255, 152, 0, 0.6)', // 重新录制时橙色边框
  },
  recordButtonDisabled: {
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  recordButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'white', // 中间白色圆片
  },
  recordButtonInnerActive: {
    width: 32,
    height: 32,
    borderRadius: 4,
    backgroundColor: '#FF0000', // 录制时红色方块
  },

  // 播放按钮容器
  playButtonContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // 相机加载覆盖层
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
    gap: 12,
  },

  // 权限相关
  permissionText: {
    color: 'white',
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  permissionButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },

  // 视频加载状态
  videoLoadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    zIndex: 10,
  },
  videoLoadingText: {
    color: 'white',
    fontSize: 16,
    marginTop: 12,
  },
});


