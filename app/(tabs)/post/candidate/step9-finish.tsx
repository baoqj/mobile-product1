import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { usePostStore } from '@/src/store/post-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { Ionicons } from '@expo/vector-icons';
import { createCandidateProfile } from '@/src/services/api';

const TOTAL_STEPS = 8; // 移除 Questions 步骤
const CURRENT_STEP = 8;

export default function Step9FinishScreen() {
  const { resumeId } = useLocalSearchParams<{ resumeId: string }>();
  const { currentResume, updateResume, setCurrentResume, setPendingMyJobsTab, resumes } = useResumeStore();
  const { setHasUnsavedChanges, clearCandidateFormData } = usePostStore();
  const { user, sessionToken } = useAuthStore();
  const { t } = useTranslation();
  const [isSaving, setIsSaving] = useState(false);

  // Find the resume from store
  const resume = currentResume || resumes.find(r => r.id === resumeId);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');

  const handleSaveResume = async () => {
    if (isSaving) return;
    setIsSaving(true);

    try {
      if (resumeId && resume) {
        // Save with 'saved' status to local store
        updateResume(resumeId, {
          status: 'saved',
          currentStep: CURRENT_STEP,
          updatedAt: new Date().toISOString(),
        });

        // Save to backend API
        if (user?.id) {
          try {
            const profileData = {
              title: resume.title || 'My Resume',
              // Include position applied and file name
              positionApplied: resume.positionApplied || resume.title || '',
              fileName: resume.fileName || '',
              bio: resume.bio || resume.summary,
              skills: resume.skills || [],
              education: resume.education?.map(edu => ({
                institution: edu.school,
                degree: edu.degree,
                field: edu.field,
                startDate: edu.startDate,
                endDate: edu.endDate,
              })) || [],
              experience: resume.experience?.map(exp => ({
                company: exp.company,
                position: exp.title,
                description: exp.description,
                startDate: exp.startDate,
                endDate: exp.endDate,
              })) || [],
              languages: resume.languages || [],
              preferredLocation: resume.personalInfo?.location,
            };

            const backendProfile = await createCandidateProfile(
              user.id,
              profileData,
              sessionToken || undefined
            );
            console.log('✅ [SAVE] Resume saved to backend:', backendProfile.id);

            // 保存后端 profile ID 到本地 resume，用于之后申请职位
            updateResume(resumeId, {
              backendProfileId: backendProfile.id,
            });
          } catch (apiError) {
            console.warn('⚠️ [SAVE] Failed to save to backend, but local save succeeded:', apiError);
          }
        }
      }

      // Clear unsaved changes flag
      setHasUnsavedChanges(false);
      setCurrentResume(null);
      clearCandidateFormData();

      // Navigate to My Resumes tab
      setPendingMyJobsTab('resumes');
      router.replace('/(tabs)/my-jobs' as any);
    } catch (error) {
      console.error('❌ [SAVE] Failed to save resume:', error);
      Alert.alert('Error', 'Failed to save resume. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleViewResumes = () => {
    handleSaveResume();
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Progress */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, { backgroundColor: borderColor }]}>
          <View style={[styles.progressFill, { width: '100%', backgroundColor: primaryColor }]} />
        </View>
        <Text style={[styles.progressText, { color: textColor }]}>
          Step {CURRENT_STEP} / {TOTAL_STEPS}
        </Text>
      </View>

      {/* Success Content */}
      <View style={styles.content}>
        <View style={[styles.iconContainer, { backgroundColor: primaryColor + '20' }]}>
          <Ionicons name="checkmark-circle" size={80} color={primaryColor} />
        </View>
        
        <Text style={[styles.title, { color: textColor }]}>
          {t('cvSteps.finish')}
        </Text>
        
        <Text style={[styles.subtitle, { color: textColor, opacity: 0.6 }]}>
          Your resume has been created successfully! You can now apply to jobs with this resume.
        </Text>

        {/* Resume Summary */}
        <View style={[styles.summaryCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.summaryTitle, { color: textColor }]}>
            {currentResume?.title || 'My Resume'}
          </Text>
          <Text style={[styles.summaryText, { color: textColor, opacity: 0.7 }]}>
            {currentResume?.personalInfo?.name || 'Your Name'}
          </Text>
          <Text style={[styles.summaryText, { color: textColor, opacity: 0.7 }]}>
            {currentResume?.experience?.length || 0} experiences • {currentResume?.education?.length || 0} education
          </Text>
        </View>
      </View>

      {/* Bottom Button */}
      <View style={[styles.bottomBar, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: primaryColor }]}
          onPress={handleViewResumes}
        >
          <Text style={styles.primaryButtonText}>
            View My Resumes
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  progressContainer: { marginBottom: 24 },
  progressBar: { height: 4, borderRadius: 2, marginBottom: 8 },
  progressFill: { height: '100%', borderRadius: 2 },
  progressText: { fontSize: 12, textAlign: 'center' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  iconContainer: { width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 12, textAlign: 'center' },
  subtitle: { fontSize: 16, textAlign: 'center', paddingHorizontal: 20, marginBottom: 32 },
  summaryCard: { width: '100%', borderRadius: 12, borderWidth: 1, padding: 20, alignItems: 'center' },
  summaryTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  summaryText: { fontSize: 14, marginBottom: 4 },
  bottomBar: { paddingVertical: 16, borderTopWidth: 1 },
  primaryButton: { borderRadius: 8, padding: 16, alignItems: 'center' },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

