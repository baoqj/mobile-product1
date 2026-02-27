import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';
import { useJobOffersStore } from '@/src/store/job-offers-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useCompanyProfileStore } from '@/src/store/company-profile-store';
import { createJob, updateJob } from '@/src/services/api';
import * as JDGenAPI from '@/src/services/jd-generator-api';
import { R2_CONFIG, buildApiUrl, API_ENDPOINTS } from '@/src/config/api';
import { useTranslation } from '@/src/i18n';

const { width } = Dimensions.get('window');

export default function Step6VerificationScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const { recruiterFormData, clearRecruiterFormData, loadFromStorage } = usePostStore();
  const { addOffer, updateOffer, setCurrentUserId } = useJobOffersStore();

  // Check if we're editing an existing offer
  const editingOfferId = recruiterFormData.editingOfferId;
  const { user, sessionToken } = useAuthStore();
  const { profile: companyProfile, loadProfile } = useCompanyProfileStore();
  const videoRef = useRef<Video>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // State for company profile warning
  const [showCompanyProfileWarning, setShowCompanyProfileWarning] = useState(false);

  // Load form data from storage on mount
  useEffect(() => {
    console.log('📥 [STEP6] Loading form data from storage...');
    loadFromStorage();
  }, [loadFromStorage]);

  // Load company profile on mount to ensure we have the company ID
  useEffect(() => {
    console.log('📥 [STEP6] Loading company profile...');
    loadProfile(sessionToken);
  }, [sessionToken, loadProfile]);

  // Check if company profile is missing or incomplete
  useEffect(() => {
    // Show warning if no company profile or no company name
    if (companyProfile === null || (companyProfile && !companyProfile.id)) {
      setShowCompanyProfileWarning(true);
    } else if (companyProfile?.id) {
      setShowCompanyProfileWarning(false);
    }
  }, [companyProfile]);

  // Get data from store (AI-generated or user-edited)
  // For editing mode, use videoUrl (R2 URL) as fallback if videoUri is not available
  const videoUri = recruiterFormData.videoUri || recruiterFormData.videoUrl;
  const existingVideoUrl = recruiterFormData.videoUrl; // R2 URL from existing job
  const jd = recruiterFormData.generatedJD;

  // Debug log for video data
  console.log('🎬 [STEP6] Video data:', {
    videoUri: recruiterFormData.videoUri,
    videoUrl: recruiterFormData.videoUrl,
    videoId: recruiterFormData.videoId,
    // 🔥 Log aspect ratio and duration for debugging
    aspectRatio: recruiterFormData.aspectRatio,
    videoDuration: recruiterFormData.videoDuration,
    editingOfferId,
  });
  const jobTitle = recruiterFormData.jobTitle || jd?.title || 'Untitled Position';
  const company = recruiterFormData.companyName || jd?.company || 'Company Name';
  const location = recruiterFormData.location || jd?.location || 'Location';
  const jobType = recruiterFormData.jobType || jd?.type || 'Full-time';
  const description = recruiterFormData.description || jd?.description || '';
  const responsibilities = recruiterFormData.responsibilities || jd?.responsibilities || [];
  const requirements = recruiterFormData.requirements || jd?.requirements || [];
  const benefits = recruiterFormData.benefits || jd?.benefits || [];
  const skills = recruiterFormData.skills || jd?.skills || [];
  const salary = recruiterFormData.salaryMin && recruiterFormData.salaryMax
    ? `${recruiterFormData.salaryMin} - ${recruiterFormData.salaryMax} ${recruiterFormData.salaryPeriod || 'per year'}`
    : jd?.salaryRange || 'Competitive';

  // Get questions from form data
  const questions = recruiterFormData.questions || [];

  const handleVideoPress = async () => {
    if (!videoRef.current) return;

    try {
      if (isPlaying) {
        await videoRef.current.pauseAsync();
        setIsPlaying(false);
      } else {
        await videoRef.current.playAsync();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error('Error toggling video playback:', error);
    }
  };

  const handleEdit = (step: number) => {
    // Navigate to the specific step for editing
    const routes = [
      '/(tabs)/post/recruiter/step1-video',
      '/(tabs)/post/recruiter/step2-general',
      '/(tabs)/post/recruiter/step3-specific',
      '/(tabs)/post/recruiter/step4-salary',
      '/(tabs)/post/recruiter/step5-questions',
    ];

    if (step >= 1 && step <= 5) {
      router.push(routes[step - 1] as any);
    }
  };

  const handleDeleteVideo = () => {
    Alert.alert(
      'Delete Video',
      'Are you sure you want to delete this video? You will need to upload a new video before you can publish this job offer.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            console.log('🗑️ [VIDEO] Deleting video...');
            // Clear video data from form
            const { updateRecruiterFormData } = usePostStore.getState();
            updateRecruiterFormData({
              videoUri: undefined,
              videoUrl: undefined,
              videoId: undefined,
              streamUid: undefined,
              thumbnailUrl: undefined,
            });
            Alert.alert('Video Deleted', 'Please upload a new video to publish this job offer.');
          },
        },
      ]
    );
  };

  const handlePublish = async () => {
    // Check if video is required
    if (!videoUri) {
      Alert.alert(
        'Video Required',
        'A video is required to publish this job offer. Please upload or record a video first.',
        [
          {
            text: 'Add Video',
            onPress: () => handleEdit(1),
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
      return;
    }

    const isEditing = !!editingOfferId;
    console.log(`📤 [PUBLISH] Starting job offer ${isEditing ? 'update' : 'publication'}...`);
    console.log('📦 [PUBLISH] Form data:', recruiterFormData);
    console.log('👤 [PUBLISH] User ID:', user?.id);
    console.log('🏢 [PUBLISH] Company ID:', companyProfile?.id);
    if (isEditing) {
      console.log('✏️ [PUBLISH] Editing existing offer:', editingOfferId);
    }

    try {
      // 设置当前用户 ID，确保 offer 存储在正确的用户空间
      if (user?.id) {
        setCurrentUserId(user.id);
      }

      // Get company ID from already loaded profile
      const companyId = companyProfile?.id;

      // Try to get R2 video URL from video processing status
      // In editing mode, fall back to existing URLs if no new video was uploaded
      let videoUrl: string | undefined = existingVideoUrl;
      const hasCustomCover = recruiterFormData.coverImageSource === 'manual' || recruiterFormData.coverImageSource === 'auto';
      let thumbnailUrl: string | undefined = recruiterFormData.thumbnailUrl;

      if (recruiterFormData.videoId && (!hasCustomCover || !recruiterFormData.thumbnailUrl)) {
        try {
          console.log('📊 [PUBLISH] Getting video processing status for R2 URLs...');
          // Use the simple video status endpoint that returns file URLs directly
          const statusUrl = buildApiUrl(API_ENDPOINTS.videos.status(recruiterFormData.videoId));
          const statusResponse = await fetch(statusUrl);

          if (statusResponse.ok) {
            const statusData = await statusResponse.json();
            console.log('📊 [PUBLISH] Video status response:', statusData);

            // Use files from the status response directly
            if (statusData.files?.video) {
              videoUrl = statusData.files.video;
              console.log('✅ [PUBLISH] Got video URL:', videoUrl);
            }
            if (statusData.files?.thumbnail) {
              thumbnailUrl = statusData.files.thumbnail;
              console.log('✅ [PUBLISH] Got thumbnail URL:', thumbnailUrl);
            }

            if (videoUrl) {
              console.log('✅ [PUBLISH] Using R2 video URLs:', { videoUrl, thumbnailUrl });
            } else {
              console.log('⚠️ [PUBLISH] Video not ready yet, video may not play immediately');
            }
          } else {
            console.warn('⚠️ [PUBLISH] Video status API returned error:', statusResponse.status);
          }
        } catch (statusError) {
          console.warn('⚠️ [PUBLISH] Failed to get video status:', statusError);
        }
      }

      // Log final video URLs being used
      console.log('🎬 [PUBLISH] Final video URLs:', { videoUrl, thumbnailUrl, existingVideoUrl });

      // Generate salary range string
      const salaryRange = recruiterFormData.salaryMin && recruiterFormData.salaryMax
        ? `${recruiterFormData.salaryMin} - ${recruiterFormData.salaryMax} ${recruiterFormData.salaryPeriod || 'per year'}`
        : undefined;

      // Common offer data
      const offerData = {
        title: jobTitle,
        companyName: company,
        location: location,
        jobType: jobType,
        contractType: recruiterFormData.contractType || 'Permanent',
        workLocationType: recruiterFormData.workLocationType || 'On-site',
        description: description,
        requirements: requirements,
        skills: skills,
        benefits: benefits,
        salaryMin: recruiterFormData.salaryMin,
        salaryMax: recruiterFormData.salaryMax,
        salaryPeriod: recruiterFormData.salaryPeriod,
        questions: recruiterFormData.questions,
        videoUri: videoUri,
        videoId: recruiterFormData.videoId,
        streamUid: recruiterFormData.streamUid,
        videoUrl: videoUrl, // R2 video URL
        thumbnailUrl: thumbnailUrl, // R2 thumbnail URL
        status: 'published' as const,
        updatedDate: new Date().toISOString(),
        userId: user?.id,
      };

      if (isEditing) {
        // Update existing offer in local store
        await updateOffer(editingOfferId, offerData);
        console.log('✅ [PUBLISH] Job offer updated in local store');

        // Update in backend
        if (companyId) {
          try {
            const token = useAuthStore.getState().sessionToken;
            await updateJob(companyId, editingOfferId, {
              title: jobTitle,
              description: description,
              location: location,
              salary: salaryRange, // Backend expects string, use salary range display string
              salaryMin: recruiterFormData.salaryMin ? parseInt(recruiterFormData.salaryMin, 10) : undefined,
              salaryMax: recruiterFormData.salaryMax ? parseInt(recruiterFormData.salaryMax, 10) : undefined,
              salaryCurrency: recruiterFormData.salaryCurrency || 'USD',
              salaryPeriod: recruiterFormData.salaryPeriod || 'yearly',
              salaryRange: salaryRange,
              type: recruiterFormData.contractType || 'Permanent',
              jobType: jobType,
              status: 'published',
              company: company,
              companyDescription: companyProfile?.companyDescription || '',
              responsibilities: responsibilities,
              requirements: requirements,
              benefits: benefits,
              skills: skills,
              videoId: recruiterFormData.videoId,
              streamUid: recruiterFormData.streamUid,
              videoUrl: videoUrl, // R2 video URL
              thumbnailUrl: thumbnailUrl, // R2 thumbnail URL
              // 🔥 视频元数据 - 长宽比和时长
              aspectRatio: recruiterFormData.aspectRatio,
              videoDuration: recruiterFormData.videoDuration,
              // 🔥 Screening questions for candidates
              questions: recruiterFormData.questions,
            }, token || '');
            console.log('✅ [PUBLISH] Job offer updated in backend');
          } catch (apiError: any) {
            console.error('❌ [PUBLISH] Failed to update in backend:', apiError);
            // Parse error message for user-friendly display
            const errorMsg = apiError instanceof Error ? apiError.message : 'Unknown error';
            Alert.alert(
              'Sync Error',
              `Job updated locally but failed to sync to server: ${errorMsg}`,
              [{ text: 'OK' }]
            );
          }
        }
      } else {
        // Create new offer
        // First, call backend API to create job offer and get the proper ID
        if (companyId) {
          try {
            const token = useAuthStore.getState().sessionToken;
            const backendJob = await createJob(companyId, {
              title: jobTitle,
              description: description,
              location: location,
              // Salary fields
              salary: salaryRange, // Display string
              salaryMin: recruiterFormData.salaryMin ? parseInt(recruiterFormData.salaryMin, 10) : undefined,
              salaryMax: recruiterFormData.salaryMax ? parseInt(recruiterFormData.salaryMax, 10) : undefined,
              salaryCurrency: recruiterFormData.salaryCurrency || 'USD',
              salaryPeriod: recruiterFormData.salaryPeriod || 'yearly',
              // Employment type
              type: recruiterFormData.contractType || 'Permanent',
              jobType: jobType, // remote, hybrid, onsite
              status: 'published',
              // Company info
              company: company,
              companyDescription: companyProfile?.companyDescription || '',
              // Job details
              responsibilities: responsibilities,
              requirements: requirements,
              benefits: benefits,
              skills: skills,
              // Video fields
              videoId: recruiterFormData.videoId,
              streamUid: recruiterFormData.streamUid,
              videoUrl: videoUrl, // R2 video URL
              thumbnailUrl: thumbnailUrl, // R2 thumbnail URL
              // 🔥 视频元数据 - 长宽比和时长
              aspectRatio: recruiterFormData.aspectRatio,
              videoDuration: recruiterFormData.videoDuration,
              // 🔥 Screening questions for candidates
              questions: recruiterFormData.questions,
            }, token || undefined);

            console.log('✅ [PUBLISH] Job offer saved to backend:', backendJob.id);

            // Use the backend-generated ID for local storage to keep them in sync
            const newOffer = {
              ...offerData,
              id: backendJob.id, // Use backend ID instead of local generated ID
              applicants: 0,
              videoViews: 0,
              postedDate: new Date().toISOString(),
            };

            // Add to local job offers store with backend ID
            await addOffer(newOffer);
            console.log('✅ [PUBLISH] Job offer added to local store with backend ID:', backendJob.id);
          } catch (apiError: any) {
            console.error('❌ [PUBLISH] Failed to save to backend:', apiError);
            Alert.alert(
              'Publication Failed',
              'Failed to save job to server. Please check your Company Profile settings and try again.',
              [{ text: 'OK' }]
            );
            return; // Don't proceed if backend save failed
          }
        } else {
          console.warn('⚠️ [PUBLISH] No company ID found - please set up Company Profile first');
          Alert.alert(
            'Company Profile Required',
            'Your job offer is saved as a draft. Please set up your Company Profile to publish it. After completing your Company Profile, you can return here to publish.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Set Up Now',
                onPress: () => {
                  // Navigate to company profile with returnTo parameter
                  router.push('/(tabs)/profile/company-profile?returnTo=job-offer' as any);
                },
              },
            ]
          );
          return; // Don't proceed with publish
        }
      }

      // Clear form data
      clearRecruiterFormData();

      console.log('✅ [PUBLISH] Job offer published successfully');
      console.log('🎯 [PUBLISH] Navigating to My Offers page...');

      // Show success message
      Alert.alert(
        'Success!',
        'Your job offer has been published successfully.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Navigate to My Offers page
              router.push('/(tabs)/my-jobs' as any);
            },
          },
        ]
      );
    } catch (error) {
      console.error('❌ [PUBLISH] Failed to publish job offer:', error);
      Alert.alert(
        'Publication Failed',
        'Failed to publish the job offer. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '86%' }]} />
          </View>
          <Text style={styles.progressText}>Step 6 of 7</Text>
        </View>

        {/* Title */}
        <Text style={styles.title}>Verification</Text>
        <Text style={styles.subtitle}>Review and confirm your job offer details</Text>

        {/* Company Profile Warning */}
        {showCompanyProfileWarning && (
          <View style={styles.warningCard}>
            <View style={styles.warningHeader}>
              <Ionicons name="warning-outline" size={24} color="#F59E0B" />
              <Text style={styles.warningTitle}>Company Profile Required</Text>
            </View>
            <Text style={styles.warningText}>
              You need to set up your Company Profile before publishing this job offer. Your progress will be saved.
            </Text>
            <TouchableOpacity
              style={styles.warningButton}
              onPress={() => router.push('/(tabs)/profile/company-profile?returnTo=job-offer' as any)}
            >
              <Text style={styles.warningButtonText}>Set Up Company Profile</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}

        {/* Video Preview */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Video {!videoUri && <Text style={styles.requiredBadge}>(Required)</Text>}</Text>
            <View style={styles.videoActions}>
              {videoUri && (
                <TouchableOpacity
                  style={styles.videoActionBtn}
                  onPress={handleDeleteVideo}
                >
                  <Ionicons name="trash-outline" size={20} color="#DC2626" />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.videoActionBtn}
                onPress={() => handleEdit(1)}
              >
                <Ionicons name="pencil" size={20} color="#0047AB" />
              </TouchableOpacity>
            </View>
          </View>

          {videoUri ? (
            <TouchableOpacity
              style={styles.videoContainer}
              onPress={handleVideoPress}
              activeOpacity={0.9}
            >
              <Video
                ref={videoRef}
                source={{ uri: videoUri }}
                style={styles.video}
                resizeMode={ResizeMode.COVER}
                isLooping={false}
                shouldPlay={false}
                onPlaybackStatusUpdate={(status: any) => {
                  if (status.isLoaded && status.isPlaying !== isPlaying) {
                    setIsPlaying(status.isPlaying);
                  }
                }}
              />
              {!isPlaying && (
                <View style={styles.playButton}>
                  <Ionicons name="play" size={40} color="#FFFFFF" />
                </View>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.noVideoContainer}
              onPress={() => handleEdit(1)}
            >
              <Ionicons name="videocam-outline" size={48} color="#9CA3AF" />
              <Text style={styles.noVideoText}>No video uploaded</Text>
              <Text style={styles.noVideoHint}>Tap to add a video</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Job Title & Company */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>General Information</Text>
            <TouchableOpacity onPress={() => handleEdit(2)}>
              <Ionicons name="pencil" size={20} color="#0047AB" />
            </TouchableOpacity>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Job Title:</Text>
            <Text style={styles.infoValue}>{jobTitle}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Company:</Text>
            <Text style={styles.infoValue}>{company}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Location:</Text>
            <Text style={styles.infoValue}>{location}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Type:</Text>
            <Text style={styles.infoValue}>{jobType}</Text>
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Job Description</Text>
            <TouchableOpacity onPress={() => handleEdit(3)}>
              <Ionicons name="pencil" size={20} color="#0047AB" />
            </TouchableOpacity>
          </View>
          {description ? (
            <Text style={styles.descriptionText}>{description}</Text>
          ) : (
            <Text style={styles.emptyText}>No description provided</Text>
          )}
        </View>

        {/* Responsibilities */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Responsibilities</Text>
            <TouchableOpacity onPress={() => handleEdit(3)}>
              <Ionicons name="pencil" size={20} color="#0047AB" />
            </TouchableOpacity>
          </View>
          {responsibilities.length > 0 ? (
            responsibilities.map((item, index) => (
              <View key={index} style={styles.listItem}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.listItemText}>{item}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No responsibilities listed</Text>
          )}
        </View>

        {/* Requirements */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Requirements</Text>
            <TouchableOpacity onPress={() => handleEdit(3)}>
              <Ionicons name="pencil" size={20} color="#0047AB" />
            </TouchableOpacity>
          </View>
          {requirements.length > 0 ? (
            requirements.map((item, index) => (
              <View key={index} style={styles.listItem}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.listItemText}>{item}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No requirements listed</Text>
          )}
        </View>

        {/* Benefits */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Benefits</Text>
            <TouchableOpacity onPress={() => handleEdit(3)}>
              <Ionicons name="pencil" size={20} color="#0047AB" />
            </TouchableOpacity>
          </View>
          {benefits.length > 0 ? (
            benefits.map((item, index) => (
              <View key={index} style={styles.listItem}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.listItemText}>{item}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No benefits listed</Text>
          )}
        </View>

        {/* Skills */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Required Skills</Text>
            <TouchableOpacity onPress={() => handleEdit(3)}>
              <Ionicons name="pencil" size={20} color="#0047AB" />
            </TouchableOpacity>
          </View>
          {skills.length > 0 ? (
            <View style={styles.skillsContainer}>
              {skills.map((skill, index) => (
                <View key={index} style={styles.skillTag}>
                  <Text style={styles.skillText}>{skill}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No skills listed</Text>
          )}
        </View>

        {/* Salary */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Salary</Text>
            <TouchableOpacity onPress={() => handleEdit(4)}>
              <Ionicons name="pencil" size={20} color="#0047AB" />
            </TouchableOpacity>
          </View>
          <Text style={styles.salaryText}>{salary}</Text>
        </View>

        {/* Questions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Screening Questions</Text>
            <TouchableOpacity onPress={() => handleEdit(5)}>
              <Ionicons name="pencil" size={20} color="#0047AB" />
            </TouchableOpacity>
          </View>
          {questions.length > 0 ? (
            questions.map((question, index) => (
              <View key={index} style={styles.questionItem}>
                <Text style={styles.questionNumber}>Q{index + 1}.</Text>
                <Text style={styles.questionText}>{question}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No screening questions added (optional)</Text>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomButtons}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.publishButton} onPress={handlePublish}>
          <Text style={styles.publishButtonText}>Publish Job Offer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 100,
  },
  progressContainer: {
    marginBottom: 24,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E5E5',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0047AB',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 32,
  },
  section: {
    marginBottom: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  videoContainer: {
    width: '100%',
    height: width * 0.6,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -30 }, { translateY: -30 }],
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 71, 171, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    width: 100,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  descriptionText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  bullet: {
    fontSize: 14,
    color: '#0047AB',
    marginRight: 8,
    fontWeight: '700',
  },
  listItemText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillTag: {
    backgroundColor: '#E8F0FE',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  skillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0047AB',
  },
  salaryText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0047AB',
  },
  questionItem: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  questionNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0047AB',
    marginRight: 8,
    minWidth: 28,
  },
  questionText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
  },
  requiredBadge: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '400',
  },
  videoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  videoActionBtn: {
    padding: 4,
  },
  noVideoContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  noVideoText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
    fontWeight: '600',
  },
  noVideoHint: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  bottomButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    gap: 12,
  },
  backButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  backButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '700',
  },
  publishButton: {
    flex: 2,
    backgroundColor: '#0047AB',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
  },
  publishButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  // Warning card styles
  warningCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#B45309',
  },
  warningText: {
    fontSize: 14,
    color: '#92400E',
    lineHeight: 20,
    marginBottom: 12,
  },
  warningButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 8,
  },
  warningButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
