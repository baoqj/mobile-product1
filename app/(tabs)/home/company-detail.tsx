import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeStore } from '@/src/store/theme-store';
import { useVideoStore } from '@/src/store/video-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useTranslation } from '@/src/i18n';
import Colors from '@/constants/Colors';
import { API_BASE_URL } from '@/src/config/api';

const { width } = Dimensions.get('window');

interface CompanyData {
  id: string;
  title: string;
  description: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  videoUrl: string;
  thumbnailUrl: string;
  tags: string[];
  aspectRatio: number;
  duration: number;
  viewsCount: number;
  likesCount: number;
  createdAt: number;
  // 公司相关
  companyId?: string;
  companyName?: string;
  companyLogo?: string;
  industry?: string;
  companySize?: string;
  companyWebsite?: string;
  location?: string;
  // 兼容旧的 metadata 格式
  metadata?: {
    companyName?: string;
    industry?: string;
    location?: string;
  };
}

export default function CompanyDetailScreen() {
  const { companyId } = useLocalSearchParams<{ companyId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isDark } = useThemeStore();
  const { user } = useAuthStore();
  const colors = isDark ? Colors.dark : Colors.light;
  const videoRef = useRef<Video>(null);

  const [company, setCompany] = useState<CompanyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const { isMuted } = useVideoStore();

  // Check if current user is the owner of this company video
  const isOwner = user && company && user.id === company.userId;

  // Fetch company data
  useEffect(() => {
    const fetchCompany = async () => {
      try {
        console.log('📥 [COMPANY-DETAIL] Fetching company:', companyId);
        const url = `${API_BASE_URL}/api/v1/feed/${companyId}`;
        console.log('📥 [COMPANY-DETAIL] API URL:', url);
        const response = await fetch(url);
        if (response.ok) {
          const result = await response.json();
          // API returns { success: true, data: {...} } format
          const data = result.data || result;
          console.log('📥 [COMPANY-DETAIL] Got company data:', data?.title);
          setCompany(data);
        } else {
          console.error('📥 [COMPANY-DETAIL] Failed to fetch company:', response.status);
        }
      } catch (error) {
        console.error('Error fetching company:', error);
      } finally {
        setLoading(false);
      }
    };
    if (companyId) fetchCompany();
  }, [companyId]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        videoRef.current?.pauseAsync();
      };
    }, [])
  );

  const handleViewJobs = () => {
    // Navigate to jobs filtered by this company
    if (company?.companyId) {
      router.push({
        pathname: '/(tabs)/home',
        params: { companyId: company.companyId },
      } as any);
    }
  };

  // Handle Edit button - navigate to My Company video edit page
  const handleEdit = () => {
    router.push({
      pathname: '/(tabs)/home/edit-company-video',
      params: { videoId: companyId },
    } as any);
  };

  // Handle Visit Company button - navigate to recruiter's public profile
  const handleVisitCompany = () => {
    if (company?.userId) {
      router.push({
        pathname: '/(tabs)/home/recruiter-profile',
        params: { recruiterId: company.userId },
      } as any);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  if (!company) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Company not found</Text>
      </View>
    );
  }

  const aspectRatio = company.aspectRatio || 0.5625;
  const videoHeight = width * (1 / aspectRatio);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {company.companyName || company.metadata?.companyName || company.title || t('company.company')}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Video Player */}
        <View style={[styles.videoContainer, { height: Math.min(videoHeight, 400) }]}>
          <Video
            ref={videoRef}
            source={{ uri: company.videoUrl }}
            style={styles.video}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={isPlaying}
            isMuted={isMuted}
            isLooping
            posterSource={{ uri: company.thumbnailUrl }}
            usePoster
          />
          <TouchableOpacity style={styles.playOverlay} onPress={() => setIsPlaying(!isPlaying)}>
            {!isPlaying && <Ionicons name="play-circle" size={64} color="rgba(255,255,255,0.9)" />}
          </TouchableOpacity>
        </View>
        {/* Company Info */}
        <View style={styles.companySection}>
          {company.companyLogo ? (
            <Image source={{ uri: company.companyLogo }} style={styles.companyLogo} />
          ) : (
            <View style={[styles.logoPlaceholder, { backgroundColor: colors.tint }]}>
              <Text style={styles.logoText}>
                {(company.companyName || company.metadata?.companyName || company.userName || 'C')[0].toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.companyInfo}>
            <Text style={[styles.companyName, { color: colors.text }]}>
              {company.companyName || company.metadata?.companyName || company.userName}
            </Text>
            <Text style={[styles.videoTitle, { color: colors.text }]}>{company.title}</Text>
          </View>
        </View>

        {/* Industry & Size */}
        {(company.industry || company.metadata?.industry || company.companySize) && (
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Ionicons name="business-outline" size={18} color={colors.tint} />
              <Text style={[styles.infoText, { color: colors.text }]}>
                {company.industry || company.metadata?.industry}
                {company.companySize && ` • ${company.companySize}`}
              </Text>
            </View>
          </View>
        )}

        {/* Tags */}
        {company.tags && company.tags.length > 0 && (
          <View style={styles.tagsSection}>
            <View style={styles.tagsContainer}>
              {company.tags.map((tag, index) => (
                <View key={index} style={[styles.tag, { backgroundColor: colors.tint + '20' }]}>
                  <Text style={[styles.tagText, { color: colors.tint }]}>{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Description */}
        {company.description && (
          <View style={styles.descriptionSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>About</Text>
            <Text style={[styles.descriptionText, { color: colors.text }]}>{company.description}</Text>
          </View>
        )}

        {/* Location */}
        {(company.location || company.metadata?.location) && (
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={18} color={colors.tint} />
            <Text style={[styles.infoText, { color: colors.text }]}>
              {company.location || company.metadata?.location}
            </Text>
          </View>
        )}

        {/* Website */}
        {company.companyWebsite && (
          <View style={styles.infoRow}>
            <Ionicons name="globe-outline" size={18} color={colors.tint} />
            <Text style={[styles.infoText, { color: colors.tint }]}>{company.companyWebsite}</Text>
          </View>
        )}

        {/* Stats */}
        <View style={styles.statsSection}>
          <View style={styles.statItem}>
            <Ionicons name="eye-outline" size={20} color={colors.text} />
            <Text style={[styles.statText, { color: colors.text }]}>{company.viewsCount || 0}</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="heart-outline" size={20} color={colors.text} />
            <Text style={[styles.statText, { color: colors.text }]}>{company.likesCount || 0}</Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Button - Edit for owner, Visit Company for non-owner */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16, backgroundColor: isDark ? 'rgba(0,0,0,0.95)' : 'rgba(255,255,255,0.95)' }]}>
        {isOwner ? (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.tint }]}
            onPress={handleEdit}
          >
            <Ionicons name="pencil-outline" size={20} color="#fff" />
            <Text style={styles.actionButtonText}>{t('common.edit')}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#4CAF50' }]}
            onPress={handleVisitCompany}
          >
            <Ionicons name="business-outline" size={20} color="#fff" />
            <Text style={styles.actionButtonText}>{t('company.visitCompany')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600' },
  content: { flex: 1 },
  videoContainer: { width: '100%', backgroundColor: '#000' },
  video: { flex: 1 },
  playOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  companySection: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  companyLogo: { width: 60, height: 60, borderRadius: 12, backgroundColor: '#E0E0E0' },
  logoPlaceholder: { width: 60, height: 60, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  logoText: { fontSize: 24, fontWeight: '700', color: '#fff' },
  companyInfo: { flex: 1 },
  companyName: { fontSize: 18, fontWeight: '700' },
  videoTitle: { fontSize: 14, marginTop: 4, opacity: 0.7 },
  infoSection: { paddingHorizontal: 16, paddingVertical: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  infoText: { fontSize: 14 },
  tagsSection: { paddingHorizontal: 16, paddingVertical: 12 },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  tagText: { fontSize: 14 },
  descriptionSection: { paddingHorizontal: 16, paddingVertical: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  descriptionText: { fontSize: 14, lineHeight: 22, opacity: 0.8 },
  statsSection: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 24 },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statText: { fontSize: 14 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 16, paddingTop: 12 },
  actionButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 12, gap: 8 },
  actionButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

