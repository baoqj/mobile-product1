import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { getLessonById, Lesson } from '@/src/services/course-api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const VIDEO_HEIGHT = (SCREEN_WIDTH * 9) / 16; // 16:9 aspect ratio

export default function LessonScreen() {
  const { courseId, lessonId, title } = useLocalSearchParams<{
    courseId: string;
    lessonId: string;
    title?: string;
  }>();
  const router = useRouter();
  const videoRef = useRef<Video>(null);

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardBackground = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textSecondary');
  const primaryColor = '#0047AB';

  const loadLesson = useCallback(async () => {
    if (!courseId || !lessonId) return;
    try {
      const data = await getLessonById(courseId, lessonId);
      setLesson(data);
    } catch (error) {
      console.error('Failed to load lesson:', error);
    } finally {
      setIsLoading(false);
    }
  }, [courseId, lessonId]);

  useEffect(() => {
    loadLesson();
  }, [loadLesson]);

  const handlePlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      setProgress(status.positionMillis || 0);
      setDuration(status.durationMillis || 0);
      setIsPlaying(status.isPlaying);
    }
  };

  const togglePlayPause = async () => {
    if (videoRef.current) {
      if (isPlaying) {
        await videoRef.current.pauseAsync();
      } else {
        await videoRef.current.playAsync();
      }
    }
  };

  const formatTime = (millis: number) => {
    const totalSeconds = Math.floor(millis / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContainer, { backgroundColor }]}>
        <ActivityIndicator size="large" color={primaryColor} />
        <Text style={[styles.loadingText, { color: mutedColor }]}>Loading lesson...</Text>
      </View>
    );
  }

  if (!lesson) {
    return (
      <View style={[styles.container, styles.centerContainer, { backgroundColor }]}>
        <MaterialCommunityIcons name="video-off-outline" size={64} color={mutedColor} />
        <Text style={[styles.errorText, { color: textColor }]}>Lesson not found</Text>
        <TouchableOpacity style={[styles.backButton, { backgroundColor: primaryColor }]} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: cardBackground }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBackBtn}>
          <Ionicons name="close" size={28} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]} numberOfLines={1}>
          {lesson.title || title}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Video Player */}
      <View style={styles.videoContainer}>
        {lesson.videoUrl ? (
          <Video
            ref={videoRef}
            source={{ uri: lesson.videoUrl }}
            style={styles.video}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={true}
            useNativeControls
            onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
          />
        ) : (
          <View style={[styles.noVideoContainer, { backgroundColor: '#000' }]}>
            <MaterialCommunityIcons name="video-off-outline" size={48} color="#FFF" />
            <Text style={styles.noVideoText}>Video not available</Text>
          </View>
        )}
      </View>

      {/* Lesson Content */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={[styles.lessonInfo, { backgroundColor: cardBackground }]}>
          <Text style={[styles.lessonTitle, { color: textColor }]}>{lesson.title}</Text>
          
          {lesson.description && (
            <Text style={[styles.lessonDescription, { color: mutedColor }]}>
              {lesson.description}
            </Text>
          )}

          {/* Progress Info */}
          <View style={styles.progressRow}>
            <Text style={[styles.progressText, { color: mutedColor }]}>
              {formatTime(progress)} / {formatTime(duration)}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14 },
  errorText: { marginTop: 16, fontSize: 16 },
  backButton: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  backButtonText: { color: '#FFF', fontWeight: '600' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 60, paddingBottom: 12, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  headerBackBtn: { padding: 8 },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  videoContainer: { width: SCREEN_WIDTH, height: VIDEO_HEIGHT, backgroundColor: '#000' },
  video: { width: '100%', height: '100%' },
  noVideoContainer: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  noVideoText: { color: '#FFF', marginTop: 8, fontSize: 14 },
  scrollView: { flex: 1 },
  lessonInfo: { margin: 16, padding: 16, borderRadius: 12 },
  lessonTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  lessonDescription: { fontSize: 14, lineHeight: 20, marginBottom: 16 },
  progressRow: { borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.1)', paddingTop: 12 },
  progressText: { fontSize: 13 },
});

