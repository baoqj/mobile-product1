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
import { LoginPrompt } from '@/components/LoginPrompt';
import { useJobs } from '@/src/hooks/useJobs';
import { useThemeStore } from '@/src/store/theme-store';
import Colors from '@/constants/Colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
// 竖向9:16视频尺寸
const VIDEO_WIDTH = 120;
const VIDEO_HEIGHT = (VIDEO_WIDTH * 16) / 9;

export default function ProfilesScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuthStore();
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;

  const [videos, setVideos] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const videoRefs = useRef<{ [key: string]: Video | null }>({});
  const [searchQuery, setSearchQuery] = useState('');

  // 主题颜色
  const backgroundColor = useThemeColor({}, 'background');
  const cardBackground = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textSecondary');
  const primaryColor = '#0047AB';

  // 使用 useJobs 获取所有视频
  const { data, refetch, isRefetching } = useJobs({
    searchQuery: '',
    location: '',
    jobType: undefined,
    pageSize: 200,
  });

  // 筛选当前用户发布的视频
  useEffect(() => {
    if (data?.data) {
      const allVideos = data.data;
      const userVideos = allVideos.filter((video: any) => {
        // 根据用户角色筛选
        if (user?.role === 'candidate') {
          // Candidate: 显示 my_skill 视频
          return video.videoType === 'my_skill' && video.userId === user.id;
        } else if (user?.role === 'recruiter') {
          // Recruiter: 显示 my_company 视频
          return video.videoType === 'my_company' && video.userId === user.id;
        }
        return false;
      });
      setVideos(userVideos);
    }
    setIsLoading(false);
    setRefreshing(false);
  }, [data?.data, user]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refetch();
  }, [refetch]);

  const handleVideoPress = (videoId: string) => {
    if (playingVideoId === videoId) {
      setPlayingVideoId(null);
    } else {
      setPlayingVideoId(videoId);
    }
  };

  const handleVideoPressNavigate = (videoId: string, videoType: string) => {
    // 停止当前视频的追踪
    setPlayingVideoId(null);

    // 跳转到全屏视频页面
    const videoIndex = videos.findIndex((v) => v.id === videoId);
    router.push({
      pathname: '/(tabs)/home/fullscreen-video' as any,
      params: {
        jobId: videoId,
        initialIndex: videoIndex >= 0 ? videoIndex : 0,
      },
    });
  };

  // 根据用户角色获取标题
  const getTitle = () => {
    if (!user) return t('tab.profiles');
    if (user.role === 'candidate') return t('profiles.mySkills');
    if (user.role === 'recruiter') return t('profiles.myCompanies');
    return t('tab.profiles');
  };

  // 根据用户角色获取空状态文本
  const getEmptyText = () => {
    if (!isAuthenticated) return t('profiles.loginRequired');
    if (user?.role === 'candidate') return t('profiles.noSkills');
    if (user?.role === 'recruiter') return t('profiles.noCompanies');
    return t('profiles.noVideos');
  };

  // 渲染视频卡片
  const renderVideoItem = ({ item }: { item: any }) => {
    const isPlaying = playingVideoId === item.id;

    return (
      <TouchableOpacity
        style={[styles.videoCard, { backgroundColor: cardBackground }]}
        onPress={() => handleVideoPressNavigate(item.id, item.videoType)}
        activeOpacity={0.9}
      >
        {/* 左侧竖向视频 9:16 */}
        <TouchableOpacity
          style={styles.videoContainer}
          onPress={() => handleVideoPress(item.id)}
          activeOpacity={0.9}
        >
          {isPlaying && item.videoUrl ? (
            <Video
              ref={(ref) => { videoRefs.current[item.id] = ref; }}
              source={{ uri: item.videoUrl }}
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
          {/* 视频类型标识 */}
          {item.videoType === 'my_skill' && (
            <View style={[styles.typeBadge, { backgroundColor: '#e0922cbc' }]}>
              <Text style={styles.typeBadgeText}>Skill</Text>
            </View>
          )}
          {item.videoType === 'my_company' && (
            <View style={[styles.typeBadge, { backgroundColor: '#3b7fdfc3' }]}>
              <Text style={styles.typeBadgeText}>Company</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* 右侧文字信息 */}
        <View style={styles.infoContainer}>
          <Text style={[styles.videoTitle, { color: textColor }]} numberOfLines={2}>
            {item.title}
          </Text>
          {/* 发布者用户名或公司名 */}
          <Text style={[styles.videoSubtitle, { color: mutedColor }]} numberOfLines={1}>
            {item.userName || item.metadata?.companyName || ''}
          </Text>
          {/* 位置 */}
          {(item.location || item.metadata?.location) && (
            <View style={styles.locationRow}>
              <Ionicons name="location-sharp" size={12} color={mutedColor} />
              <Text style={[styles.locationText, { color: mutedColor }]} numberOfLines={1}>
                {item.location || item.metadata?.location}
              </Text>
            </View>
          )}
          {/* 标签 */}
          {item.tags && item.tags.length > 0 && (
            <View style={styles.tagsRow}>
              {item.tags.slice(0, 3).map((tag: string, index: number) => (
                <TouchableOpacity
                  key={index}
                  style={styles.tagChip}
                  onPress={() => setSearchQuery(tag)}
                >
                  <Text style={styles.tagChipText}>#{tag}</Text>
                </TouchableOpacity>
              ))}
              {item.tags.length > 3 && (
                <View style={styles.tagChip}>
                  <Text style={styles.tagChipText}>+{item.tags.length - 3}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // 过滤视频
  const filteredVideos = videos.filter((video) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      video.title?.toLowerCase().includes(query) ||
      video.userName?.toLowerCase().includes(query) ||
      video.tags?.some((tag: string) => tag.toLowerCase().includes(query))
    );
  });

  // 如果未登录，显示登录提示（与 Messages、My Jobs、Post 页面格式一致）
  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <AppHeader />
        <LoginPrompt
          title={t('profiles.loginRequired')}
          subtitle={t('profiles.loginToView')}
        />
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <AppHeader>
          <Text style={[styles.headerTitle, { color: textColor }]}>{getTitle()}</Text>
        </AppHeader>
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
        <Text style={[styles.headerTitle, { color: textColor }]}>{getTitle()}</Text>

        {/* 搜索栏 */}
        <View style={styles.searchContainer}>
          <View style={[styles.searchBar, { backgroundColor: cardBackground, borderColor: mutedColor }]}>
            <Ionicons name="search" size={16} color={mutedColor} />
            <TextInput
              style={[styles.searchInput, { color: textColor }]}
              placeholder={t('profiles.searchPlaceholder')}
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
        </View>
      </AppHeader>

      {/* 视频列表 */}
      <FlatList
        data={filteredVideos}
        keyExtractor={(item) => item.id}
        renderItem={renderVideoItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={primaryColor} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="video-outline" size={64} color={mutedColor} />
            <Text style={[styles.emptyText, { color: mutedColor }]}>
              {getEmptyText()}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14 },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  // 搜索栏样式
  searchContainer: { marginBottom: 8 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
  // 列表样式
  listContent: { padding: 12, paddingBottom: 100 },
  // 视频卡片 - 横向布局（左视频右文字）
  videoCard: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  // 左侧竖向视频 9:16 - 四个圆角
  videoContainer: {
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    position: 'relative',
    borderRadius: 10,
    overflow: 'hidden',
    margin: 6,
  },
  video: { width: '100%', height: '100%', borderRadius: 10 },
  thumbnailContainer: { width: '100%', height: '100%', position: 'relative', borderRadius: 10 },
  thumbnail: { width: '100%', height: '100%', resizeMode: 'cover', borderRadius: 10 },
  thumbnailPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  // 视频类型标识
  typeBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#3d3d3d',
  },
  // 右侧信息区域
  infoContainer: { flex: 1, padding: 10, justifyContent: 'space-between' },
  videoTitle: { fontSize: 14, fontWeight: '600', marginBottom: 4, lineHeight: 18 },
  videoSubtitle: { fontSize: 12, marginBottom: 4 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 4 },
  locationText: { fontSize: 11 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  tagChip: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  tagChipText: { fontSize: 10, color: '#666' },
  // 空状态
  emptyContainer: { alignItems: 'center', paddingTop: 100 },
  emptyText: { marginTop: 16, fontSize: 16 },
  loginBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
  },
  loginBtnText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
});
