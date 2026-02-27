import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useApplicationStore } from '@/src/store/application-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { Ionicons } from '@expo/vector-icons';
import { createApplication, createCandidateProfile, getJobById } from '@/src/services/api';
import { uploadVideoToStream, getStreamThumbnailUrl } from '@/src/services/cloudflare-stream';

export default function ApplyScreen() {
  const { jobId, jobTitle, company } = useLocalSearchParams<{
    jobId: string;
    jobTitle: string;
    company: string;
  }>();

  const { resumes, addApplication, loadFromStorage, setPendingMyJobsTab, updateResume } = useResumeStore();
  const { refreshApplications, getApplicationByJobId, loadMyApplications, currentUserId } = useApplicationStore();
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(true);
  const [hasAlreadyApplied, setHasAlreadyApplied] = useState(false);

  // 🔥 Questions state - for screening questions from job
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);

  // Load resumes and check existing application when component mounts
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);

      // Load resumes
      await loadFromStorage(user?.id);
      console.log('[APPLY] Loaded resumes:', resumes.length);
      console.log('[APPLY] Saved resumes:', resumes.filter(r => r.status === 'saved').length);

      // Load applications from backend to ensure we have the latest data
      if (user?.id) {
        await loadMyApplications(user.id);
      }

      // Check if already applied to this job
      if (jobId) {
        const existingApp = getApplicationByJobId(jobId);
        if (existingApp) {
          console.log('[APPLY] Already applied to this job:', existingApp.id);
          setHasAlreadyApplied(true);
        }

        // 🔥 Fetch job details to get screening questions
        try {
          const jobDetails = await getJobById(jobId);
          console.log('[APPLY] Job details:', jobDetails?.title);

          // Parse questions - they may be stored as JSON string or array
          let jobQuestions: string[] = [];
          if (jobDetails?.questions) {
            if (typeof jobDetails.questions === 'string') {
              try {
                jobQuestions = JSON.parse(jobDetails.questions);
              } catch {
                jobQuestions = [];
              }
            } else if (Array.isArray(jobDetails.questions)) {
              jobQuestions = jobDetails.questions;
            }
          }

          // Filter out empty questions
          jobQuestions = jobQuestions.filter(q => q && q.trim());

          console.log('[APPLY] Screening questions:', jobQuestions.length);
          setQuestions(jobQuestions);
          setAnswers(new Array(jobQuestions.length).fill(''));
        } catch (error) {
          console.error('[APPLY] Failed to fetch job details:', error);
        }
      }

      setIsLoading(false);
    };
    loadData();
  }, [user?.id, jobId]);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');

  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(null);

  // Filter saved resumes only (saved status means completed CV)
  const savedResumes = resumes.filter((r) => r.status === 'saved');

  // 🔥 Update answer for a specific question
  const updateAnswer = (index: number, value: string) => {
    const newAnswers = [...answers];
    newAnswers[index] = value;
    setAnswers(newAnswers);
  };

  // 🔥 Check if all required questions are answered
  const areQuestionsAnswered = () => {
    if (questions.length === 0) return true;
    return answers.every(a => a.trim().length > 0);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!selectedResumeId) {
      Alert.alert('Error', 'Please select a resume');
      return;
    }

    // 🔥 Validate that all questions are answered (if there are any)
    if (questions.length > 0 && !areQuestionsAnswered()) {
      Alert.alert('Error', t('apply.pleaseAnswerAllQuestions') || 'Please answer all screening questions');
      return;
    }

    // Prevent double submission
    if (isSubmitting) return;
    setIsSubmitting(true);

    // Check again if already applied (in case of race condition)
    if (jobId) {
      const existingApp = getApplicationByJobId(jobId);
      if (existingApp) {
        Alert.alert(
          'Already Applied',
          'You have already applied to this job.',
          [
            {
              text: 'OK',
              onPress: () => {
                setPendingMyJobsTab('applications');
                router.replace('/(tabs)/my-jobs' as any);
              },
            },
          ]
        );
        setIsSubmitting(false);
        return;
      }
    }

    const selectedResume = resumes.find((r) => r.id === selectedResumeId);
    if (!selectedResume) {
      setIsSubmitting(false);
      return;
    }

    // 检查是否有后端 profile ID，如果没有则自动创建
    let profileIdForApi = selectedResume.backendProfileId;
    const token = useAuthStore.getState().sessionToken;

    if (!profileIdForApi) {
      // 自动同步简历到后端
      if (!user?.id) {
        Alert.alert('Error', 'Please login first');
        setIsSubmitting(false);
        return;
      }

      try {
        console.log('📤 [APPLY] Auto-syncing resume to backend...');

        // Upload video to Cloudflare Stream if exists
        let streamUid: string | undefined;
        let thumbnailUrl: string | undefined;
        if (selectedResume.videoUri) {
          console.log('📹 [APPLY] Uploading video to Cloudflare Stream...');
          try {
            const streamResult = await uploadVideoToStream(selectedResume.videoUri);
            streamUid = streamResult.uid;
            thumbnailUrl = getStreamThumbnailUrl(streamResult.uid);
            console.log('✅ [APPLY] Video uploaded, streamUid:', streamUid);
          } catch (videoError) {
            console.warn('⚠️ [APPLY] Video upload failed, continuing without video:', videoError);
            // Don't fail the whole operation - continue without video
          }
        }

        const profileData = {
          title: selectedResume.title || 'My Resume',
          // Include position applied and file name
          positionApplied: selectedResume.positionApplied || selectedResume.title || '',
          fileName: selectedResume.fileName || '',
          bio: selectedResume.bio || selectedResume.summary,
          skills: selectedResume.skills || [],
          education: selectedResume.education?.map(edu => ({
            institution: edu.school,
            degree: edu.degree,
            field: edu.field,
            startDate: edu.startDate,
            endDate: edu.endDate,
          })) || [],
          experience: selectedResume.experience?.map(exp => ({
            company: exp.company,
            position: exp.title,
            description: exp.description,
            startDate: exp.startDate,
            endDate: exp.endDate,
          })) || [],
          languages: selectedResume.languages || [],
          preferredLocation: selectedResume.personalInfo?.location,
          // Include video fields if video was uploaded
          streamUid,
          thumbnailUrl,
        };

        const backendProfile = await createCandidateProfile(
          user.id,
          profileData,
          token || undefined
        );

        // 保存后端 profile ID 到本地 resume
        profileIdForApi = backendProfile.id;
        updateResume(selectedResume.id, { backendProfileId: backendProfile.id });
        console.log('✅ [APPLY] Resume synced to backend:', backendProfile.id);
      } catch (syncError) {
        console.error('❌ [APPLY] Failed to sync resume:', syncError);
        Alert.alert(
          'Sync Failed',
          'Failed to sync your resume to the server. Please try again.',
        );
        setIsSubmitting(false);
        return;
      }
    }

    // Save to backend API first
    if (jobId && profileIdForApi) {
      try {
        // 🔥 Build answers array from questions and answers state
        const questionAnswers = questions.map((q, i) => ({
          question: q,
          answer: answers[i] || ''
        }));

        const backendApplication = await createApplication(
          jobId,
          profileIdForApi, // 使用后端 profile ID
          undefined, // coverLetter
          token || undefined,
          questionAnswers.length > 0 ? questionAnswers : undefined // 🔥 answers
        );
        console.log('✅ [APPLY] Application saved to backend:', backendApplication.id);

        // Create application for local storage with backend ID
        const application = {
          id: backendApplication.id,
          jobId: jobId || '',
          jobTitle: jobTitle || '',
          company: company || '',
          resumeId: selectedResumeId,
          resumeTitle: selectedResume.title,
          status: 'pending' as const,
          appliedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Add to local store
        addApplication(application);

        // Refresh ApplicationStore so [jobId].tsx can detect the new application
        await refreshApplications();

        Alert.alert(
          'Success',
          t('apply.applicationSubmitted'),
          [
            {
              text: 'OK',
              onPress: () => {
                // Navigate to My Applications tab
                setPendingMyJobsTab('applications');
                router.replace('/(tabs)/my-jobs' as any);
              },
            },
          ]
        );
      } catch (apiError: any) {
        console.error('❌ [APPLY] Failed to create application:', apiError);

        // Check if the error is "already applied"
        const errorMessage = apiError?.message || '';
        if (errorMessage.includes('already exists')) {
          setHasAlreadyApplied(true);
          Alert.alert(
            'Already Applied',
            'You have already applied to this job.',
            [
              {
                text: 'OK',
                onPress: () => {
                  setPendingMyJobsTab('applications');
                  router.replace('/(tabs)/my-jobs' as any);
                },
              },
            ]
          );
        } else {
          Alert.alert(
            'Error',
            'Failed to submit application. Please try again.',
          );
        }
      }
    }

    setIsSubmitting(false);
  };

  const handleCreateResume = () => {
    router.push('/(tabs)/post' as any);
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: cardColor, borderBottomColor: borderColor }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>
          {t('apply.title')}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Job Info */}
        <View style={[styles.jobCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.jobTitle, { color: textColor }]}>{jobTitle}</Text>
          <Text style={[styles.company, { color: textColor, opacity: 0.6 }]}>{company}</Text>
        </View>

        {/* Select Resume Section */}
        <Text style={[styles.sectionTitle, { color: textColor }]}>
          {t('apply.selectResume')}
        </Text>

        {isLoading ? (
          <View style={[styles.emptyState, { backgroundColor: cardColor, borderColor }]}>
            <ActivityIndicator size="large" color={primaryColor} />
            <Text style={[styles.emptyText, { color: textColor, opacity: 0.6, marginTop: 16 }]}>
              Loading resumes...
            </Text>
          </View>
        ) : savedResumes.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: cardColor, borderColor }]}>
            <Ionicons name="document-outline" size={48} color={textColor + '40'} />
            <Text style={[styles.emptyText, { color: textColor, opacity: 0.6 }]}>
              {t('apply.noResumesAvailable')}
            </Text>
            <Text style={[styles.emptySubtext, { color: textColor, opacity: 0.4 }]}>
              {t('apply.createResumeFirst')}
            </Text>
            <TouchableOpacity
              style={[styles.createButton, { backgroundColor: primaryColor }]}
              onPress={handleCreateResume}
            >
              <Text style={styles.createButtonText}>
                {t('myJobs.createResume')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          savedResumes.map((resume) => (
            <TouchableOpacity
              key={resume.id}
              style={[
                styles.resumeCard,
                {
                  backgroundColor: cardColor,
                  borderColor: selectedResumeId === resume.id ? primaryColor : borderColor,
                  borderWidth: selectedResumeId === resume.id ? 2 : 1,
                },
              ]}
              onPress={() => setSelectedResumeId(resume.id)}
            >
              <View style={styles.resumeInfo}>
                <Text style={[styles.resumeTitle, { color: textColor }]}>
                  {resume.title}
                </Text>
                <Text style={[styles.resumeDate, { color: textColor, opacity: 0.6 }]}>
                  Updated {new Date(resume.updatedAt).toLocaleDateString()}
                </Text>
              </View>
              {selectedResumeId === resume.id && (
                <Ionicons name="checkmark-circle" size={24} color={primaryColor} />
              )}
            </TouchableOpacity>
          ))
        )}

        {/* 🔥 Screening Questions Section */}
        {questions.length > 0 && !hasAlreadyApplied && (
          <View style={styles.questionsSection}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>
              {t('apply.screeningQuestions') || 'Screening Questions'}
            </Text>
            <Text style={[styles.sectionSubtitle, { color: textColor, opacity: 0.7 }]}>
              {t('apply.screeningQuestionsHint') || 'Please answer the following questions from the recruiter'}
            </Text>
            {questions.map((question, index) => (
              <View key={index} style={styles.questionContainer}>
                <Text style={[styles.questionLabel, { color: textColor }]}>
                  Q{index + 1}. {question}
                </Text>
                <TextInput
                  style={[styles.answerInput, {
                    backgroundColor: cardColor,
                    borderColor: borderColor,
                    color: textColor
                  }]}
                  value={answers[index] || ''}
                  onChangeText={(value) => updateAnswer(index, value)}
                  placeholder={t('apply.yourAnswer') || 'Your answer...'}
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Already Applied Notice */}
      {hasAlreadyApplied && (
        <View style={[styles.bottomBar, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
          <View style={[styles.alreadyAppliedContainer]}>
            <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
            <Text style={[styles.alreadyAppliedText, { color: textColor }]}>
              You have already applied to this job
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: '#4CAF50' }]}
            onPress={() => {
              setPendingMyJobsTab('applications');
              router.replace('/(tabs)/my-jobs' as any);
            }}
          >
            <Text style={styles.submitButtonText}>
              View My Applications
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Submit Button */}
      {!hasAlreadyApplied && savedResumes.length > 0 && (
        <View style={[styles.bottomBar, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
          <TouchableOpacity
            style={[
              styles.submitButton,
              {
                backgroundColor: selectedResumeId && !isSubmitting ? primaryColor : borderColor,
              },
            ]}
            onPress={handleSubmit}
            disabled={!selectedResumeId || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>
                {t('apply.submit')}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  jobCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  jobTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  company: {
    fontSize: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  emptyState: {
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    marginBottom: 20,
  },
  createButton: {
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  resumeInfo: {
    flex: 1,
  },
  resumeTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  resumeDate: {
    fontSize: 14,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    borderTopWidth: 1,
  },
  submitButton: {
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  alreadyAppliedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    gap: 8,
  },
  alreadyAppliedText: {
    fontSize: 16,
    fontWeight: '500',
  },
  // 🔥 Questions section styles
  questionsSection: {
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  questionContainer: {
    marginBottom: 20,
  },
  questionLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
    lineHeight: 22,
  },
  answerInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 80,
    lineHeight: 22,
  },
});

