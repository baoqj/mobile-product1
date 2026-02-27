import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  RefreshControl,
  TextInput,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { AppHeader } from '@/components/AppHeader';
import { useTranslation } from '@/src/i18n';
import { useAuthStore } from '@/src/store/auth-store';
import { LoginPromptModal } from '@/components/LoginPromptModal';
import { getCourses, Course } from '@/src/services/course-api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
// 竖向9:16视频尺寸
const VIDEO_WIDTH = 120;
const VIDEO_HEIGHT = (VIDEO_WIDTH * 16) / 9;

type PriceFilter = 'all' | 'free' | 'paid';
type CategoryFilter = 'all' | 'interview' | 'skills' | 'career';
type ViewMode = 'all' | 'favorites' | 'purchased';

export default function CoursesScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useAuthStore();

  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const videoRefs = useRef<{ [key: string]: Video | null }>({});

  // Filters
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterExpanded, setIsFilterExpanded] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardBackground = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textSecondary');
  const primaryColor = '#0047AB';

  const loadCourses = useCallback(async () => {
    try {
      const data = await getCourses();
      setCourses(data);
    } catch (error) {
      console.error('Failed to load courses:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadCourses();
  }, [loadCourses]);

  const handleVideoPress = (courseId: string) => {
    if (playingVideoId === courseId) {
      setPlayingVideoId(null);
    } else {
      setPlayingVideoId(courseId);
    }
  };

  const handleCoursePress = (courseId: string) => {
    // 未登录用户点击课程时显示登录提示
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    router.push(`/courses/${courseId}` as any);
  };

  const formatPrice = (price: number, currency: string, isFree: boolean) => {
    if (isFree) return 'Free';
    return `${currency === 'USD' ? '$' : currency}${(price / 100).toFixed(2)}`;
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  // Filter courses based on selected filters and search query
  const filteredCourses = courses.filter((course) => {
    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesTitle = course.title?.toLowerCase().includes(query);
      const matchesDesc = course.description?.toLowerCase().includes(query);
      if (!matchesTitle && !matchesDesc) return false;
    }
    // Price filter
    if (priceFilter === 'free' && !course.isFree) return false;
    if (priceFilter === 'paid' && course.isFree) return false;
    // Category filter
    if (categoryFilter !== 'all') {
      const categoryMap: Record<CategoryFilter, string> = {
        all: '',
        interview: 'interview',
        skills: 'skills',
        career: 'career',
      };
      if (course.category !== categoryMap[categoryFilter]) return false;
    }
    return true;
  });

  // Render filter chip
  const renderFilterChip = (
    label: string,
    isActive: boolean,
    onPress: () => void,
    icon?: string
  ) => (
    <TouchableOpacity
      style={[
        styles.filterChip,
        { backgroundColor: isActive ? primaryColor : cardBackground },
      ]}
      onPress={onPress}
    >
      {icon && (
        <MaterialCommunityIcons
          name={icon as any}
          size={14}
          color={isActive ? '#FFF' : mutedColor}
          style={{ marginRight: 4 }}
        />
      )}
      <Text style={[styles.filterChipText, { color: isActive ? '#FFF' : textColor }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderCourseItem = ({ item }: { item: Course }) => {
    const isPlaying = playingVideoId === item.id;

    return (
      <TouchableOpacity
        style={[styles.courseCard, { backgroundColor: cardBackground }]}
        onPress={() => handleCoursePress(item.id)}
        activeOpacity={0.9}
      >
        {/* 左侧竖向视频 9:16 */}
        <TouchableOpacity
          style={styles.videoContainer}
          onPress={() => handleVideoPress(item.id)}
          activeOpacity={0.9}
        >
          {isPlaying && item.introVideoUrl ? (
            <Video
              ref={(ref) => { videoRefs.current[item.id] = ref; }}
              source={{ uri: item.introVideoUrl }}
              style={styles.video}
              resizeMode={ResizeMode.COVER}
              shouldPlay={true}
              isLooping
              isMuted={false}
            />
          ) : (
            <View style={styles.thumbnailContainer}>
              {item.thumbnailUrl ? (
                <Image source={{ uri: item.thumbnailUrl }} style={styles.thumbnail} />
              ) : (
                <View style={[styles.thumbnailPlaceholder, { backgroundColor: mutedColor }]}>
                  <MaterialCommunityIcons name="play-circle-outline" size={32} color="#FFF" />
                </View>
              )}
              <View style={styles.playOverlay}>
                <Ionicons name="play-circle" size={36} color="rgba(255,255,255,0.9)" />
              </View>
            </View>
          )}
          {/* Duration badge */}
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>{formatDuration(item.totalDuration || 0)}</Text>
          </View>
        </TouchableOpacity>

        {/* 右侧文字信息 */}
        <View style={styles.infoContainer}>
          <Text style={[styles.courseTitle, { color: textColor }]} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={[styles.courseDescription, { color: mutedColor }]} numberOfLines={2}>
            {item.description}
          </Text>

          <View style={styles.metaRow}>
            <MaterialCommunityIcons name="book-outline" size={12} color={mutedColor} />
            <Text style={[styles.metaText, { color: mutedColor }]}>
              {item.totalChapters} {t('courses.chapters')} • {item.totalLessons} {t('courses.lessons')}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <Ionicons name="star" size={12} color="#FFD700" />
            <Text style={[styles.ratingText, { color: textColor }]}>
              {((item.rating || 0) / 100).toFixed(1)}
            </Text>
            <Text style={[styles.enrollmentText, { color: mutedColor }]}>
              ({item.enrollmentCount || 0})
            </Text>
          </View>

          <Text style={[styles.priceText, { color: item.isFree ? '#34C759' : primaryColor }]}>
            {formatPrice(item.price || 0, item.currency || 'USD', item.isFree)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const handlePublishCourse = () => {
    router.push('/courses/create' as any);
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <AppHeader />
        <View style={[styles.centerContainer, { flex: 1 }]}>
          <ActivityIndicator size="large" color={primaryColor} />
          <Text style={[styles.loadingText, { color: mutedColor }]}>{t('common.loading')}...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* 全局 AppHeader */}
      <AppHeader>
        {/* 功能栏 */}
        <View style={styles.filterSection}>
          {/* 搜索栏和收缩按钮 */}
          <View style={styles.searchRow}>
            <View style={[styles.searchContainer, { backgroundColor: cardBackground, borderColor: mutedColor }]}>
              <Ionicons name="search" size={16} color={mutedColor} />
              <TextInput
                style={[styles.searchInput, { color: textColor }]}
                placeholder={t('courses.searchPlaceholder')}
                placeholderTextColor={mutedColor}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color={mutedColor} />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              style={[styles.toggleBtn, { backgroundColor: cardBackground }]}
              onPress={() => setIsFilterExpanded(!isFilterExpanded)}
            >
              <Ionicons
                name={isFilterExpanded ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={mutedColor}
              />
            </TouchableOpacity>
          </View>

          {/* 可收缩的筛选区域 */}
          {isFilterExpanded && (
            <>
              {/* 第一行：价格筛选 + 发布按钮 */}
              <View style={styles.filterRow}>
                <View style={styles.filterGroup}>
                  {renderFilterChip(t('courses.filter.all'), priceFilter === 'all', () => setPriceFilter('all'))}
                  {renderFilterChip(t('courses.filter.free'), priceFilter === 'free', () => setPriceFilter('free'))}
                  {renderFilterChip(t('courses.filter.paid'), priceFilter === 'paid', () => setPriceFilter('paid'))}
                </View>
                {user && (
                  <TouchableOpacity style={[styles.publishBtn, { backgroundColor: primaryColor }]} onPress={handlePublishCourse}>
                    <Ionicons name="add" size={16} color="#FFF" />
                    <Text style={styles.publishBtnText}>{t('courses.publish')}</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* 第二行：分类筛选 */}
              <View style={styles.filterGroup}>
                {renderFilterChip(t('courses.category.all'), categoryFilter === 'all', () => setCategoryFilter('all'))}
                {renderFilterChip(t('courses.category.interview'), categoryFilter === 'interview', () => setCategoryFilter('interview'), 'account-tie')}
                {renderFilterChip(t('courses.category.skills'), categoryFilter === 'skills', () => setCategoryFilter('skills'), 'code-tags')}
                {renderFilterChip(t('courses.category.career'), categoryFilter === 'career', () => setCategoryFilter('career'), 'chart-line')}
              </View>

              {/* 第三行：视图模式 */}
              <View style={styles.filterGroup}>
                {renderFilterChip(t('courses.view.all'), viewMode === 'all', () => setViewMode('all'), 'view-grid')}
                {renderFilterChip(t('courses.view.favorites'), viewMode === 'favorites', () => setViewMode('favorites'), 'heart')}
                {renderFilterChip(t('courses.view.purchased'), viewMode === 'purchased', () => setViewMode('purchased'), 'shopping')}
              </View>
            </>
          )}
        </View>
      </AppHeader>

      {/* 课程列表 */}
      <FlatList
        data={filteredCourses}
        keyExtractor={(item) => item.id}
        renderItem={renderCourseItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="school-outline" size={64} color={mutedColor} />
            <Text style={[styles.emptyText, { color: mutedColor }]}>
              {t('courses.empty')}
            </Text>
          </View>
        }
      />

      {/* 登录提示弹窗 */}
      <LoginPromptModal
        visible={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        message={t('courses.loginToWatch')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14 },
  // 功能栏样式
  filterSection: { paddingHorizontal: 8, paddingTop: 8 },
  // 搜索栏
  searchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  searchContainer: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, gap: 6,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
  toggleBtn: {
    width: 36, height: 36, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center',
  },
  filterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  filterGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16,
    borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)',
  },
  filterChipText: { fontSize: 12, fontWeight: '500' },
  publishBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, gap: 4,
  },
  publishBtnText: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  // 列表样式
  listContent: { padding: 12, paddingBottom: 100 },
  // 课程卡片 - 横向布局（左视频右文字）
  courseCard: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  // 左侧竖向视频 9:16 - 四个圆角
  videoContainer: {
    width: VIDEO_WIDTH, height: VIDEO_HEIGHT, position: 'relative',
    borderRadius: 10, overflow: 'hidden', margin: 6,
  },
  video: { width: '100%', height: '100%', borderRadius: 10 },
  thumbnailContainer: { width: '100%', height: '100%', position: 'relative', borderRadius: 10 },
  thumbnail: { width: '100%', height: '100%', resizeMode: 'cover', borderRadius: 10 },
  thumbnailPlaceholder: {
    width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center', borderRadius: 10,
  },
  playOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)',
  },
  durationBadge: {
    position: 'absolute', bottom: 4, right: 4,
    backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 3,
  },
  durationText: { color: '#FFF', fontSize: 10, fontWeight: '600' },
  // 右侧信息区域
  infoContainer: { flex: 1, padding: 10, justifyContent: 'space-between' },
  courseTitle: { fontSize: 14, fontWeight: '600', marginBottom: 4, lineHeight: 18 },
  courseDescription: { fontSize: 12, lineHeight: 16, marginBottom: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  metaText: { fontSize: 11, marginLeft: 4 },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  ratingText: { fontSize: 12, fontWeight: '600', marginLeft: 3 },
  enrollmentText: { fontSize: 11, marginLeft: 4 },
  priceText: { fontSize: 14, fontWeight: '700' },
  emptyContainer: { alignItems: 'center', paddingTop: 100 },
  emptyText: { marginTop: 16, fontSize: 16 },
});

