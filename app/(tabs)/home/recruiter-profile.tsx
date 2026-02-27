/**
 * Recruiter Public Profile Page
 * Shows recruiter's company info and their videos (My Company + Job Offers)
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  FlatList,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeStore } from '@/src/store/theme-store';
import { useTranslation } from '@/src/i18n';
import Colors from '@/constants/Colors';
import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';
import { getUserById } from '@/src/services/api';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

interface RecruiterData {
  id: string;
  name: string;
  avatar?: string;
  role: string;
  company?: string;
  companyName?: string;
  companyLogo?: string;
  industry?: string;
  companySize?: string;
  companyWebsite?: string;
  location?: string;
  title?: string;
}

interface VideoItem {
  id: string;
  title: string;
  description?: string;
  thumbnailUrl: string;
  videoType: string;
  viewsCount: number;
  likesCount: number;
  createdAt: number;
}

export default function RecruiterProfileScreen() {
  const { recruiterId } = useLocalSearchParams<{ recruiterId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;

  const [recruiter, setRecruiter] = useState<RecruiterData | null>(null);
  const [jobOffers, setJobOffers] = useState<VideoItem[]>([]);
  const [companyVideos, setCompanyVideos] = useState<VideoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'offers' | 'company'>('offers');

  // Fetch recruiter profile
  useEffect(() => {
    const fetchRecruiterData = async () => {
      if (!recruiterId) return;
      setIsLoading(true);
      try {
        // Fetch user profile
        const userData = await getUserById(recruiterId);
        if (userData) {
          setRecruiter({
            id: userData.id,
            name: userData.name || 'Unknown',
            avatar: userData.avatar || userData.image,
            role: userData.role || 'recruiter',
            company: userData.company?.name || userData.companyName,
            companyName: userData.company?.name || userData.companyName,
            companyLogo: userData.company?.logo || userData.companyLogo,
            industry: userData.company?.industry || userData.industry,
            companySize: userData.company?.size || userData.companySize,
            companyWebsite: userData.company?.website || userData.companyWebsite,
            location: userData.company?.location || userData.location,
            title: userData.title,
          });
        }

        // Fetch job offers
        const offersUrl = buildApiUrl(API_ENDPOINTS.feed.list) + `?userId=${recruiterId}&videoType=job_offer`;
        const offersRes = await fetch(offersUrl, { headers: { 'Origin': 'https://jobumi.com' } });
        if (offersRes.ok) {
          const offersData = await offersRes.json();
          if (offersData.success && Array.isArray(offersData.data)) {
            setJobOffers(offersData.data);
          }
        }

        // Fetch company videos
        const companyUrl = buildApiUrl(API_ENDPOINTS.feed.list) + `?userId=${recruiterId}&videoType=my_company`;
        const companyRes = await fetch(companyUrl, { headers: { 'Origin': 'https://jobumi.com' } });
        if (companyRes.ok) {
          const companyData = await companyRes.json();
          if (companyData.success && Array.isArray(companyData.data)) {
            setCompanyVideos(companyData.data);
          }
        }
      } catch (error) {
        console.error('Error fetching recruiter data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchRecruiterData();
  }, [recruiterId]);

  const handleVideoPress = (item: VideoItem) => {
    if (item.videoType === 'my_company') {
      router.push({ pathname: '/(tabs)/home/company-detail', params: { companyId: item.id } } as any);
    } else {
      router.push(`/(tabs)/home/${item.id}` as any);
    }
  };

  const renderVideoCard = ({ item }: { item: VideoItem }) => (
    <TouchableOpacity
      style={[styles.videoCard, { backgroundColor: colors.card }]}
      onPress={() => handleVideoPress(item)}
    >
      <Image source={{ uri: item.thumbnailUrl }} style={styles.thumbnail} />
      <View style={styles.cardContent}>
        <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>{item.title}</Text>
        <View style={styles.cardStats}>
          <View style={styles.statRow}>
            <Ionicons name="eye-outline" size={12} color={colors.textSecondary} />
            <Text style={[styles.statText, { color: colors.textSecondary }]}>{item.viewsCount || 0}</Text>
          </View>
          <View style={styles.statRow}>
            <Ionicons name="heart-outline" size={12} color={colors.textSecondary} />
            <Text style={[styles.statText, { color: colors.textSecondary }]}>{item.likesCount || 0}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('company.recruiterProfile')}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </View>
    );
  }

  const currentVideos = activeTab === 'offers' ? jobOffers : companyVideos;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('company.recruiterProfile')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <View style={[styles.profileSection, { backgroundColor: colors.card }]}>
          <View style={[styles.avatar, { backgroundColor: colors.tint }]}>
            {recruiter?.avatar ? (
              <Image source={{ uri: recruiter.avatar }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{recruiter?.name?.charAt(0)?.toUpperCase() || 'R'}</Text>
            )}
          </View>
          <Text style={[styles.recruiterName, { color: colors.text }]}>{recruiter?.name}</Text>
          {recruiter?.title && (
            <Text style={[styles.recruiterTitle, { color: colors.textSecondary }]}>{recruiter.title}</Text>
          )}
          {recruiter?.companyName && (
            <View style={styles.companyRow}>
              {recruiter.companyLogo && (
                <Image source={{ uri: recruiter.companyLogo }} style={styles.companyLogoSmall} />
              )}
              <Text style={[styles.companyName, { color: colors.text }]}>{recruiter.companyName}</Text>
            </View>
          )}
          {recruiter?.industry && (
            <Text style={[styles.industryText, { color: colors.textSecondary }]}>{recruiter.industry}</Text>
          )}
          {recruiter?.location && (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
              <Text style={[styles.locationText, { color: colors.textSecondary }]}>{recruiter.location}</Text>
            </View>
          )}
        </View>

        {/* Tabs */}
        <View style={[styles.tabContainer, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'offers' && { borderBottomColor: colors.tint, borderBottomWidth: 2 }]}
            onPress={() => setActiveTab('offers')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'offers' ? colors.tint : colors.textSecondary }]}>
              {t('company.jobOffers')} ({jobOffers.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'company' && { borderBottomColor: colors.tint, borderBottomWidth: 2 }]}
            onPress={() => setActiveTab('company')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'company' ? colors.tint : colors.textSecondary }]}>
              {t('company.companyVideos')} ({companyVideos.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Videos Grid */}
        {currentVideos.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="videocam-off-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('company.noVideosYet')}</Text>
          </View>
        ) : (
          <View style={styles.videosGrid}>
            {currentVideos.map((item) => (
              <View key={item.id} style={styles.videoCardWrapper}>
                {renderVideoCard({ item })}
              </View>
            ))}
          </View>
        )}

        <View style={{ height: insets.bottom + 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { flex: 1 },
  profileSection: { alignItems: 'center', padding: 24, marginHorizontal: 16, marginTop: 16, borderRadius: 16 },
  avatar: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarImage: { width: 80, height: 80, borderRadius: 40 },
  avatarText: { fontSize: 32, fontWeight: '600', color: '#FFFFFF' },
  recruiterName: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  recruiterTitle: { fontSize: 14, marginBottom: 8 },
  companyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  companyLogoSmall: { width: 24, height: 24, borderRadius: 4 },
  companyName: { fontSize: 16, fontWeight: '600' },
  industryText: { fontSize: 14, marginBottom: 8 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationText: { fontSize: 13 },
  tabContainer: { flexDirection: 'row', marginHorizontal: 16, marginTop: 16, borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontSize: 14, fontWeight: '600' },
  emptyContainer: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 14, marginTop: 12 },
  videosGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, paddingTop: 16, gap: 16 },
  videoCardWrapper: { width: CARD_WIDTH },
  videoCard: { borderRadius: 12, overflow: 'hidden' },
  thumbnail: { width: '100%', aspectRatio: 9/16, backgroundColor: '#000' },
  cardContent: { padding: 10 },
  cardTitle: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  cardStats: { flexDirection: 'row', gap: 12 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { fontSize: 11 },
});
