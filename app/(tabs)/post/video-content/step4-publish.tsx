import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useTranslation } from '@/src/i18n';
import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

const { width } = Dimensions.get('window');

export default function VideoContentStep4Screen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const backgroundColor = useThemeColor({}, 'background');
  const { videoContentFormData, resetVideoContentFormData } = usePostStore();
  const { user, sessionToken } = useAuthStore();
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const publishedFeedIdRef = useRef<string | null>(null);

  useEffect(() => {
    handlePublish();
  }, []);

  const handlePublish = async () => {
    setIsPublishing(true);
    setError(null);

    try {
      // Build metadata based on video type
      const metadata: Record<string, any> = {};
      const videoType = videoContentFormData.videoType || 'my_skill';

      if (videoType === 'my_skill') {
        // My Skill 专用字段
        if (videoContentFormData.skillCategory) metadata.skillCategory = videoContentFormData.skillCategory;
        if (videoContentFormData.skillLevel) metadata.skillLevel = videoContentFormData.skillLevel;
        if (videoContentFormData.yearsOfExperience) metadata.yearsOfExperience = videoContentFormData.yearsOfExperience;
        if (videoContentFormData.workPreference) metadata.workPreference = videoContentFormData.workPreference;
        if (videoContentFormData.preferredJobTypes) metadata.preferredJobTypes = videoContentFormData.preferredJobTypes;
        if (videoContentFormData.expectedSalaryMin) metadata.expectedSalaryMin = videoContentFormData.expectedSalaryMin;
        if (videoContentFormData.expectedSalaryMax) metadata.expectedSalaryMax = videoContentFormData.expectedSalaryMax;
        if (videoContentFormData.salaryCurrency) metadata.salaryCurrency = videoContentFormData.salaryCurrency;
        if (videoContentFormData.availableFrom) metadata.availableFrom = videoContentFormData.availableFrom;
        if (videoContentFormData.workExperience) metadata.workExperience = videoContentFormData.workExperience;
        if (videoContentFormData.education) metadata.education = videoContentFormData.education;
        if (videoContentFormData.location) metadata.location = videoContentFormData.location;
      } else if (videoType === 'my_company') {
        // My Company 专用字段
        if (videoContentFormData.companyName) metadata.companyName = videoContentFormData.companyName;
        if (videoContentFormData.companyLogo) metadata.companyLogo = videoContentFormData.companyLogo;
        if (videoContentFormData.industry) metadata.industry = videoContentFormData.industry;
        if (videoContentFormData.companySize) metadata.companySize = videoContentFormData.companySize;
        if (videoContentFormData.companyWebsite) metadata.companyWebsite = videoContentFormData.companyWebsite;
        if (videoContentFormData.location) metadata.location = videoContentFormData.location;
      }

      // Call Feed API to publish video content
      const feedData = {
        title: videoContentFormData.title,
        description: videoContentFormData.description,
        category: videoContentFormData.category,
        tags: videoContentFormData.tags || [],
        videoUrl: videoContentFormData.videoUrl,
        thumbnailUrl: videoContentFormData.thumbnailUrl,
        ownerRole: videoContentFormData.ownerRole || 'candidate',
        videoType,
        aspectRatio: videoContentFormData.aspectRatio,
        duration: videoContentFormData.duration,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      };

      console.log('📤 Publishing video content:', feedData);

      const response = await fetch(buildApiUrl(API_ENDPOINTS.feed.create), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://jobumi.com',
          ...(sessionToken && { 'Authorization': `Bearer ${sessionToken}` }),
        },
        body: JSON.stringify(feedData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to publish: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      console.log('✅ Published successfully:', result);
      publishedFeedIdRef.current = result.id || result.data?.id;

      setIsPublished(true);
    } catch (err: any) {
      console.error('❌ Publish error:', err);
      setError(err.message || 'Failed to publish video');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDone = () => {
    resetVideoContentFormData();
    router.replace('/(tabs)/post' as any);
  };

  const handleRetry = () => {
    handlePublish();
  };

  const handleViewVideo = () => {
    // Navigate to home with the published feed ID to show fullscreen
    const feedId = publishedFeedIdRef.current;
    resetVideoContentFormData();
    if (feedId) {
      // Navigate to home with parameter to open fullscreen for this feed item
      router.replace({
        pathname: '/(tabs)/home' as any,
        params: { openFeedId: feedId },
      });
    } else {
      router.replace('/(tabs)/home' as any);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
      <View style={styles.content}>
        {isPublishing ? (
          <View style={styles.statusContainer}>
            <ActivityIndicator size="large" color="#0047AB" />
            <Text style={styles.statusTitle}>Publishing...</Text>
            <Text style={styles.statusDescription}>Your video is being published. This may take a moment.</Text>
          </View>
        ) : isPublished ? (
          <View style={styles.statusContainer}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={80} color="#4CAF50" />
            </View>
            <Text style={styles.statusTitle}>Published!</Text>
            <Text style={styles.statusDescription}>Your video "{videoContentFormData.title}" has been published successfully.</Text>
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.secondaryButton} onPress={handleDone}>
                <Text style={styles.secondaryButtonText}>Create Another</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryButton} onPress={handleViewVideo}>
                <Text style={styles.primaryButtonText}>View Video</Text>
                <Ionicons name="arrow-forward" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>
        ) : error ? (
          <View style={styles.statusContainer}>
            <View style={styles.errorIcon}>
              <Ionicons name="close-circle" size={80} color="#F44336" />
            </View>
            <Text style={styles.statusTitle}>Publishing Failed</Text>
            <Text style={styles.statusDescription}>{error}</Text>
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.secondaryButton} onPress={handleDone}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryButton} onPress={handleRetry}>
                <Ionicons name="refresh" size={20} color="#FFF" />
                <Text style={styles.primaryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  statusContainer: { alignItems: 'center' },
  successIcon: { marginBottom: 24 },
  errorIcon: { marginBottom: 24 },
  statusTitle: { fontSize: 24, fontWeight: '700', color: '#333', marginBottom: 12, textAlign: 'center' },
  statusDescription: { fontSize: 16, color: '#666', textAlign: 'center', lineHeight: 24, marginBottom: 32 },
  actionButtons: { flexDirection: 'row', gap: 12 },
  primaryButton: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#0047AB', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 8 },
  primaryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  secondaryButton: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 8, borderWidth: 1, borderColor: '#0047AB' },
  secondaryButtonText: { color: '#0047AB', fontSize: 16, fontWeight: '600' },
});

