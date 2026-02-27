/**
 * Skills Video Fullscreen Player
 * 全屏播放用户的技能展示视频
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeStore } from '@/src/store/theme-store';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function SkillsVideoScreen() {
  const params = useLocalSearchParams<{
    videoId: string;
    videoUrl: string;
    title: string;
    thumbnailUrl?: string;
  }>();
  const { videoId, videoUrl, title, thumbnailUrl } = params;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDark } = useThemeStore();

  // 解码 URL
  const decodedVideoUrl = videoUrl ? decodeURIComponent(videoUrl) : '';
  const decodedThumbnailUrl = thumbnailUrl ? decodeURIComponent(thumbnailUrl) : undefined;

  // 视频引用
  const videoRef = useRef<Video>(null);

  // 播放状态
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 返回按钮
  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  // 切换播放/暂停
  const togglePlayPause = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  // 视频加载完成
  const handleLoad = useCallback(() => {
    setIsLoading(false);
    console.log('✅ [SKILLS-VIDEO] Video loaded:', videoId);
  }, [videoId]);

  // 视频加载错误
  const handleError = useCallback((err: any) => {
    console.error('❌ [SKILLS-VIDEO] Video error:', err);
    setError('视频加载失败');
    setIsLoading(false);
  }, []);

  if (!decodedVideoUrl) {
    return (
      <View style={styles.container}>
        <StatusBar hidden />
        <TouchableOpacity style={[styles.backButton, { top: insets.top + 10 }]} onPress={handleBack}>
          <Ionicons name="arrow-back" size={28} color="white" />
        </TouchableOpacity>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#fff" />
          <Text style={styles.errorText}>视频地址无效</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* 视频播放器 */}
      <TouchableOpacity style={styles.videoContainer} activeOpacity={1} onPress={togglePlayPause}>
        <Video
          ref={videoRef}
          source={{ uri: decodedVideoUrl }}
          style={styles.video}
          resizeMode={ResizeMode.CONTAIN}
          isLooping
          shouldPlay={isPlaying}
          onLoad={handleLoad}
          onError={handleError}
          posterSource={decodedThumbnailUrl ? { uri: decodedThumbnailUrl } : undefined}
          usePoster={!!decodedThumbnailUrl}
        />

        {/* 加载指示器 */}
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}

        {/* 暂停图标 */}
        {!isPlaying && !isLoading && (
          <View style={styles.pauseOverlay}>
            <Ionicons name="play-circle" size={80} color="rgba(255,255,255,0.8)" />
          </View>
        )}

        {/* 错误提示 */}
        {error && (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={64} color="#fff" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* 返回按钮 */}
      <TouchableOpacity style={[styles.backButton, { top: insets.top + 10 }]} onPress={handleBack}>
        <Ionicons name="arrow-back" size={28} color="white" />
      </TouchableOpacity>

      {/* 标题 */}
      {title && (
        <View style={[styles.titleContainer, { bottom: insets.bottom + 20 }]}>
          <Text style={styles.title} numberOfLines={2}>{title}</Text>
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
  videoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  backButton: {
    position: 'absolute',
    left: 16,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 10,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  pauseOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  errorText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 12,
  },
});

