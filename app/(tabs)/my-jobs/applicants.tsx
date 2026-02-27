import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { useThemeStore } from '@/src/store/theme-store';
import { useTranslation } from '@/src/i18n';
import { useApplicationStore } from '@/src/store/application-store';
import {
  APPLICATION_STATUS_CONFIG,
  getStatusLabel,
} from '@/src/types/application';
import type { ApplicationWithDetails } from '@/src/services/application-api';

export default function ApplicantsScreen() {
  const params = useLocalSearchParams<{ offerId: string }>();
  const { offerId } = params;
  const router = useRouter();
  const { t, language } = useTranslation();
  const { isDark } = useThemeStore();

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const cardColor = useThemeColor({}, 'card');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = isDark ? '#333' : '#E5E5E5';

  // Application store
  const {
    receivedApplications,
    loadJobApplications,
    isLoading,
    error,
  } = useApplicationStore();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const applications = offerId ? receivedApplications[offerId] || [] : [];

  // Debug logging for applications
  useEffect(() => {
    console.log('📊 [APPLICANTS] State update:', {
      offerId,
      applicationsCount: applications.length,
      applications: applications.map(a => ({ id: a.id, status: a.status })),
      error,
      isLoading,
      receivedApplicationsKeys: Object.keys(receivedApplications),
    });
  }, [applications, error, isLoading, offerId, receivedApplications]);

  // Load applications on mount
  useEffect(() => {
    if (offerId) {
      console.log('📥 [APPLICANTS] Loading applications for job:', offerId);
      loadJobApplications(offerId);
    }
  }, [offerId, loadJobApplications]);

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    if (!offerId) return;
    setIsRefreshing(true);
    await loadJobApplications(offerId);
    setIsRefreshing(false);
  }, [offerId, loadJobApplications]);

  const handleApplicantPress = (applicantId: string) => {
    router.push(`/(tabs)/my-jobs/applicant-detail?applicantId=${applicantId}&offerId=${offerId}` as any);
  };

  // Format date and time for display
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const dateStr = date.toLocaleDateString();
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `${dateStr} ${timeStr}`;
  };

  const renderApplicant = ({ item }: { item: ApplicationWithDetails }) => {
    const statusConfig = APPLICATION_STATUS_CONFIG[item.status];
    const statusColor = statusConfig?.color || '#999';
    const statusBgColor = statusConfig?.backgroundColor || '#F5F5F5';
    const avatar = item.profileSnapshot?.avatar || item.profileSnapshot?.avatarUrl;
    const fullName = item.profileSnapshot?.name || item.profileSnapshot?.title || 'Unknown Applicant';

    return (
      <TouchableOpacity
        style={[styles.applicantCard, { backgroundColor: cardColor }]}
        onPress={() => handleApplicantPress(item.id)}
        activeOpacity={0.7}
      >
        {/* Avatar - show image or placeholder */}
        {avatar ? (
          <Image source={{ uri: avatar }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatarPlaceholder, { backgroundColor: isDark ? '#444' : '#E5E5E5' }]}>
            <Ionicons name="person" size={28} color={mutedColor} />
          </View>
        )}

        <View style={styles.applicantInfo}>
          {/* Full Name */}
          <Text style={[styles.name, { color: textColor }]} numberOfLines={1}>
            {fullName}
          </Text>
          {/* Date and Time */}
          <Text style={[styles.appliedDate, { color: mutedColor }]}>
            {formatDateTime(item.createdAt)}
          </Text>
          {/* Status Badge - display only, not clickable */}
          <View style={[styles.statusBadge, { backgroundColor: statusBgColor }]}>
            <Ionicons
              name={statusConfig?.icon as any || 'ellipse'}
              size={12}
              color={statusColor}
            />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {getStatusLabel(item.status, language)}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={24} color={mutedColor} />
      </TouchableOpacity>
    );
  };

  // Loading state
  if (isLoading && applications.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={primaryColor} />
          <Text style={[styles.loadingText, { color: mutedColor }]}>Loading applications...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      {/* Header with centered title */}
      <View style={[styles.subHeader, { backgroundColor, borderBottomColor: borderColor }]}>
        {/* Back button on the left */}
        <TouchableOpacity
          style={styles.backButtonRow}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={textColor} />
        </TouchableOpacity>

        {/* Centered title */}
        <Text style={[styles.headerTitle, { color: textColor }]} numberOfLines={1}>
          {t('applicants.title')} ({applications.length})
        </Text>

        {/* Right spacer to balance the layout */}
        <View style={styles.headerSpacer} />
      </View>

      {/* Error message */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <FlatList
        data={applications}
        renderItem={renderApplicant}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={primaryColor}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color={mutedColor} />
            <Text style={[styles.emptyText, { color: mutedColor }]}>
              {t('applicants.noApplicants')}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButtonRow: {
    width: 40,
    alignItems: 'flex-start',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  listContent: {
    padding: 16,
  },
  applicantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applicantInfo: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  appliedDate: {
    fontSize: 13,
    marginBottom: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  matchScoreContainer: {
    alignItems: 'center',
    marginRight: 12,
  },
  matchScore: {
    fontSize: 24,
    fontWeight: '700',
  },
  matchLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  errorContainer: {
    backgroundColor: '#FFEBEE',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
  },
  errorText: {
    color: '#C62828',
    fontSize: 14,
  },
});

