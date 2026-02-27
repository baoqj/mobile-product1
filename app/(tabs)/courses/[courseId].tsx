import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { getCourseById, CourseWithChapters, Chapter, Lesson } from '@/src/services/course-api';

const VIDEO_HEIGHT = 220;

export default function CourseDetailScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const router = useRouter();
  
  const [course, setCourse] = useState<CourseWithChapters | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(new Set());

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardBackground = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textSecondary');
  const primaryColor = '#0047AB';

  const loadCourse = useCallback(async () => {
    if (!courseId) return;
    try {
      const data = await getCourseById(courseId);
      setCourse(data);
      // Expand first chapter by default
      if (data?.chapters?.[0]) {
        setExpandedChapters(new Set([data.chapters[0].id]));
      }
    } catch (error) {
      console.error('Failed to load course:', error);
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const toggleChapter = (chapterId: string) => {
    setExpandedChapters((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(chapterId)) {
        newSet.delete(chapterId);
      } else {
        newSet.add(chapterId);
      }
      return newSet;
    });
  };

  const handleLessonPress = (lesson: Lesson) => {
    router.push({
      pathname: '/courses/lesson' as any,
      params: { courseId, lessonId: lesson.id, title: lesson.title },
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatPrice = (price: number, currency: string, isFree: boolean) => {
    if (isFree) return 'Free';
    return `${currency === 'USD' ? '$' : currency}${(price / 100).toFixed(2)}`;
  };

  const isLessonFree = (lesson: Lesson, chapter: Chapter): boolean => {
    if (lesson.isFree === true) return true;
    if (lesson.isFree === false) return false;
    if (chapter.isFree === true) return true;
    if (chapter.isFree === false) return false;
    return course?.isFree || false;
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContainer, { backgroundColor }]}>
        <ActivityIndicator size="large" color={primaryColor} />
        <Text style={[styles.loadingText, { color: mutedColor }]}>Loading course...</Text>
      </View>
    );
  }

  if (!course) {
    return (
      <View style={[styles.container, styles.centerContainer, { backgroundColor }]}>
        <MaterialCommunityIcons name="school-outline" size={64} color={mutedColor} />
        <Text style={[styles.errorText, { color: textColor }]}>Course not found</Text>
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
          <Ionicons name="arrow-back" size={24} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]} numberOfLines={1}>
          {course.title}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Video Section */}
        <TouchableOpacity style={styles.videoContainer} onPress={() => setIsVideoPlaying(!isVideoPlaying)} activeOpacity={0.9}>
          {isVideoPlaying && course.introVideoUrl ? (
            <Video
              source={{ uri: course.introVideoUrl }}
              style={styles.video}
              resizeMode={ResizeMode.COVER}
              shouldPlay={true}
              isLooping
              useNativeControls
            />
          ) : (
            <View style={styles.thumbnailContainer}>
              {course.thumbnailUrl ? (
                <Image source={{ uri: course.thumbnailUrl }} style={styles.thumbnail} />
              ) : (
                <View style={[styles.placeholderThumbnail, { backgroundColor: mutedColor }]}>
                  <MaterialCommunityIcons name="play-circle-outline" size={64} color="#FFF" />
                </View>
              )}
              <View style={styles.playOverlay}>
                <Ionicons name="play-circle" size={64} color="rgba(255,255,255,0.9)" />
              </View>
            </View>
          )}
        </TouchableOpacity>

        {/* Course Info */}
        <View style={[styles.infoCard, { backgroundColor: cardBackground }]}>
          <Text style={[styles.courseTitle, { color: textColor }]}>{course.title}</Text>
          <Text style={[styles.courseDescription, { color: mutedColor }]}>{course.description}</Text>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="star" size={16} color="#FFD700" />
              <Text style={[styles.statText, { color: textColor }]}>
                {((course.rating || 0) / 100).toFixed(1)}
              </Text>
            </View>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="account-group-outline" size={16} color={mutedColor} />
              <Text style={[styles.statText, { color: mutedColor }]}>
                {course.enrollmentCount || 0} students
              </Text>
            </View>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="clock-outline" size={16} color={mutedColor} />
              <Text style={[styles.statText, { color: mutedColor }]}>
                {course.totalDuration || 0} min
              </Text>
            </View>
          </View>

          {/* Price */}
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: mutedColor }]}>Price:</Text>
            <Text style={[styles.priceValue, { color: course.isFree ? '#34C759' : primaryColor }]}>
              {formatPrice(course.price || 0, course.currency || 'USD', course.isFree)}
            </Text>
          </View>
        </View>

        {/* Chapters */}
        <View style={styles.chaptersSection}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Course Content</Text>
          <Text style={[styles.sectionSubtitle, { color: mutedColor }]}>
            {course.totalChapters} chapters • {course.totalLessons} lessons
          </Text>

          {course.chapters?.map((chapter, chapterIndex) => (
            <View key={chapter.id} style={[styles.chapterCard, { backgroundColor: cardBackground }]}>
              {/* Chapter Header */}
              <TouchableOpacity style={styles.chapterHeader} onPress={() => toggleChapter(chapter.id)}>
                <View style={styles.chapterTitleRow}>
                  <Text style={[styles.chapterNumber, { color: primaryColor }]}>
                    {chapterIndex + 1}
                  </Text>
                  <View style={styles.chapterTitleContainer}>
                    <Text style={[styles.chapterTitle, { color: textColor }]}>{chapter.title}</Text>
                    <Text style={[styles.chapterMeta, { color: mutedColor }]}>
                      {chapter.lessonCount} lessons • {chapter.duration || 0} min
                    </Text>
                  </View>
                </View>
                <Ionicons
                  name={expandedChapters.has(chapter.id) ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={mutedColor}
                />
              </TouchableOpacity>

              {/* Lessons List */}
              {expandedChapters.has(chapter.id) && chapter.lessons && (
                <View style={styles.lessonsContainer}>
                  {chapter.lessons.map((lesson, lessonIndex) => {
                    const isFree = isLessonFree(lesson, chapter);
                    return (
                      <TouchableOpacity
                        key={lesson.id}
                        style={styles.lessonItem}
                        onPress={() => handleLessonPress(lesson)}
                      >
                        <View style={styles.lessonInfo}>
                          <Text style={[styles.lessonNumber, { color: mutedColor }]}>
                            {chapterIndex + 1}.{lessonIndex + 1}
                          </Text>
                          <Text style={[styles.lessonTitle, { color: textColor }]} numberOfLines={1}>
                            {lesson.title}
                          </Text>
                        </View>
                        <View style={styles.lessonMeta}>
                          {isFree && (
                            <View style={styles.freeBadge}>
                              <Text style={styles.freeBadgeText}>FREE</Text>
                            </View>
                          )}
                          <Text style={[styles.lessonDuration, { color: mutedColor }]}>
                            {formatDuration(lesson.duration || 0)}
                          </Text>
                          <Ionicons name="play-circle-outline" size={20} color={primaryColor} />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          ))}
        </View>

        <View style={{ height: 100 }} />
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
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '600', textAlign: 'center' },
  scrollView: { flex: 1 },
  videoContainer: { width: '100%', height: VIDEO_HEIGHT },
  video: { width: '100%', height: '100%' },
  thumbnailContainer: { width: '100%', height: '100%', position: 'relative' },
  thumbnail: { width: '100%', height: '100%', resizeMode: 'cover' },
  placeholderThumbnail: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  playOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)',
  },
  infoCard: { margin: 16, padding: 16, borderRadius: 12 },
  courseTitle: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  courseDescription: { fontSize: 14, lineHeight: 20, marginBottom: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  statItem: { flexDirection: 'row', alignItems: 'center' },
  statText: { marginLeft: 4, fontSize: 13, fontWeight: '500' },
  priceRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  priceLabel: { fontSize: 14 },
  priceValue: { marginLeft: 8, fontSize: 20, fontWeight: '700' },
  chaptersSection: { paddingHorizontal: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  sectionSubtitle: { fontSize: 13, marginBottom: 12 },
  chapterCard: { borderRadius: 12, marginBottom: 12, overflow: 'hidden' },
  chapterHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  chapterTitleRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  chapterNumber: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,71,171,0.1)', textAlign: 'center', lineHeight: 28, fontWeight: '700', marginRight: 12 },
  chapterTitleContainer: { flex: 1 },
  chapterTitle: { fontSize: 15, fontWeight: '600' },
  chapterMeta: { fontSize: 12, marginTop: 2 },
  lessonsContainer: { borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.1)' },
  lessonItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  lessonInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  lessonNumber: { width: 32, fontSize: 12 },
  lessonTitle: { flex: 1, fontSize: 14 },
  lessonMeta: { flexDirection: 'row', alignItems: 'center' },
  freeBadge: { backgroundColor: '#34C759', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginRight: 8 },
  freeBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
  lessonDuration: { marginRight: 8, fontSize: 12 },
});

