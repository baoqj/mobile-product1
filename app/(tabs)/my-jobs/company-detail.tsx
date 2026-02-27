/**
 * My Company Detail Page (within My Offers tab)
 * Shows company video preview with Edit button for owner
 * Navigation stays within my-jobs tab scope
 */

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
  companyId?: string;
  companyName?: string;
  companyLogo?: string;
  industry?: string;
  companySize?: string;
  companyWebsite?: string;
  location?: string;
  metadata?: {
    companyName?: string;
    industry?: string;
    location?: string;
  };
}

export default function MyCompanyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { isMuted } = useVideoStore();

  // Fetch company data
  useEffect(() => {
    const fetchCompany = async () => {
      try {
        console.log('📥 [MY-COMPANY-DETAIL] Fetching company:', id);
        const url = `${API_BASE_URL}/api/v1/feed/${id}`;
        const response = await fetch(url);
        if (response.ok) {
          const result = await response.json();
          const data = result.data || result;
          console.log('📥 [MY-COMPANY-DETAIL] Got company data:', data?.title);
          setCompany(data);
        } else {
          console.error('📥 [MY-COMPANY-DETAIL] Failed to fetch:', response.status);
        }
      } catch (error) {
        console.error('Error fetching company:', error);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchCompany();
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        videoRef.current?.pauseAsync();
      };
    }, [])
  );

  // Handle Edit button - navigate to edit page within my-jobs tab
  const handleEdit = () => {
    router.push({
      pathname: '/(tabs)/my-jobs/edit-company',
      params: { videoId: id },
    } as any);
  };

  // Handle Delete button - show confirmation
  const handleDeletePress = () => {
    setShowDeleteConfirm(true);
  };

  // Handle confirm delete - delete from D1 and R2
  const handleConfirmDelete = async () => {
    if (!company) return;

    setIsDeleting(true);
    try {
      console.log('🗑️ [MY-COMPANY-DETAIL] Deleting company:', company.id);

      // Get auth token
      const token = useAuthStore.getState().sessionToken;
      if (!token) {
        console.error('🗑️ [MY-COMPANY-DETAIL] No auth token');
        setIsDeleting(false);
        return;
      }

      // Delete from D1 database (Feed record)
      const deleteUrl = `${API_BASE_URL}/api/v1/feed/${company.id}`;
      const deleteResponse = await fetch(deleteUrl, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://jobumi.com',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      });

      if (!deleteResponse.ok) {
        throw new Error('Failed to delete company');
      }

      console.log('✅ [MY-COMPANY-DETAIL] Company deleted successfully');

      // Close modal
      setShowDeleteConfirm(false);

      // Show success message
      alert(t('company.deleted'));

      // Navigate back to My Company list
      router.replace('/(tabs)/my-jobs?tab=company' as any);

    } catch (error) {
      console.error('🗑️ [MY-COMPANY-DETAIL] Delete error:', error);
      alert(t('company.deleteError'));
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle back - return to My Company list in my-jobs
  const handleBack = () => {
    router.back();
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('company.company')}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </View>
    );
  }

  if (!company) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('company.company')}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={{ color: colors.text }}>{t('common.notFound')}</Text>
        </View>
      </View>
    );
  }

  const aspectRatio = company.aspectRatio || 0.5625;
  const videoHeight = width * (1 / aspectRatio);
  const companyDisplayName = company.companyName || company.metadata?.companyName || company.title || t('company.company');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header with company name */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {companyDisplayName}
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

        {/* Company Info with Logo */}
        <View style={styles.companySection}>
          {company.companyLogo ? (
            <Image source={{ uri: company.companyLogo }} style={styles.companyLogo} />
          ) : (
            <View style={[styles.logoPlaceholder, { backgroundColor: colors.tint }]}>
              <Text style={styles.logoText}>
                {companyDisplayName[0].toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.companyInfo}>
            <Text style={[styles.companyName, { color: colors.text }]}>
              {companyDisplayName}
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
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('company.about')}</Text>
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

        {/* Action Buttons - Edit and Delete */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.tint }]}
            onPress={handleEdit}
          >
            <Ionicons name="pencil-outline" size={20} color="#fff" />
            <Text style={styles.actionButtonText}>{t('common.edit')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#FF3B30' }]}
            onPress={handleDeletePress}
          >
            <Ionicons name="trash-outline" size={20} color="#fff" />
            <Text style={styles.actionButtonText}>{t('common.delete')}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={[styles.modalIcon, { backgroundColor: '#FF3B3020' }]}>
              <Ionicons name="trash-outline" size={32} color="#FF3B30" />
            </View>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('company.deleteConfirmTitle')}</Text>
            <Text style={[styles.modalMessage, { color: colors.textSecondary }]}>
              {t('company.deleteConfirmMessage')}
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton, { borderColor: colors.border }]}
                onPress={() => setShowDeleteConfirm(false)}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalDeleteButton, { backgroundColor: '#FF3B30' }]}
                onPress={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.modalDeleteText}>{t('common.delete')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600', flex: 1, textAlign: 'center' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
  // Action buttons at bottom of content
  actionButtonsContainer: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  actionButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 12, gap: 8 },
  actionButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  // Delete confirmation modal
  modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', borderRadius: 16, padding: 24, alignItems: 'center' },
  modalIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  modalMessage: { fontSize: 14, textAlign: 'center', marginBottom: 24 },
  modalButtons: { flexDirection: 'row', width: '100%', gap: 12 },
  modalButton: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  modalCancelButton: { borderWidth: 1 },
  modalCancelText: { fontSize: 16, fontWeight: '600' },
  modalDeleteButton: {},
  modalDeleteText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

