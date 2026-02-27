/**
 * Job Detail Screen (inside my-jobs tab)
 * 用于在 my-jobs tab 内部显示职位详情，保持导航栈正确
 * This is a wrapper around the home job detail, but stays within my-jobs stack
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Video, ResizeMode } from 'expo-av';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useJobStore } from '@/src/store/job-store';
import { useThemeStore } from '@/src/store/theme-store';
import { useTranslation } from '@/src/i18n';
import Colors from '@/constants/Colors';
import { getJobById } from '@/src/services/api';

const STREAM_BASE_URL = 'https://customer-2cdfhbjy2vn7chf3.cloudflarestream.com';
const { width } = Dimensions.get('window');

export default function JobDetailInMyJobs() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;
  const { jobs } = useJobStore();

  const [job, setJob] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load job data
  useEffect(() => {
    const loadJob = async () => {
      try {
        setIsLoading(true);
        // Try to find in store first
        const jobFromStore = jobs.find((j: any) => j.id === jobId);
        if (jobFromStore) {
          setJob(jobFromStore);
          setIsLoading(false);
          return;
        }
        // Otherwise fetch from API
        const jobData = await getJobById(jobId);
        setJob(jobData);
      } catch (err: any) {
        setError(err.message || 'Failed to load job');
      } finally {
        setIsLoading(false);
      }
    };
    if (jobId) loadJob();
  }, [jobId, jobs]);

  // Pause video on blur
  useFocusEffect(
    useCallback(() => {
      return () => {};
    }, [])
  );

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

  const cleanSalaryText = (salary?: string) => {
    if (!salary) return '';
    return salary.replace(/\s*(per\s+)?(hour|month|year|week)\s*$/i, '').trim();
  };

  if (isLoading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ headerShown: true, headerTitle: t('job.details'), headerBackTitle: t('common.back') }} />
        <ActivityIndicator size="large" color={colors.tint} />
        <Text style={[styles.loadingText, { color: colors.text }]}>{t('common.loading')}</Text>
      </View>
    );
  }

  if (error || !job) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ headerShown: true, headerTitle: t('job.details'), headerBackTitle: t('common.back') }} />
        <MaterialIcons name="error-outline" size={48} color={colors.text} />
        <Text style={[styles.errorText, { color: colors.text }]}>{error || 'Job not found'}</Text>
        <TouchableOpacity style={[styles.retryButton, { backgroundColor: colors.tint }]} onPress={() => router.back()}>
          <Text style={styles.retryButtonText}>{t('common.back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Build video URL
  const videoUri = job.videoUid
    ? `${STREAM_BASE_URL}/${job.videoUid}/manifest/video.m3u8`
    : job.videoUrl || null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: true, headerTitle: t('job.details'), headerBackTitle: t('common.back') }} />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Video Section */}
        {videoUri && (
          <View style={styles.videoSection}>
            <Video
              source={{ uri: videoUri }}
              style={styles.video}
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay={false}
              useNativeControls
            />
          </View>
        )}

        {/* Company Header */}
        <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          {job.company?.logo ? (
            <Image source={{ uri: typeof job.company.logo === 'string' ? job.company.logo : '' }} style={styles.companyLogo} />
          ) : (
            <View style={[styles.logoPlaceholder, { backgroundColor: colors.tint }]}>
              <Text style={styles.logoText}>{typeof job.company === 'string' ? job.company[0] : job.company?.name?.[0] || 'C'}</Text>
            </View>
          )}
          <View style={styles.headerInfo}>
            <Text style={[styles.companyName, { color: colors.text }]}>{typeof job.company === 'string' ? job.company : job.company?.name}</Text>
            <Text style={[styles.jobTitle, { color: colors.textSecondary }]}>{job.title}</Text>
          </View>
        </View>

        {/* Job Info */}
        <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>📍 {t('job.location')}</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>{job.location}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>💼 {t('job.jobType')}</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>{job.employmentType || job.jobType || 'Full-time'}</Text>
          </View>
          {job.salary && (
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>💰 {t('job.salary')}</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>CAD {cleanSalaryText(job.salary)} {formatSalaryPeriod(job.salaryPeriod)}</Text>
            </View>
          )}
        </View>

        {/* Job Description */}
        <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('job.description')}</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>{job.description || 'No description available.'}</Text>
        </View>

        {/* Responsibilities */}
        {job.responsibilities && job.responsibilities.length > 0 && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Responsibilities</Text>
            {job.responsibilities.map((item: string, index: number) => (
              <View key={index} style={styles.listItem}>
                <Text style={[styles.bulletPoint, { color: colors.tint }]}>•</Text>
                <Text style={[styles.listItemText, { color: colors.textSecondary }]}>{item}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Requirements */}
        {job.requirements && job.requirements.length > 0 && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Requirements</Text>
            {job.requirements.map((item: string, index: number) => (
              <View key={index} style={styles.listItem}>
                <Text style={[styles.bulletPoint, { color: colors.tint }]}>•</Text>
                <Text style={[styles.listItemText, { color: colors.textSecondary }]}>{item}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Benefits */}
        {job.benefits && job.benefits.length > 0 && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Benefits</Text>
            {job.benefits.map((item: string, index: number) => (
              <View key={index} style={styles.listItem}>
                <Text style={[styles.bulletPoint, { color: colors.tint }]}>•</Text>
                <Text style={[styles.listItemText, { color: colors.textSecondary }]}>{item}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Skills */}
        {job.skills && job.skills.length > 0 && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('job.requiredSkills')}</Text>
            <View style={styles.skillsContainer}>
              {job.skills.map((skill: string, index: number) => (
                <View key={index} style={[styles.skillTag, { backgroundColor: isDark ? colors.cardAlt : '#E8F4FF' }]}>
                  <Text style={[styles.skillText, { color: colors.tint }]}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Experience */}
        {job.experience && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('job.experienceRequired')}</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>{job.experience}</Text>
          </View>
        )}

        {/* Company Description */}
        {job.company && typeof job.company === 'object' && job.company.description && (
          <View style={[styles.section, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('job.aboutCompany')}</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>{job.company.description}</Text>
          </View>
        )}

        {/* Spacer */}
        <View style={{ height: insets.bottom + 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14 },
  errorText: { fontSize: 16, marginTop: 12, textAlign: 'center', paddingHorizontal: 20 },
  retryButton: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  retryButtonText: { color: '#fff', fontWeight: '600' },
  videoSection: { width, height: 220, backgroundColor: '#000' },
  video: { width: '100%', height: '100%' },
  header: { flexDirection: 'row', padding: 16, borderBottomWidth: 1, gap: 12 },
  companyLogo: { width: 60, height: 60, borderRadius: 8 },
  logoPlaceholder: { width: 60, height: 60, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  logoText: { fontSize: 24, fontWeight: '700', color: '#fff' },
  headerInfo: { flex: 1, justifyContent: 'center' },
  companyName: { fontSize: 16, fontWeight: '600' },
  jobTitle: { fontSize: 14, marginTop: 4 },
  section: { padding: 16, borderBottomWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  description: { fontSize: 14, lineHeight: 22 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  infoLabel: { fontSize: 14 },
  infoValue: { fontSize: 14, fontWeight: '500' },
  listItem: { flexDirection: 'row', marginBottom: 8 },
  bulletPoint: { fontSize: 14, marginRight: 8 },
  listItemText: { flex: 1, fontSize: 14, lineHeight: 20 },
  skillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillTag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  skillText: { fontSize: 13, fontWeight: '500' },
});

