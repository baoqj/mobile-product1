import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  Dimensions,
  SafeAreaView,
  StatusBar,
  Animated,
  ScrollView,
  Modal,
  Switch,
  ViewToken,
  Platform,
  RefreshControl,
  AppState,
  AppStateStatus
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';

import { useThemeColor } from '@/components/Themed';
import { useJobs } from '@/src/hooks/useJobs';
import { useJobStore } from '@/src/store/job-store';
import { useVideoStore } from '@/src/store/video-store';
import { useThemeStore } from '@/src/store/theme-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useApplicationStore } from '@/src/store/application-store';
import { useTranslation } from '@/src/i18n';
import { AppHeader } from '@/components/AppHeader';
import { LoginPromptModal } from '@/components/LoginPromptModal';
import { GradientBackground } from '@/components/GradientBackground';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/Colors';
import {
  APPLICATION_STATUS_CONFIG,
  getStatusLabel,
  type ApplicationStatus,
} from '@/src/types/application';
import { useVideoViewTracker } from '@/src/hooks/useVideoViewTracker';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const COLUMN_GAP = 10;
const HORIZONTAL_PADDING = 10;
const COLUMN_WIDTH = (SCREEN_WIDTH - (HORIZONTAL_PADDING * 2) - COLUMN_GAP) / 2;
const CARD_VERTICAL_GAP = 12;
const MAX_CARD_HEIGHT = SCREEN_HEIGHT * 0.75;
const CARD_BORDER_RADIUS = 12;
const ESTIMATED_CONTENT_HEIGHT = 80;

// 筛选栏常量
const FILTER_BUTTON_SIZE = 40; // 筛选按钮宽度
const FILTER_ROW_GAP = 10; // 下拉框之间的间距
// 可用于下拉框的最大宽度 = 屏幕宽度 - 水平 padding * 2 - 筛选按钮宽度 - 间距
const MAX_DROPDOWN_AREA_WIDTH = SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - FILTER_BUTTON_SIZE - FILTER_ROW_GAP;
// 每个下拉框的最大宽度 = 可用宽度的一半 - 间距的一半
const MAX_DROPDOWN_WIDTH = (MAX_DROPDOWN_AREA_WIDTH - FILTER_ROW_GAP) / 2;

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

  // 如果是字符串，尝试解析为小数（如 "0.5625"）
  if (/^\d*\.?\d+$/.test(value)) {
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue > 0) {
      return numValue;
    }
  }

  return 2 / 3; // 默认值
};

// 最小高宽比限制：缺失比例时按 2:3 展示（width/height = 0.6667）
const MIN_ASPECT_RATIO = 2 / 3;

// 计算视频区域高度
const calculateVideoHeight = (aspectRatio?: string): number => {
  const ratio = parseAspectRatio(aspectRatio);
  // 如果高宽比过小，使用 2:3 作为最小值，避免卡片过高
  const displayRatio = Math.max(ratio, MIN_ASPECT_RATIO);
  const videoHeight = Math.round(COLUMN_WIDTH / displayRatio);
  // 限制最大高度
  const maxVideoHeight = MAX_CARD_HEIGHT - ESTIMATED_CONTENT_HEIGHT;
  const finalHeight = Math.min(videoHeight, maxVideoHeight);

  // 🔥 DEBUG: Log aspect ratio calculation
  console.log(`📐 [HOME] aspectRatio=${aspectRatio}, parsedRatio=${ratio.toFixed(4)}, displayRatio=${displayRatio.toFixed(4)}, videoHeight=${finalHeight}`);

  return finalHeight;
};

// 计算卡片总高度（视频高度 + 内容高度 + 间距）
const calculateCardHeight = (aspectRatio?: string): number => {
  const videoHeight = calculateVideoHeight(aspectRatio);
  return videoHeight + ESTIMATED_CONTENT_HEIGHT + 8; // 8 是 imageWrapper 的 marginBottom
};

// 将 jobs 分配到左右两列（瀑布流算法）
const distributeJobsToColumns = (jobs: any[]): { leftColumn: any[]; rightColumn: any[] } => {
  const leftColumn: any[] = [];
  const rightColumn: any[] = [];
  let leftHeight = 0;
  let rightHeight = 0;

  jobs.forEach((job) => {
    const cardHeight = calculateCardHeight(job.aspectRatio);
    if (leftHeight <= rightHeight) {
      leftColumn.push(job);
      leftHeight += cardHeight + CARD_VERTICAL_GAP;
    } else {
      rightColumn.push(job);
      rightHeight += cardHeight + CARD_VERTICAL_GAP;
    }
  });

  return { leftColumn, rightColumn };
};

// City data with translation keys - key is used for API/filtering, translationKey for display
const CANADA_CITIES_DATA = [
  { key: 'Toronto', translationKey: 'city.toronto' as const },
  { key: 'Montreal', translationKey: 'city.montreal' as const },
  { key: 'Vancouver', translationKey: 'city.vancouver' as const },
  { key: 'Calgary', translationKey: 'city.calgary' as const },
  { key: 'Ottawa', translationKey: 'city.ottawa' as const },
  { key: 'Edmonton', translationKey: 'city.edmonton' as const },
  { key: 'Winnipeg', translationKey: 'city.winnipeg' as const },
  { key: 'Quebec City', translationKey: 'city.quebecCity' as const },
  { key: 'Halifax', translationKey: 'city.halifax' as const },
  { key: 'Victoria', translationKey: 'city.victoria' as const },
];

const USA_CITIES_DATA = [
  { key: 'New York', translationKey: 'city.newYork' as const },
  { key: 'San Francisco', translationKey: 'city.sanFrancisco' as const },
  { key: 'Los Angeles', translationKey: 'city.losAngeles' as const },
  { key: 'Chicago', translationKey: 'city.chicago' as const },
  { key: 'Boston', translationKey: 'city.boston' as const },
  { key: 'Seattle', translationKey: 'city.seattle' as const },
  { key: 'Austin', translationKey: 'city.austin' as const },
  { key: 'Denver', translationKey: 'city.denver' as const },
  { key: 'Miami', translationKey: 'city.miami' as const },
  { key: 'Atlanta', translationKey: 'city.atlanta' as const },
];

const WORK_LOCATION_OPTIONS = ['Hybrid', 'Remote', 'Onsite'];

// --- 筛选抽屉组件 ---
const FilterDrawer = ({ visible, onClose, onApply }: { visible: boolean; onClose: () => void; onApply: (filters: any) => void }) => {
  const { t } = useTranslation();
  const { isDark } = useThemeStore();
  const filterColors = isDark ? Colors.dark : Colors.light;
  // videoFilter 现在包含四个互斥选项：all, job_offers, candidate_videos, favorites_only
  const [localFilters, setLocalFilters] = useState({
    videoFilter: 'all' as 'all' | 'job_offers' | 'candidate_videos' | 'favorites_only',
    jobTypes: [] as string[],
    contractTypes: [] as string[],
    workLocationTypes: [] as string[],
    salaryAmount: '',
    salaryPeriod: 'Year' as 'Year' | 'Month' | 'Week' | 'Hour',
    languages: [] as string[],
    otherPreferences: [] as string[],
    dailyNotification: false,
  });

  const [newLanguage, setNewLanguage] = useState('');
  const [newPreference, setNewPreference] = useState('');

  const toggleArrayItem = (key: keyof typeof localFilters, item: string) => {
    setLocalFilters(prev => {
      const array = prev[key] as string[];
      return {
        ...prev,
        [key]: array.includes(item)
          ? array.filter(i => i !== item)
          : [...array, item]
      };
    });
  };

  const addLanguage = () => {
    if (newLanguage.trim() && !localFilters.languages.includes(newLanguage.trim())) {
      setLocalFilters(prev => ({
        ...prev,
        languages: [...prev.languages, newLanguage.trim()]
      }));
      setNewLanguage('');
    }
  };

  const addPreference = () => {
    if (newPreference.trim() && !localFilters.otherPreferences.includes(newPreference.trim())) {
      setLocalFilters(prev => ({
        ...prev,
        otherPreferences: [...prev.otherPreferences, newPreference.trim()]
      }));
      setNewPreference('');
    }
  };

  const resetFilters = () => {
    setLocalFilters({
      videoFilter: 'all',
      jobTypes: [],
      contractTypes: [],
      workLocationTypes: [],
      salaryAmount: '',
      salaryPeriod: 'Year',
      languages: [],
      otherPreferences: [],
      dailyNotification: false,
    });
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  if (!visible) return null;

  // 定义深色模式的动态样式
  const ds = {
    container: isDark ? { backgroundColor: 'transparent' } : { backgroundColor: '#F8F9FA' },
    header: isDark
      ? { backgroundColor: 'transparent', borderBottomColor: filterColors.border }
      : { backgroundColor: '#fff', borderBottomColor: '#E5E5E5' },
    title: { color: filterColors.text },
    closeIcon: isDark ? filterColors.mutedText : '#333',
    sectionTitle: { color: filterColors.text },
    subTitle: { color: filterColors.textSecondary },
    subText: { color: filterColors.textTertiary },
    button: isDark
      ? { backgroundColor: filterColors.card, borderColor: filterColors.border }
      : { backgroundColor: '#FFFFFF', borderColor: '#D1D5DB' },
    buttonText: { color: isDark ? filterColors.text : '#374151' },
    buttonInactiveIcon: isDark ? filterColors.mutedText : '#666',
    input: isDark
      ? { backgroundColor: filterColors.inputBackground, borderColor: filterColors.inputBorder, color: filterColors.text }
      : { backgroundColor: '#fff', borderColor: '#D1D5DB', color: '#000' },
    footer: isDark
      ? { backgroundColor: 'transparent', borderTopColor: filterColors.border }
      : { backgroundColor: '#fff', borderTopColor: '#E5E5E5' },
    pill: isDark
      ? { backgroundColor: filterColors.card, borderColor: filterColors.border }
      : { backgroundColor: '#fff', borderColor: '#D1D5DB' },
    pillText: { color: isDark ? filterColors.text : '#374151' },
  };

  // 内容渲染
  const filterContent = (
    <>
      {/* Header */}
      <View style={[styles.drawerHeader, ds.header]}>
        <TouchableOpacity onPress={onClose} style={styles.drawerCloseBtn}>
          <Ionicons name="chevron-down" size={28} color={ds.closeIcon} />
        </TouchableOpacity>
        <Text style={[styles.drawerTitle, ds.title]}>{t('filter.title')}</Text>
        <TouchableOpacity onPress={resetFilters}>
          <Text style={styles.resetText}>{t('filter.reset')}</Text>
        </TouchableOpacity>
      </View>

      {/* Scrollable Content */}
      <ScrollView style={styles.drawerBody} showsVerticalScrollIndicator={false}>
        {/* Video Type Filter - 四个互斥选项 */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterSectionTitle, ds.sectionTitle]}>{t('filter.videoType')}</Text>
          <View style={styles.videoFilterContainer}>
            {/* All Videos */}
            <TouchableOpacity
              style={[
                styles.videoFilterButton,
                ds.button,
                localFilters.videoFilter === 'all' && styles.videoFilterButtonActive
              ]}
              onPress={() => setLocalFilters(prev => ({ ...prev, videoFilter: 'all' }))}
            >
              <Ionicons
                name="apps-outline"
                size={20}
                color={localFilters.videoFilter === 'all' ? '#FFFFFF' : ds.buttonInactiveIcon}
              />
              <Text style={[
                styles.videoFilterText,
                ds.buttonText,
                localFilters.videoFilter === 'all' && styles.videoFilterTextActive
              ]}>
                {t('filter.allVideos')}
              </Text>
            </TouchableOpacity>

            {/* Job Offers Only */}
            <TouchableOpacity
              style={[
                styles.videoFilterButton,
                ds.button,
                localFilters.videoFilter === 'job_offers' && styles.videoFilterButtonActive
              ]}
              onPress={() => setLocalFilters(prev => ({ ...prev, videoFilter: 'job_offers' }))}
            >
              <Ionicons
                name="briefcase-outline"
                size={20}
                color={localFilters.videoFilter === 'job_offers' ? '#FFFFFF' : ds.buttonInactiveIcon}
              />
              <Text style={[
                styles.videoFilterText,
                ds.buttonText,
                localFilters.videoFilter === 'job_offers' && styles.videoFilterTextActive
              ]}>
                {t('filter.jobOffers')}
              </Text>
            </TouchableOpacity>

            {/* Candidate Videos Only */}
            <TouchableOpacity
              style={[
                styles.videoFilterButton,
                ds.button,
                localFilters.videoFilter === 'candidate_videos' && styles.videoFilterButtonActive
              ]}
              onPress={() => setLocalFilters(prev => ({ ...prev, videoFilter: 'candidate_videos' }))}
            >
              <Ionicons
                name="person-outline"
                size={20}
                color={localFilters.videoFilter === 'candidate_videos' ? '#FFFFFF' : ds.buttonInactiveIcon}
              />
              <Text style={[
                styles.videoFilterText,
                ds.buttonText,
                localFilters.videoFilter === 'candidate_videos' && styles.videoFilterTextActive
              ]}>
                {t('filter.candidateVideos')}
              </Text>
            </TouchableOpacity>

            {/* Bookmarks Only */}
            <TouchableOpacity
              style={[
                styles.videoFilterButton,
                ds.button,
                localFilters.videoFilter === 'favorites_only' && styles.videoFilterButtonActive,
                localFilters.videoFilter === 'favorites_only' && { borderColor: '#1A3A5C', backgroundColor: '#1A3A5C' }
              ]}
              onPress={() => setLocalFilters(prev => ({ ...prev, videoFilter: 'favorites_only' }))}
            >
              <Ionicons
                name={localFilters.videoFilter === 'favorites_only' ? "bookmark" : "bookmark-outline"}
                size={20}
                color={localFilters.videoFilter === 'favorites_only' ? '#FFFFFF' : '#1A3A5C'}
              />
              <Text style={[
                styles.videoFilterText,
                ds.buttonText,
                localFilters.videoFilter === 'favorites_only' && styles.videoFilterTextActive
              ]}>
                {t('filter.bookmarksOnly')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Job Type */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterSectionTitle, ds.sectionTitle]}>{t('filter.jobType')}</Text>
          <View style={styles.pillContainer}>
            {[
              { key: 'Full-time', label: t('filter.fullTime') },
              { key: 'Part-time', label: t('filter.partTime') },
              { key: 'Consultant', label: t('filter.consultant') },
              { key: 'Intern', label: t('filter.intern') },
              { key: 'Freelance', label: t('filter.freelance') },
            ].map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[styles.pill, ds.pill, localFilters.jobTypes.includes(key) && styles.pillSelected]}
                onPress={() => toggleArrayItem('jobTypes', key)}
              >
                <Text style={[styles.pillText, ds.pillText, localFilters.jobTypes.includes(key) && styles.pillTextSelected]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Contract Type */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterSectionTitle, ds.sectionTitle]}>{t('filter.contractType')}</Text>
          <View style={styles.pillContainer}>
            {[
              { key: 'Permanent', label: t('filter.permanent') },
              { key: 'Temporary', label: t('filter.temporary') },
              { key: 'Freelance', label: t('filter.freelance') },
            ].map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[styles.pill, ds.pill, localFilters.contractTypes.includes(key) && styles.pillSelected]}
                onPress={() => toggleArrayItem('contractTypes', key)}
              >
                <Text style={[styles.pillText, ds.pillText, localFilters.contractTypes.includes(key) && styles.pillTextSelected]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Work Location Type */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterSectionTitle, ds.sectionTitle]}>{t('filter.workLocation')}</Text>
          <View style={styles.pillContainer}>
            {[
              { key: 'Hybrid', label: t('filter.hybrid') },
              { key: 'Remote', label: t('filter.remote') },
              { key: 'On-site', label: t('filter.onSite') },
            ].map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[styles.pill, ds.pill, localFilters.workLocationTypes.includes(key) && styles.pillSelected]}
                onPress={() => toggleArrayItem('workLocationTypes', key)}
              >
                <Text style={[styles.pillText, ds.pillText, localFilters.workLocationTypes.includes(key) && styles.pillTextSelected]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Salary */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterSectionTitle, ds.sectionTitle]}>{t('filter.salary')}</Text>
          <View style={[styles.salaryInputContainer, ds.input]}>
            <Text style={[styles.salaryPrefix, { color: filterColors.text }]}>$</Text>
            <TextInput
              style={[styles.salaryInput, { color: filterColors.text }]}
              placeholder="0000"
              placeholderTextColor={filterColors.placeholder}
              keyboardType="numeric"
              value={localFilters.salaryAmount}
              onChangeText={(text) => setLocalFilters(prev => ({ ...prev, salaryAmount: text }))}
            />
          </View>

          <Text style={[styles.filterSubSectionTitle, ds.subTitle]}>{t('filter.salaryPeriod')}</Text>
          <View style={styles.pillContainer}>
            {[
              { key: 'Year' as const, label: t('filter.perYear') },
              { key: 'Month' as const, label: t('filter.perMonth') },
              { key: 'Week' as const, label: t('filter.perDay') },
              { key: 'Hour' as const, label: t('filter.perHour') },
            ].map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[styles.pill, ds.pill, localFilters.salaryPeriod === key && styles.pillSelected]}
                onPress={() => setLocalFilters(prev => ({ ...prev, salaryPeriod: key }))}
              >
                <Text style={[styles.pillText, ds.pillText, localFilters.salaryPeriod === key && styles.pillTextSelected]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Languages */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterSectionTitle, ds.sectionTitle]}>{t('filter.languages')}</Text>
          <View style={styles.pillContainer}>
            {['English', 'French', 'Spanish'].map((lang) => (
              <TouchableOpacity
                key={lang}
                style={[styles.pill, ds.pill, localFilters.languages.includes(lang) && styles.pillSelected]}
                onPress={() => toggleArrayItem('languages', lang)}
              >
                <Text style={[styles.pillText, ds.pillText, localFilters.languages.includes(lang) && styles.pillTextSelected]}>{lang}</Text>
              </TouchableOpacity>
            ))}
            {localFilters.languages.filter(l => !['English', 'French', 'Spanish'].includes(l)).map((lang) => (
              <TouchableOpacity
                key={lang}
                style={[styles.pill, styles.pillSelected]}
                onPress={() => toggleArrayItem('languages', lang)}
              >
                <Text style={[styles.pillText, styles.pillTextSelected]}>{lang}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.addItemContainer}>
            <TextInput
              style={[styles.addItemInput, ds.input]}
              placeholder="Add a language"
              placeholderTextColor={filterColors.placeholder}
              value={newLanguage}
              onChangeText={setNewLanguage}
            />
            <TouchableOpacity style={styles.addItemBtn} onPress={addLanguage}>
              <Ionicons name="add-circle" size={24} color="#007AFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Other Preferences */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterSectionTitle, ds.sectionTitle]}>{t('filter.otherPreferences')}</Text>
          <View style={styles.pillContainer}>
            {['Parking', '50 km radius', 'Near a metro station'].map((pref) => (
              <TouchableOpacity
                key={pref}
                style={[styles.pill, ds.pill, localFilters.otherPreferences.includes(pref) && styles.pillSelected]}
                onPress={() => toggleArrayItem('otherPreferences', pref)}
              >
                <Text style={[styles.pillText, ds.pillText, localFilters.otherPreferences.includes(pref) && styles.pillTextSelected]}>{pref}</Text>
              </TouchableOpacity>
            ))}
            {localFilters.otherPreferences.filter(p => !['Parking', '50 km radius', 'Near a metro station'].includes(p)).map((pref) => (
              <TouchableOpacity
                key={pref}
                style={[styles.pill, styles.pillSelected]}
                onPress={() => toggleArrayItem('otherPreferences', pref)}
              >
                <Text style={[styles.pillText, styles.pillTextSelected]}>{pref}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.addItemContainer}>
            <TextInput
              style={[styles.addItemInput, ds.input]}
              placeholder="Add a preference"
              placeholderTextColor={filterColors.placeholder}
              value={newPreference}
              onChangeText={setNewPreference}
            />
            <TouchableOpacity style={styles.addItemBtn} onPress={addPreference}>
              <Ionicons name="add-circle" size={24} color="#007AFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Daily Notification */}
        <View style={[styles.filterSection, styles.rowBetween]}>
          <View style={{flex: 1}}>
            <Text style={[styles.filterSectionTitle, ds.sectionTitle]}>{t('filter.dailyNotification')}</Text>
            <Text style={[styles.filterSubText, ds.subText]}>{t('filter.dailyNotificationDesc')}</Text>
          </View>
          <Switch
            value={localFilters.dailyNotification}
            onValueChange={(val) => setLocalFilters(prev => ({...prev, dailyNotification: val}))}
            trackColor={{ false: "#767577", true: "#007AFF" }}
            thumbColor="#fff"
          />
        </View>

        {/* Bottom padding */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer Actions */}
      <View style={[styles.drawerFooter, ds.footer]}>
        <TouchableOpacity style={styles.saveButton} onPress={handleApply}>
          <Text style={styles.saveButtonText}>{t('filter.saveFilters')}</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      {isDark ? (
        <LinearGradient
          colors={[filterColors.gradientTop, filterColors.gradientMiddle, filterColors.gradientBottom]}
          locations={[0, 0.5, 1]}
          style={styles.drawerContainer}
        >
          <SafeAreaView style={{ flex: 1 }}>
            {filterContent}
          </SafeAreaView>
        </LinearGradient>
      ) : (
        <SafeAreaView style={styles.drawerContainer}>
          {filterContent}
        </SafeAreaView>
      )}
    </Modal>
  );
};

// --- 主页面组件 ---
export default function HomeScreen() {
  const router = useRouter();
  const { openFeedId, searchQuery: searchQueryParam } = useLocalSearchParams<{ openFeedId?: string; searchQuery?: string }>();
  const { t, language } = useTranslation();

  // 主题颜色
  const backgroundColor = useThemeColor({}, 'background');
  const primaryColor = useThemeColor({}, 'primary');

  // 主题状态
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;

  // --- 职位数据 store ---
  const { setJobs, consumeFullscreenReturnParams } = useJobStore();

  // --- 状态管理 ---
  // videoFilter 现在包含四个互斥选项：all, job_offers, candidate_videos, favorites_only
  const [filters, setFilters] = useState({
    searchQuery: '',
    location: '',
    jobType: '', // 默认为空字符串，表示 "All"
    videoFilter: 'all' as 'all' | 'job_offers' | 'candidate_videos' | 'favorites_only',
  });
  
  const [activeDropdown, setActiveDropdown] = useState<'jobType' | 'location' | null>(null);
  const [locationSearch, setLocationSearch] = useState('');
  const [isFilterModalVisible, setFilterModalVisible] = useState(false);

  // Helper function to get translated city name from city key
  const getTranslatedCityName = (cityKey: string): string => {
    const allCities = [...CANADA_CITIES_DATA, ...USA_CITIES_DATA];
    const city = allCities.find(c => c.key === cityKey);
    return city ? t(city.translationKey) : cityKey;
  };

  // 视频播放状态
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const playingVideoIdRef = useRef<string | null>(null); // 用于滚动检测回调
  const videoRefs = useRef<{ [key: string]: Video | null }>({});

  // 卡片位置追踪（用于检测视频是否在屏幕内）
  const cardLayoutsRef = useRef<{ [key: string]: { y: number; height: number } }>({});
  const scrollYRef = useRef(0);
  const scrollViewRef = useRef<ScrollView>(null);

  // 同步 playingVideoId 到 ref
  useEffect(() => {
    playingVideoIdRef.current = playingVideoId;
  }, [playingVideoId]);

  // 全局视频状态
  const { isMuted, toggleMute, toggleLike, isLiked, isBookmarked, toggleBookmark, initialize } = useVideoStore();

  // 认证状态
  const { isAuthenticated, user } = useAuthStore();
  const isCandidate = user?.role === 'candidate';

  // 申请状态 - 用于在卡片上显示申请状态
  const { getApplicationByJobId, loadMyApplications, myApplications } = useApplicationStore();

  // 🔥 视频观看统计追踪器
  const { startTracking, stopTracking, cleanup: cleanupViewTracker } = useVideoViewTracker();

  // 登录提示模态框状态
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginModalMessage, setLoginModalMessage] = useState('');

  // 初始化视频状态
  useEffect(() => {
    initialize();
  }, []);

  // 🔥 App 状态监听：进入后台或锁屏时暂停视频
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // 应用进入后台或锁屏，暂停所有视频并停止追踪
        if (playingVideoId) {
          stopTracking(playingVideoId);
        }
        setPlayingVideoId(null);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, [playingVideoId, stopTracking]);

  // 🔥 组件卸载时清理视频追踪器
  useEffect(() => {
    return () => {
      cleanupViewTracker();
    };
  }, [cleanupViewTracker]);

  // 头部动画状态
  const headerTranslateY = useRef(new Animated.Value(0)).current;
  const [headerHeight, setHeaderHeight] = useState(0);
  const prevScrollYRef = useRef(0);
  const isHeaderHiddenRef = useRef(false);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 数据获取 - 设置 pageSize 为 200 以显示所有视频
  const { data, refetch, isRefetching } = useJobs({
    searchQuery: filters.searchQuery,
    location: filters.location,
    jobType: filters.jobType as any,
    pageSize: 200, // 显示所有视频（140个视频）
  });

  // 页面焦点监听：进入首页时刷新数据，离开首页时暂停视频
  useFocusEffect(
    useCallback(() => {
      // 页面获得焦点时刷新视频列表（确保切换用户后能看到最新数据）
      console.log('🏠 [HOME] Page focused, refreshing video feed...');
      refetch();

      // 刷新 Candidate 用户的申请列表（确保申请状态与后端同步）
      if (isCandidate && user?.id) {
        console.log('🏠 [HOME] Refreshing applications for candidate...');
        loadMyApplications(user.id);
      }

      // 处理从 My Skill 详情页传入的搜索参数
      if (searchQueryParam) {
        console.log('🏠 [HOME] Setting search query from params:', searchQueryParam);
        setFilters(prev => ({ ...prev, searchQuery: searchQueryParam }));
      }

      // 处理从全屏视频页面返回时的参数
      const returnParams = consumeFullscreenReturnParams();
      if (returnParams) {
        console.log('🏠 [HOME] Processing fullscreen return params:', returnParams);
        switch (returnParams.action) {
          case 'showLoginModal':
            setLoginModalMessage(returnParams.loginMessage || '');
            setShowLoginModal(true);
            break;
          // 其他 action 可以在这里添加
        }
      }

      return () => {
        // 页面失去焦点时暂停所有视频
        setPlayingVideoId(null);
      };
    }, [refetch, isCandidate, user?.id, loadMyApplications, consumeFullscreenReturnParams, searchQueryParam])
  );

  // 处理从发布页面跳转过来的全屏播放请求
  const openFeedIdHandledRef = useRef<string | null>(null);
  useEffect(() => {
    if (openFeedId && openFeedId !== openFeedIdHandledRef.current && data?.data?.length) {
      // 查找对应的视频
      const feedItem = data.data.find((item: any) => item.id === openFeedId);
      if (feedItem) {
        openFeedIdHandledRef.current = openFeedId;
        // 找到对应的 index
        const index = data.data.indexOf(feedItem);
        // 导航到全屏播放
        router.push({
          pathname: '/(tabs)/home/fullscreen-video' as any,
          params: {
            jobId: feedItem.id,
            initialIndex: index,
          },
        });
      }
    }
  }, [openFeedId, data?.data, router]);

  const apiJobs = data?.data || [];

  // 使用 API 数据作为主要来源，不再从本地 store 合并
  // 这样避免重复数据问题，因为 API 已经返回完整的 job 数据
  // API jobs (from video-feed) already contain all published jobs from D1 database
  // Local offers store is only used for recruiter's own job management, not for video feed

  // Sort by date (newest first)
  let allVideos = [...apiJobs].sort((a, b) => {
    const dateA = new Date((a as any).createdAt || (a as any).postedDate || 0).getTime();
    const dateB = new Date((b as any).createdAt || (b as any).postedDate || 0).getTime();
    return dateB - dateA; // Newest first
  });

  // Apply video filter - 四选一互斥选项
  if (filters.videoFilter === 'job_offers') {
    // Job Offers - 只显示 job_offer 类型的视频
    allVideos = allVideos.filter((video: any) =>
      video.videoType === 'job_offer' || (video.videoCategory === 'recruiter' && !video.videoType)
    );
  } else if (filters.videoFilter === 'candidate_videos') {
    // Candidate Videos - 显示 candidate 发布的所有视频（video_resume + candidate_content）
    allVideos = allVideos.filter((video: any) =>
      video.videoType === 'video_resume' ||
      video.videoType === 'candidate_content' ||
      video.ownerRole === 'candidate' ||
      video.videoCategory === 'candidate'
    );
  } else if (filters.videoFilter === 'favorites_only') {
    // Bookmarks Only - 只显示已收藏的职位
    allVideos = allVideos.filter((video: any) => isBookmarked(video.id));
  }
  // If 'all', no filtering needed - 显示所有类型的视频

  const jobs = allVideos;

  // 使用 useMemo 缓存瀑布流列分配结果，避免重复计算
  const { leftColumn, rightColumn } = React.useMemo(() => {
    return distributeJobsToColumns(jobs);
  }, [jobs]);

  // 同步职位数据到 store（使用 useMemo 避免无限循环）
  useEffect(() => {
    if (jobs.length > 0) {
      setJobs(jobs);
    }
  }, [jobs.length]); // 只依赖长度，避免无限循环

  // --- 动画控制逻辑 ---
  const showHeader = () => {
    if (headerHeight <= 0) return;
    if (isHeaderHiddenRef.current) {
      isHeaderHiddenRef.current = false;
      Animated.timing(headerTranslateY, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  };

  const hideHeader = () => {
    if (headerHeight <= 0) return;
    if (!isHeaderHiddenRef.current) {
      isHeaderHiddenRef.current = true;
      Animated.timing(headerTranslateY, {
        toValue: -headerHeight,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleScroll = (e: any) => {
    const y = e.nativeEvent.contentOffset.y;
    const dy = y - prevScrollYRef.current;
    const layoutMeasurement = e.nativeEvent.layoutMeasurement;

    // 保存当前滚动位置
    scrollYRef.current = y;

    // 🔥 检测正在播放的视频是否滚出屏幕
    const currentPlayingId = playingVideoIdRef.current;
    if (currentPlayingId) {
      const cardLayout = cardLayoutsRef.current[currentPlayingId];
      if (cardLayout) {
        const cardTop = cardLayout.y - y + headerHeight; // 卡片顶部相对于屏幕的位置
        const cardBottom = cardTop + cardLayout.height;
        const screenTop = 0;
        const screenBottom = layoutMeasurement.height;

        // 如果卡片完全离开屏幕，停止播放
        const isVisible = cardBottom > screenTop && cardTop < screenBottom;
        if (!isVisible) {
          stopTracking(currentPlayingId);
          setPlayingVideoId(null);
        }
      }
    }

    if (y <= 0) {
      showHeader();
      prevScrollYRef.current = y;
      return;
    }

    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

    if (Math.abs(dy) > 10) {
        if (dy > 0) hideHeader();
        else if (dy < 0) showHeader();
    }

    scrollTimeoutRef.current = setTimeout(() => {
      showHeader();
    }, 1500);

    prevScrollYRef.current = y;
  };

  // --- 视频控制逻辑 ---
  const handleVideoPress = async (id: string, videoDuration?: number) => {
    if (playingVideoId === id) {
        // 暂停视频 - 停止追踪
        setPlayingVideoId(null);
        stopTracking(id);
    } else {
        // 播放新视频 - 停止之前的追踪，开始新的追踪
        if (playingVideoId) {
          stopTracking(playingVideoId);
        }
        setPlayingVideoId(id);
        // 🔥 开始追踪视频播放时间（达到阈值时自动增加观看次数）
        startTracking(id, videoDuration);
    }
  };

  const handleCardPress = (id: string, videoType?: string) => {
    // 停止当前视频的追踪
    if (playingVideoId) {
      stopTracking(playingVideoId);
    }
    setPlayingVideoId(null);

    // 根据 videoType 导航到不同的详情页
    if (videoType === 'my_skill') {
      router.push({ pathname: '/(tabs)/home/skill-detail', params: { skillId: id } } as any);
    } else if (videoType === 'my_company') {
      router.push({ pathname: '/(tabs)/home/company-detail', params: { companyId: id } } as any);
    } else {
      // job_offer 或默认情况
      router.push(`/(tabs)/home/${id}` as any);
    }
  };



  // 🔥 列表可见性逻辑：当视频滑出屏幕时自动暂停并停止追踪
  // 使用 playingVideoIdRef 而不是 playingVideoId，因为 useRef 回调中状态会过时
  const handleViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const currentPlayingId = playingVideoIdRef.current;
    if (currentPlayingId) {
        const isVisible = viewableItems.some(item => item.item.id === currentPlayingId);
        if (!isVisible) {
            // 视频滑出屏幕时停止追踪
            stopTracking(currentPlayingId);
            setPlayingVideoId(null);
        }
    }
  }, [stopTracking]);

  // --- 渲染组件 ---
  const renderHeader = () => (
    <View style={{ backgroundColor }}>
      <AppHeader onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
        {/* 搜索栏 */}
        <View style={styles.searchBarContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#999" />
            <TextInput
              placeholder={t('search.placeholder')}
              placeholderTextColor="#999"
              style={styles.searchInput}
              value={filters.searchQuery}
              onChangeText={(text) => setFilters({ ...filters, searchQuery: text })}
            />
          </View>
        </View>

        {/* 筛选栏 */}
        <View style={styles.filterRow}>
          {/* 下拉框容器 - 占据除筛选按钮外的剩余空间 */}
          <View style={styles.dropdownContainer}>
            <TouchableOpacity
              style={[styles.dropdownButton, { flex: 1, maxWidth: MAX_DROPDOWN_WIDTH }]}
              onPress={() => setActiveDropdown(activeDropdown === 'jobType' ? null : 'jobType')}
            >
              <Text style={styles.dropdownText} numberOfLines={1}>
                {filters.jobType ? (
                  filters.jobType === 'Hybrid' ? t('filter.hybrid') :
                  filters.jobType === 'Remote' ? t('filter.remote') :
                  filters.jobType === 'Onsite' ? t('filter.onSite') : filters.jobType
                ) : t('dropdown.allWorkTypes')}
              </Text>
              <Ionicons name="chevron-down" size={16} color="#333" style={{ flexShrink: 0 }} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dropdownButton, { flex: 1, maxWidth: MAX_DROPDOWN_WIDTH }]}
              onPress={() => setActiveDropdown(activeDropdown === 'location' ? null : 'location')}
            >
              <Text style={styles.dropdownText} numberOfLines={1}>{filters.location ? getTranslatedCityName(filters.location) : t('dropdown.allLocations')}</Text>
              <Ionicons name="chevron-down" size={16} color="#333" style={{ flexShrink: 0 }} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.filterIconBtn}
            onPress={() => setFilterModalVisible(true)}
          >
            <Ionicons name="options-outline" size={24} color="#333" />
          </TouchableOpacity>
        </View>
      </AppHeader>

      {/* 下拉菜单 */}
      {activeDropdown && (
        <>
          <TouchableOpacity
            style={styles.dropdownOverlay}
            activeOpacity={1}
            onPress={() => setActiveDropdown(null)}
          />
          <View style={styles.dropdownContent}>
            {activeDropdown === 'jobType' ? (
              <>
                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => {
                    setFilters({ ...filters, jobType: '' });
                    setActiveDropdown(null);
                  }}
                >
                  <Text style={!filters.jobType ? styles.dropdownItemTextActive : styles.dropdownItemText}>
                    {t('dropdown.allWorkTypes')}
                  </Text>
                  {!filters.jobType && <Ionicons name="checkmark" size={20} color="#007AFF" />}
                </TouchableOpacity>
                {[
                  { key: 'Hybrid', label: t('filter.hybrid') },
                  { key: 'Remote', label: t('filter.remote') },
                  { key: 'Onsite', label: t('filter.onSite') },
                ].map(({ key, label }) => (
                  <TouchableOpacity
                    key={key}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setFilters({ ...filters, jobType: key });
                      setActiveDropdown(null);
                    }}
                  >
                    <Text style={filters.jobType === key ? styles.dropdownItemTextActive : styles.dropdownItemText}>
                      {label}
                    </Text>
                    {filters.jobType === key && <Ionicons name="checkmark" size={20} color="#007AFF" />}
                  </TouchableOpacity>
                ))}
              </>
            ) : (
              <View>
                <TextInput
                  style={styles.locationSearchInput}
                  placeholder={t('dropdown.searchCity')}
                  value={locationSearch}
                  onChangeText={setLocationSearch}
                />
                <ScrollView style={{ maxHeight: 300 }}>
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => {
                      setFilters({ ...filters, location: '' });
                      setActiveDropdown(null);
                      setLocationSearch('');
                    }}
                  >
                    <Text style={!filters.location ? styles.dropdownItemTextActive : styles.dropdownItemText}>
                      {t('dropdown.allLocations')}
                    </Text>
                    {!filters.location && <Ionicons name="checkmark" size={20} color="#007AFF" />}
                  </TouchableOpacity>

                  {CANADA_CITIES_DATA.filter(c => t(c.translationKey).toLowerCase().includes(locationSearch.toLowerCase()) || c.key.toLowerCase().includes(locationSearch.toLowerCase())).length > 0 && (
                    <>
                      <View style={styles.locationGroupHeader}>
                        <Text style={styles.locationGroupTitle}>{t('country.canada')}</Text>
                      </View>
                      {CANADA_CITIES_DATA
                        .filter(c => t(c.translationKey).toLowerCase().includes(locationSearch.toLowerCase()) || c.key.toLowerCase().includes(locationSearch.toLowerCase()))
                        .map(city => (
                          <TouchableOpacity
                            key={city.key}
                            style={styles.dropdownItem}
                            onPress={() => {
                              setFilters({ ...filters, location: city.key });
                              setActiveDropdown(null);
                              setLocationSearch('');
                            }}
                          >
                            <Text style={filters.location === city.key ? styles.dropdownItemTextActive : styles.dropdownItemText}>
                              {t(city.translationKey)}
                            </Text>
                            {filters.location === city.key && <Ionicons name="checkmark" size={20} color="#007AFF" />}
                          </TouchableOpacity>
                        ))
                      }
                    </>
                  )}

                  {USA_CITIES_DATA.filter(c => t(c.translationKey).toLowerCase().includes(locationSearch.toLowerCase()) || c.key.toLowerCase().includes(locationSearch.toLowerCase())).length > 0 && (
                    <>
                      <View style={styles.locationGroupHeader}>
                        <Text style={styles.locationGroupTitle}>{t('country.usa')}</Text>
                      </View>
                      {USA_CITIES_DATA
                        .filter(c => t(c.translationKey).toLowerCase().includes(locationSearch.toLowerCase()) || c.key.toLowerCase().includes(locationSearch.toLowerCase()))
                        .map(city => (
                          <TouchableOpacity
                            key={city.key}
                            style={styles.dropdownItem}
                            onPress={() => {
                              setFilters({ ...filters, location: city.key });
                              setActiveDropdown(null);
                              setLocationSearch('');
                            }}
                          >
                            <Text style={filters.location === city.key ? styles.dropdownItemTextActive : styles.dropdownItemText}>
                              {t(city.translationKey)}
                            </Text>
                            {filters.location === city.key && <Ionicons name="checkmark" size={20} color="#007AFF" />}
                          </TouchableOpacity>
                        ))
                      }
                    </>
                  )}
                </ScrollView>
              </View>
            )}
          </View>
        </>
      )}
    </View>
  );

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

  // 将西文字符的标题转换为每个单词首字母大写
  const toTitleCase = (text?: string): string => {
    if (!text) return '';
    // 检测是否只包含西文字符（拉丁字母、数字、空格、标点）
    const isWesternText = /^[\x00-\x7F\u00C0-\u024F]+$/.test(text);
    if (!isWesternText) return text; // 非西文字符保持原样
    return text.toLowerCase().replace(/(?:^|\s)\S/g, (match) => match.toUpperCase());
  };

  // 格式化薪水显示：CA 22-23$/Hour 或 CA 22$/Hour
  const formatSalaryDisplay = (item: any): string => {
    const salaryMin = item.salaryMin;
    const salaryMax = item.salaryMax;

    // 如果有 salaryMin 和 salaryMax，使用它们
    if (salaryMin !== undefined && salaryMin !== null) {
      const hasMax = salaryMax !== undefined && salaryMax !== null && salaryMax !== 0 && salaryMax !== salaryMin;
      if (hasMax) {
        return `CA ${salaryMin}-${salaryMax}$`;
      } else {
        return `CA ${salaryMin}$`;
      }
    }

    // fallback：从 salary 字符串解析
    const salaryStr = cleanSalaryText(item.salary);
    if (!salaryStr) return '';

    // 移除 CAD/CA/$ 等货币符号，只保留数字和连字符
    const cleaned = salaryStr.replace(/[CA$D\s]/gi, '').trim();
    if (!cleaned) return '';

    // 检查是否是范围（如 "22-23"）
    const rangeMatch = cleaned.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/);
    if (rangeMatch) {
      const min = parseFloat(rangeMatch[1]);
      const max = parseFloat(rangeMatch[2]);
      if (min === max) {
        return `CA ${min}$`;
      }
      return `CA ${min}-${max}$`;
    }

    // 单个数字
    const singleMatch = cleaned.match(/^(\d+(?:\.\d+)?)$/);
    if (singleMatch) {
      return `CA ${singleMatch[1]}$`;
    }

    return `CA ${cleaned}$`;
  };

  // 2. 卡片渲染 - 支持动态视频高度
  const renderJobCard = (item: any) => {
    const isPlaying = playingVideoId === item.id;
    const hasVideo = !!item.videoUrl;
    const isItemLiked = isLiked(item.id);
    const isItemBookmarked = isBookmarked(item.id);
    const salaryPeriodText = formatSalaryPeriod(item.salaryPeriod);

    // 判断视频类型
    const videoType = item.videoType;
    const isMySkill = videoType === 'my_skill';
    const isMyCompany = videoType === 'my_company';
    const isVideoContent = isMySkill || isMyCompany;

    // 获取申请状态 - 如果 Candidate 用户已申请此职位，显示申请状态
    const existingApplication = isCandidate ? getApplicationByJobId(item.id) : undefined;
    const applicationStatus = existingApplication?.status as ApplicationStatus | undefined;
    const statusConfig = applicationStatus ? APPLICATION_STATUS_CONFIG[applicationStatus] : undefined;

    // 计算视频区域高度（窄视频使用最小高宽比 0.8，视频宽度充满，超出高度被裁剪）
    const videoHeight = calculateVideoHeight(item.aspectRatio);

    return (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.cardContainer,
          {
            backgroundColor: isDark ? '#0D1F35' : colors.card,
            // 深色模式下添加微妙的发光边框
            borderColor: isDark ? '#1A3A5C' : 'transparent',
            borderWidth: isDark ? 1 : 0,
            marginBottom: CARD_VERTICAL_GAP,
          }
        ]}
        onPress={() => handleCardPress(item.id, item.videoType)}
        activeOpacity={0.9}
        onLayout={(e) => {
          // 记录卡片位置用于滚动时检测可见性
          const { y, height } = e.nativeEvent.layout;
          cardLayoutsRef.current[item.id] = { y, height };
        }}
      >
        {/* 视频预览区域 */}
        <View style={[
          styles.imageWrapper,
          {
            backgroundColor: isDark ? '#0A1829' : colors.cardAlt,
            height: videoHeight,
          }
        ]}>
           {/* 性能优化关键：
              仅当 isPlaying 为 true 且有视频链接时，才渲染 <Video> 组件。
              否则渲染 <Image>。这样可以极大减少内存占用，因为 Video 组件比 Image 重得多。
           */}
           {isPlaying && hasVideo ? (
             <Video
               ref={ref => { videoRefs.current[item.id] = ref; }}
               source={{ uri: item.videoUrl }}
               style={styles.cardVideo}
               resizeMode={ResizeMode.COVER}
               isLooping={false}
               shouldPlay={true}
               isMuted={isMuted}
               // 使用 posterSource 可以优化首帧加载体验
               posterSource={{ uri: item.thumbnailUrl }}
               useNativeControls={false}
               onError={(error) => {
                 console.log('Video error:', error);
                 console.log('Video URL:', item.videoUrl);
               }}
               onLoad={() => {
                 console.log('Video loaded successfully:', item.id);
               }}
               onPlaybackStatusUpdate={(status) => {
                 // 🔥 视频播放完成后自动停止（不循环）
                 if (status.isLoaded && status.didJustFinish) {
                   stopTracking(item.id);
                   setPlayingVideoId(null);
                 }
               }}
             />
           ) : (
             <Image
               source={{ uri: item.thumbnailUrl || 'https://placehold.co/400x500/png' }}
               style={styles.cardImage}
               onError={(error) => {
                 console.log('Image error:', error.nativeEvent.error);
                 console.log('Image URL:', item.thumbnailUrl);
               }}
             />
           )}

           {/* 播放/暂停控制遮罩 */}
           <TouchableOpacity
              style={styles.playOverlay}
              onPress={(e) => {
                e.stopPropagation();
                // 传递视频时长用于播放统计（10秒或50%阈值）
                handleVideoPress(item.id, item.videoDuration);
              }}
           >
              {!isPlaying && hasVideo && (
                <View style={styles.playIconContainer}>
                  <Ionicons name="play" size={20} color="white" style={{ marginLeft: 2 }} />
                </View>
              )}
           </TouchableOpacity>

           {/* 右上角静音/音量按钮 */}
           {isPlaying && hasVideo && (
             <TouchableOpacity
               style={styles.muteBtn}
               onPress={(e) => {
                 e.stopPropagation();
                 toggleMute();
               }}
             >
               <View style={styles.muteBtnContainer}>
                 <Ionicons
                   name={isMuted ? "volume-mute" : "volume-high"}
                   size={18}
                   color="white"
                 />
               </View>
             </TouchableOpacity>
           )}

           {/* 左下角书签收藏按钮 */}
           <TouchableOpacity
             style={styles.bookmarkBtn}
             onPress={(e) => {
               e.stopPropagation();
               if (!isAuthenticated) {
                 setPlayingVideoId(null);
                 setLoginModalMessage(t('common.loginToSave'));
                 setShowLoginModal(true);
               } else {
                 toggleBookmark(item.id);
               }
             }}
           >
             <Ionicons
               name={isAuthenticated && isItemBookmarked ? "bookmark" : "bookmark-outline"}
               size={24}
               color={isAuthenticated && isItemBookmarked ? "#1A3A5C" : "white"}
             />
           </TouchableOpacity>

           {/* 右下角心形喜欢按钮 */}
           <TouchableOpacity
             style={styles.heartBtn}
             onPress={(e) => {
               e.stopPropagation();
               if (!isAuthenticated) {
                 setPlayingVideoId(null); // 暂停视频
                 setLoginModalMessage(t('common.loginToSave'));
                 setShowLoginModal(true);
               } else {
                 toggleLike(item.id);
               }
             }}
           >
             <Ionicons
               name={isAuthenticated && isItemLiked ? "heart" : "heart-outline"}
               size={24}
               color={isAuthenticated && isItemLiked ? "#FF3B30" : "white"}
             />
           </TouchableOpacity>

           {/* 视频类型标识 - 左上角彩色块 + 白色粗体文字 */}
           {isMySkill && (
             <View style={[styles.videoTypeLabel, { backgroundColor: '#34C759CC' }]}>
               <Text style={styles.videoTypeLabelText}>{t('badge.candidate')}</Text>
             </View>
           )}
           {isMyCompany && (
             <View style={[styles.videoTypeLabel, { backgroundColor: '#3b7fdfc3' }]}>
               <Text style={styles.videoTypeLabelText}>Company</Text>
             </View>
           )}
           {videoType === 'course' && (
             <View style={[styles.videoTypeLabel, { backgroundColor: '#a358e1c1' }]}>
               <Text style={styles.videoTypeLabelText}>Course</Text>
             </View>
           )}
        </View>

        {/* 根据视频类型渲染不同的卡片内容 */}
        {isMySkill ? (
          // My Skill 卡片 - 显示技能标题、技能类型、发布者用户名、位置
          isDark ? (
            <LinearGradient
              colors={['#142A45', '#0D1F35', '#0A1829']}
              locations={[0, 0.5, 1]}
              style={styles.cardContent}
            >
              <Text style={[styles.jobTitle, { color: colors.text }]} numberOfLines={2}>{toTitleCase(item.title)}</Text>
              {/* 技能类型 */}
              {item.metadata?.skillCategory && (
                <View style={[styles.ownerRoleBadge, { backgroundColor: '#FFF3E0' }]}>
                  <Text style={[styles.ownerRoleText, { color: '#F57C00' }]}>
                    {item.metadata.skillCategory}
                  </Text>
                </View>
              )}
              {/* 发布者用户名 */}
              {item.userName && (
                <Text style={[styles.companyText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {item.userName}
                </Text>
              )}
              {/* 位置 */}
              {(item.location || item.metadata?.location) && (
                <View style={styles.locationRow}>
                  <Ionicons name="location-sharp" size={12} color={colors.textSecondary} />
                  <Text style={[styles.locationText, { color: colors.textSecondary }]} numberOfLines={1}>
                    {getTranslatedCityName(item.location || item.metadata?.location)}
                  </Text>
                </View>
              )}
            </LinearGradient>
          ) : (
            <View style={[styles.cardContent, { backgroundColor: '#F5F5F5' }]}>
              <Text style={[styles.jobTitle, { color: colors.text }]} numberOfLines={2}>{toTitleCase(item.title)}</Text>
              {/* 技能类型 */}
              {item.metadata?.skillCategory && (
                <View style={[styles.ownerRoleBadge, { backgroundColor: '#FFF3E0' }]}>
                  <Text style={[styles.ownerRoleText, { color: '#F57C00' }]}>
                    {item.metadata.skillCategory}
                  </Text>
                </View>
              )}
              {/* 发布者用户名 */}
              {item.userName && (
                <Text style={[styles.companyText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {item.userName}
                </Text>
              )}
              {/* 位置 */}
              {(item.location || item.metadata?.location) && (
                <View style={styles.locationRow}>
                  <Ionicons name="location-sharp" size={12} color={colors.textSecondary} />
                  <Text style={[styles.locationText, { color: colors.textSecondary }]} numberOfLines={1}>
                    {getTranslatedCityName(item.location || item.metadata?.location)}
                  </Text>
                </View>
              )}
            </View>
          )
        ) : isMyCompany ? (
          // My Company 卡片 - 显示公司名、标题、标签
          isDark ? (
            <LinearGradient
              colors={['#142A45', '#0D1F35', '#0A1829']}
              locations={[0, 0.5, 1]}
              style={styles.cardContent}
            >
              <Text style={[styles.jobTitle, { color: colors.text }]} numberOfLines={2}>{toTitleCase(item.title)}</Text>
              {/* 公司名称 */}
              <Text style={[styles.companyText, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.metadata?.companyName || item.userName}
              </Text>
              {/* 公司标识 */}
              <View style={[styles.ownerRoleBadge, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="business-outline" size={10} color="#1976D2" />
                <Text style={[styles.ownerRoleText, { color: '#1976D2' }]}>Company</Text>
              </View>
              {/* 标签芯片 */}
              {item.tags && item.tags.length > 0 && (
                <View style={styles.tagsRow}>
                  {item.tags.slice(0, 3).map((tag: string, index: number) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.tagChip}
                      onPress={() => setFilters({ ...filters, searchQuery: tag })}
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
            </LinearGradient>
          ) : (
            <View style={[styles.cardContent, { backgroundColor: '#F5F5F5' }]}>
              <Text style={[styles.jobTitle, { color: colors.text }]} numberOfLines={2}>{toTitleCase(item.title)}</Text>
              {/* 公司名称 */}
              <Text style={[styles.companyText, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.metadata?.companyName || item.userName}
              </Text>
              {/* 公司标识 */}
              <View style={[styles.ownerRoleBadge, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="business-outline" size={10} color="#1976D2" />
                <Text style={[styles.ownerRoleText, { color: '#1976D2' }]}>Company</Text>
              </View>
              {/* 标签芯片 */}
              {item.tags && item.tags.length > 0 && (
                <View style={styles.tagsRow}>
                  {item.tags.slice(0, 3).map((tag: string, index: number) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.tagChip}
                      onPress={() => setFilters({ ...filters, searchQuery: tag })}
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
          )
        ) : (
          // Job Offer 卡片 - 显示公司、位置、薪资
          isDark ? (
            <LinearGradient
              colors={['#142A45', '#0D1F35', '#0A1829']}
              locations={[0, 0.5, 1]}
              style={styles.cardContent}
            >
              <Text style={[styles.jobTitle, { color: colors.text }]} numberOfLines={2}>{toTitleCase(item.title)}</Text>
              <Text style={[styles.companyText, { color: colors.textSecondary }]} numberOfLines={1}>{item.company?.name || item.company}</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-sharp" size={12} color={colors.textSecondary} />
                <Text style={[styles.locationText, { color: colors.textSecondary }]} numberOfLines={1}>{getTranslatedCityName(item.location)}</Text>
              </View>
              <View style={styles.salaryRow}>
                <Text style={[styles.salaryText, { color: colors.text }]}>{formatSalaryDisplay(item)}/{salaryPeriodText}</Text>
              </View>
              {/* 申请状态显示 - 仅当 Candidate 已申请此职位时显示 */}
              {statusConfig && applicationStatus && (
                <View style={[styles.applicationStatusRow, { backgroundColor: statusConfig.backgroundColor }]}>
                  <Ionicons name={statusConfig.icon as any} size={12} color={statusConfig.color} />
                  <Text style={[styles.applicationStatusLabel, { color: statusConfig.color }]}>
                    {getStatusLabel(applicationStatus, language)}
                  </Text>
                </View>
              )}
            </LinearGradient>
          ) : (
            <View style={[styles.cardContent, { backgroundColor: '#F5F5F5' }]}>
              <Text style={[styles.jobTitle, { color: colors.text }]} numberOfLines={2}>{toTitleCase(item.title)}</Text>
              <Text style={[styles.companyText, { color: colors.textSecondary }]} numberOfLines={1}>{item.company?.name || item.company}</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-sharp" size={12} color={colors.textSecondary} />
                <Text style={[styles.locationText, { color: colors.textSecondary }]} numberOfLines={1}>{getTranslatedCityName(item.location)}</Text>
              </View>
              <View style={styles.salaryRow}>
                <Text style={[styles.salaryText, { color: colors.text }]}>{formatSalaryDisplay(item)} / {salaryPeriodText}</Text>
              </View>
              {/* 🔥 申请状态显示 - 仅当 Candidate 已申请此职位时显示 */}
              {statusConfig && applicationStatus && (
                <View style={[styles.applicationStatusRow, { backgroundColor: statusConfig.backgroundColor }]}>
                  <Ionicons name={statusConfig.icon as any} size={12} color={statusConfig.color} />
                  <Text style={[styles.applicationStatusLabel, { color: statusConfig.color }]}>
                    {getStatusLabel(applicationStatus, language)}
                  </Text>
                </View>
              )}
            </View>
          )
        )}
      </TouchableOpacity>
    );
  };

  return (
    <GradientBackground style={styles.container}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      <Animated.View
        style={[
          styles.animatedHeader,
          {
            transform: [{ translateY: headerTranslateY }],
            zIndex: 100,
            backgroundColor: isDark ? colors.gradientTop : '#fff',
          }
        ]}
      >
        {renderHeader()}
      </Animated.View>

      {/* 瀑布流布局 */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{
          paddingTop: headerHeight,
          paddingHorizontal: HORIZONTAL_PADDING,
          paddingBottom: 20,
        }}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={primaryColor} />
        }
      >
        <View style={styles.waterfallContainer}>
          {/* 左列 */}
          <View style={styles.waterfallColumn}>
            {leftColumn.map((item) => renderJobCard(item))}
          </View>
          {/* 右列 */}
          <View style={styles.waterfallColumn}>
            {rightColumn.map((item) => renderJobCard(item))}
          </View>
        </View>
      </ScrollView>

      <FilterDrawer
        visible={isFilterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        onApply={(appliedFilters) => {
            console.log("Applied Filters", appliedFilters);
            // Apply video filter (四选一：all, job_offers, candidate_videos, favorites_only)
            setFilters(prev => ({
              ...prev,
              videoFilter: appliedFilters.videoFilter,
            }));
            setFilterModalVisible(false);
        }}
      />

      {/* 登录提示模态框 */}
      <LoginPromptModal
        visible={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        message={loginModalMessage}
      />
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // --- Header Styles ---
  animatedHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 3,
  },
  // 首页特有的搜索栏和筛选栏样式
  searchBarContainer: {
    marginBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 25,
    paddingHorizontal: 14,
    height: 42,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 15,
    color: '#333',
    height: '100%',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: FILTER_ROW_GAP,
    zIndex: 200,
  },
  dropdownContainer: {
    flexDirection: 'row',
    flex: 1,
    gap: FILTER_ROW_GAP,
    maxWidth: MAX_DROPDOWN_AREA_WIDTH,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
    backgroundColor: '#fff',
  },
  dropdownText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  filterIconBtn: {
    width: FILTER_BUTTON_SIZE,
    height: FILTER_BUTTON_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 998,
  },
  dropdownContent: {
    position: 'absolute',
    top: 160, // 下移 20px (原来是 140)
    left: 16,
    right: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 999,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  dropdownItemText: {
    fontSize: 15,
    color: '#333',
    flex: 1,
  },
  dropdownItemTextActive: {
    fontSize: 15,
    color: '#007AFF',
    fontWeight: '600',
    flex: 1,
  },
  locationSearchInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  locationGroupHeader: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: '#f5f5f5',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  locationGroupTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // --- List & Card Styles ---
  waterfallContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  waterfallColumn: {
    width: COLUMN_WIDTH,
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  cardContainer: {
    width: COLUMN_WIDTH,
    borderRadius: CARD_BORDER_RADIUS,
    overflow: 'hidden',
  },
  videoTypeLabel: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    zIndex: 10,
  },
  videoTypeLabelText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#3d3d3d',
  },
  imageWrapper: {
    width: '100%',
    // height 现在由 calculateVideoHeight 动态计算
    borderTopLeftRadius: CARD_BORDER_RADIUS, // 顶部左圆角
    borderTopRightRadius: CARD_BORDER_RADIUS, // 顶部右圆角
    borderBottomLeftRadius: 0, // 底部左圆角取消
    borderBottomRightRadius: 0, // 底部右圆角取消
    overflow: 'hidden',
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  cardImageContain: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  cardVideo: {
    width: '100%',
    height: '100%',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  playIconContainer: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  heartBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    zIndex: 3,
    padding: 4,
  },
  bookmarkBtn: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    zIndex: 3,
    padding: 4,
  },
  muteBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 3,
  },
  muteBtnContainer: {
    width: 32,
    height: 32,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    gap: 2,
    paddingHorizontal: 6,
    paddingTop: 8,
    paddingBottom: 8,
  },
  jobTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    lineHeight: 18,
  },
  companyText: {
    fontSize: 12,
    color: '#666',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
  },
  locationText: {
    fontSize: 11,
    color: '#888',
  },
  salaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  salaryText: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '700',
  },
  applicationStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    gap: 4,
  },
  applicationStatusLabel: {
    fontSize: 11,
    fontWeight: '600',
  },

  // --- Drawer Styles ---
  drawerContainer: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  drawerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  drawerCloseBtn: {
    padding: 4,
  },
  resetText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  drawerBody: {
    flex: 1,
    paddingHorizontal: 20,
  },
  filterSection: {
    marginTop: 24,
    marginBottom: 8,
  },
  filterSectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
    color: '#000',
  },
  videoFilterContainer: {
    gap: 12,
  },
  videoFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  videoFilterButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  videoFilterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  videoFilterTextActive: {
    color: '#FFFFFF',
  },
  filterSubSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 12,
    color: '#333',
  },
  filterSubText: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
    lineHeight: 18,
  },
  pillContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  favoritesToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FF6B6B',
    backgroundColor: '#FFF5F5',
    gap: 10,
  },
  favoritesToggleActive: {
    backgroundColor: '#FF6B6B',
    borderColor: '#FF6B6B',
  },
  favoritesToggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6B6B',
  },
  favoritesToggleTextActive: {
    color: '#FFFFFF',
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#fff',
  },
  pillSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  pillText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  pillTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  salaryInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  salaryPrefix: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginRight: 8,
  },
  salaryInput: {
    flex: 1,
    fontSize: 16,
    color: '#000',
    padding: 0,
  },
  addItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  addItemInput: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: '#fff',
  },
  addItemBtn: {
    padding: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 16,
  },
  drawerFooter: {
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  // 🔥 视频内容卡片样式
  ownerRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 4,
    marginBottom: 6,
  },
  ownerRoleText: {
    fontSize: 10,
    fontWeight: '600',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
    marginBottom: 8, // 加大与卡片底部底边的距离
  },
  tagChip: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagChipText: {
    fontSize: 10, // 减小标签字体
    color: '#666',
  },
});
