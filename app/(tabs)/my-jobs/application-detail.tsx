/**
 * Application Detail Screen
 * 申请详情页面 - 显示候选人申请的详细信息
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { useApplicationStore } from '@/src/store/application-store';
import { useAuthStore } from '@/src/store/auth-store';
import {
  APPLICATION_STATUS_CONFIG,
  getStatusLabel,
  getAvailableTransitions,
} from '@/src/types/application';

export default function ApplicationDetailScreen() {
  const { applicationId } = useLocalSearchParams<{ applicationId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language } = useTranslation();
  const { user } = useAuthStore();

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const borderColor = useThemeColor({}, 'border');
  const primaryColor = useThemeColor({}, 'tint');

  // Application store
  const { myApplications, withdrawApplication, isUpdating, refreshApplications } = useApplicationStore();

  // Find application by ID
  const application = myApplications.find(app => app.id === applicationId);

  // Refresh on focus
  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        refreshApplications();
      }
    }, [user?.id, refreshApplications])
  );

  // Handle withdraw application
  const handleWithdraw = () => {
    if (!application) return;

    Alert.alert(
      'Withdraw Application',
      'Are you sure you want to withdraw this application? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: async () => {
            try {
              await withdrawApplication(application.id);
              Alert.alert('Success', 'Application withdrawn successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to withdraw application');
            }
          },
        },
      ]
    );
  };

  // Handle view job - navigate within my-jobs stack to preserve back navigation
  const handleViewJob = () => {
    if (application?.jobId) {
      router.push({
        pathname: '/(tabs)/my-jobs/job-detail',
        params: { jobId: application.jobId, from: 'application-detail' },
      } as any);
    }
  };

  // Handle view resume
  const handleViewResume = () => {
    if (application) {
      router.push(`/(tabs)/my-jobs/view-resume?applicationId=${application.id}` as any);
    }
  };

  if (!application) {
    return (
      <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: textColor }]}>Application Details</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.centerContent}>
          <Text style={[styles.errorText, { color: mutedColor }]}>Application not found</Text>
        </View>
      </View>
    );
  }

  const statusConfig = APPLICATION_STATUS_CONFIG[application.status];
  const canWithdraw = getAvailableTransitions(application.status, 'candidate').includes('withdrawn');

  return (
    <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: borderColor }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>Application Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Status Card */}
        <View style={[styles.card, { backgroundColor: cardColor }]}>
          <View style={styles.statusSection}>
            <View style={[styles.statusBadge, { backgroundColor: statusConfig?.backgroundColor }]}>
              <Ionicons
                name={statusConfig?.icon as any || 'ellipse-outline'}
                size={24}
                color={statusConfig?.color}
              />
              <Text style={[styles.statusText, { color: statusConfig?.color }]}>
                {getStatusLabel(application.status, language)}
              </Text>
            </View>
            <Text style={[styles.statusDate, { color: mutedColor }]}>
              Applied on {new Date(application.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>

        {/* Job Info Card */}
        <View style={[styles.card, { backgroundColor: cardColor }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>Job Information</Text>
          <View style={styles.infoRow}>
            <Ionicons name="briefcase-outline" size={20} color={mutedColor} />
            <Text style={[styles.infoText, { color: textColor }]}>
              {application.jobTitle || 'Job Position'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="business-outline" size={20} color={mutedColor} />
            <Text style={[styles.infoText, { color: textColor }]}>
              {application.companyName || 'Company'}
            </Text>
          </View>
          {application.jobLocation && (
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={20} color={mutedColor} />
              <Text style={[styles.infoText, { color: textColor }]}>{application.jobLocation}</Text>
            </View>
          )}
          <TouchableOpacity style={[styles.viewJobBtn, { borderColor: primaryColor }]} onPress={handleViewJob}>
            <Text style={[styles.viewJobBtnText, { color: primaryColor }]}>View Job Details</Text>
            <Ionicons name="arrow-forward" size={16} color={primaryColor} />
          </TouchableOpacity>
        </View>

        {/* Resume Card */}
        <View style={[styles.card, { backgroundColor: cardColor }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>Submitted Resume</Text>
          <View style={styles.infoRow}>
            <Ionicons name="document-text-outline" size={20} color={mutedColor} />
            <Text style={[styles.infoText, { color: textColor }]}>
              View the resume you submitted with this application
            </Text>
          </View>
          <TouchableOpacity style={[styles.viewJobBtn, { borderColor: primaryColor }]} onPress={handleViewResume}>
            <Text style={[styles.viewJobBtnText, { color: primaryColor }]}>View Resume</Text>
            <Ionicons name="arrow-forward" size={16} color={primaryColor} />
          </TouchableOpacity>
        </View>

        {/* Timeline Card */}
        <View style={[styles.card, { backgroundColor: cardColor }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>Application Timeline</Text>
          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, { backgroundColor: statusConfig?.color }]} />
            <View style={styles.timelineContent}>
              <Text style={[styles.timelineTitle, { color: textColor }]}>
                {getStatusLabel(application.status, language)}
              </Text>
              <Text style={[styles.timelineDate, { color: mutedColor }]}>
                {new Date(application.updatedAt).toLocaleString()}
              </Text>
            </View>
          </View>
          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, { backgroundColor: '#2196F3' }]} />
            <View style={styles.timelineContent}>
              <Text style={[styles.timelineTitle, { color: textColor }]}>Application Submitted</Text>
              <Text style={[styles.timelineDate, { color: mutedColor }]}>
                {new Date(application.createdAt).toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {/* Recruiter Viewed Badge */}
        {application.seenByRecruiter && (
          <View style={[styles.card, { backgroundColor: cardColor }]}>
            <View style={styles.viewedBadge}>
              <Ionicons name="eye" size={20} color="#4CAF50" />
              <Text style={[styles.viewedText, { color: '#4CAF50' }]}>
                Viewed by Recruiter
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Actions */}
      {canWithdraw && (
        <View style={[styles.bottomActions, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
          <TouchableOpacity
            style={[styles.withdrawBtn, isUpdating && styles.disabledBtn]}
            onPress={handleWithdraw}
            disabled={isUpdating}
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="close-circle-outline" size={20} color="#fff" />
                <Text style={styles.withdrawBtnText}>Withdraw Application</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600' },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 100 },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 16 },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  statusSection: { alignItems: 'center' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
  },
  statusText: { fontSize: 18, fontWeight: '600' },
  statusDate: { fontSize: 14, marginTop: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  infoText: { fontSize: 15, flex: 1 },
  viewJobBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  viewJobBtnText: { fontSize: 14, fontWeight: '500' },
  timelineItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 4, marginRight: 12 },
  timelineContent: { flex: 1 },
  timelineTitle: { fontSize: 15, fontWeight: '500' },
  timelineDate: { fontSize: 13, marginTop: 2 },
  viewedBadge: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  viewedText: { fontSize: 15, fontWeight: '500' },
  bottomActions: { padding: 16, borderTopWidth: 1 },
  withdrawBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F44336',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  withdrawBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  disabledBtn: { opacity: 0.6 },
});

