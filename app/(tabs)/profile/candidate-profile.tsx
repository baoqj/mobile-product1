import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  ActionSheetIOS,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Crypto from 'expo-crypto';
import { Video, ResizeMode } from 'expo-av';
import { useThemeColor } from '@/components/Themed';
import { useCandidateProfileStore } from '@/src/store/candidate-profile-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useTranslation } from '@/src/i18n';
import { uploadVideoToR2 } from '@/src/services/video-upload';
import { STREAM_CONFIG } from '@/src/constants/api';

export default function CandidateProfileScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ recordedVideoUri?: string }>();
  const { t } = useTranslation();
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');

  // Get store state and actions
  const { profile, isLoading, isSaving, loadProfile, saveProfile } = useCandidateProfileStore();
  const { sessionToken } = useAuthStore();

  // Form state - initialized from store
  const [candidatePhoto, setCandidatePhoto] = useState<string | null>(null);
  const [candidateName, setCandidateName] = useState('');
  const [candidateTitle, setCandidateTitle] = useState('');
  const [candidateBio, setCandidateBio] = useState('');
  const [candidateSkills, setCandidateSkills] = useState('');
  const [candidateEducation, setCandidateEducation] = useState('');
  const [candidateExperience, setCandidateExperience] = useState('');
  const [candidateLanguages, setCandidateLanguages] = useState('');
  const [candidateVideo, setCandidateVideo] = useState<string | null>(null);
  const [localVideoUri, setLocalVideoUri] = useState<string | null>(null);  // Local video before upload
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoRef = useRef<Video>(null);

  // Get video playback URL
  // Priority: local video > R2 video (persistent) > Stream HLS (temporary fallback)
  const videoPlaybackUrl = useMemo(() => {
    // 1. Local video (just selected, not yet uploaded)
    if (localVideoUri) return localVideoUri;

    // 2. R2 video (persistent, preferred for playback)
    // candidateVideo is the R2 URL stored in the profile
    if (candidateVideo) {
      console.log('🎬 Using R2 video for playback:', candidateVideo);
      return candidateVideo;
    }

    // 3. Stream HLS (fallback while R2 processing is in progress)
    // This is available immediately after upload but may expire
    if (profile?.streamUid) {
      const streamUrl = STREAM_CONFIG.getPlaybackUrl(profile.streamUid);
      console.log('🎬 Using Stream HLS for playback (R2 not ready yet):', streamUrl);
      return streamUrl;
    }

    return null;
  }, [localVideoUri, candidateVideo, profile?.streamUid]);

  // Track if we have a pending recorded video from params
  const pendingRecordedVideoRef = useRef<string | null>(params.recordedVideoUri || null);

  // Handle recorded video from recording screen - capture immediately
  useEffect(() => {
    if (params.recordedVideoUri) {
      console.log('📹 Received recorded video from recording screen:', params.recordedVideoUri);
      pendingRecordedVideoRef.current = params.recordedVideoUri;
      setLocalVideoUri(params.recordedVideoUri);
    }
  }, [params.recordedVideoUri]);

  // Load profile data on mount
  useEffect(() => {
    loadProfile(sessionToken);
  }, [sessionToken]);

  // Update form state when profile is loaded
  useEffect(() => {
    if (profile) {
      setCandidatePhoto(profile.candidatePhoto || null);
      setCandidateName(profile.candidateName || '');
      setCandidateTitle(profile.candidateTitle || '');
      setCandidateBio(profile.candidateBio || '');
      setCandidateSkills(profile.candidateSkills || '');
      setCandidateEducation(profile.candidateEducation || '');
      setCandidateExperience(profile.candidateExperience || '');
      setCandidateLanguages(profile.candidateLanguages || '');
      setCandidateVideo(profile.candidateVideo || null);
      // Only reset local video if no pending recorded video
      if (!pendingRecordedVideoRef.current) {
        setLocalVideoUri(null);
      } else {
        // Restore the pending recorded video
        setLocalVideoUri(pendingRecordedVideoRef.current);
      }
    }
  }, [profile]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('candidateProfile.permissionRequired'), t('candidateProfile.photoPermission'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setCandidatePhoto(result.assets[0].uri);
    }
  };

  const pickVideoFromLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('candidateProfile.permissionRequired'), t('candidateProfile.videoPermission'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      // Store local URI for upload later
      setLocalVideoUri(result.assets[0].uri);
    }
  };

  const navigateToRecordVideo = () => {
    router.push({
      pathname: '/(tabs)/profile/candidate-video-recording',
      params: {
        name: candidateName,
        title: candidateTitle,
        bio: candidateBio,
        skills: candidateSkills,
        education: candidateEducation,
        experience: candidateExperience,
        languages: candidateLanguages,
      },
    });
  };

  const showVideoOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [t('common.cancel'), t('candidateProfile.recordVideo'), t('candidateProfile.uploadVideo')],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) {
            navigateToRecordVideo();
          } else if (buttonIndex === 2) {
            pickVideoFromLibrary();
          }
        }
      );
    } else {
      // Android fallback using Alert
      Alert.alert(
        t('candidateProfile.selectVideoOption'),
        '',
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('candidateProfile.recordVideo'), onPress: navigateToRecordVideo },
          { text: t('candidateProfile.uploadVideo'), onPress: pickVideoFromLibrary },
        ]
      );
    }
  };

  const handleSave = async () => {
    if (!candidateName.trim()) {
      Alert.alert(t('common.error'), t('candidateProfile.nameRequired'));
      return;
    }

    console.log('💾 [CANDIDATE_PROFILE] Saving candidate profile...');

    try {
      let videoUrl = candidateVideo;
      let streamUid = profile?.streamUid;
      // Generate or use existing profile ID
      const profileId = profile?.id || Crypto.randomUUID();

      // Upload video if a new local video was selected
      if (localVideoUri) {
        setIsUploadingVideo(true);
        setUploadProgress(0);

        try {
          console.log('📹 [CANDIDATE_PROFILE] Uploading video to cloud for processing...');
          const uploadResult = await uploadVideoToR2({
            videoUri: localVideoUri,
            category: 'candidate',
            entityId: profileId,
            addWatermark: true,
            useWhiteLogo: false,
            onProgress: (progress) => {
              setUploadProgress(progress);
            },
            token: sessionToken || undefined,
          });

          videoUrl = uploadResult.videoUrl;
          streamUid = uploadResult.streamUid;
          console.log('✅ [CANDIDATE_PROFILE] Video uploaded, processing in cloud:', videoUrl);
          console.log('   Stream UID (for immediate playback):', streamUid);
          // Clear local video URI after successful upload
          setLocalVideoUri(null);
        } catch (uploadError: any) {
          console.error('❌ [CANDIDATE_PROFILE] Video upload failed:', uploadError);
          Alert.alert(t('common.error'), t('candidateProfile.videoUploadFailed'));
          setIsUploadingVideo(false);
          return;
        } finally {
          setIsUploadingVideo(false);
        }
      }

      await saveProfile({
        id: profileId,
        candidatePhoto,
        candidateName,
        candidateTitle,
        candidateBio,
        candidateSkills,
        candidateEducation,
        candidateExperience,
        candidateLanguages,
        candidateVideo: videoUrl,
        streamUid,
      }, sessionToken);

      // Show success message and auto-navigate back
      Alert.alert(t('common.success'), t('candidateProfile.saveSuccess'), [
        {
          text: t('common.ok'),
          onPress: () => {
            // Auto-navigate back to Profile page
            router.back();
          }
        },
      ]);
    } catch (error) {
      console.error('Failed to save profile:', error);
      Alert.alert(t('common.error'), t('candidateProfile.saveFailed'));
    }
  };

  // Show loading state
  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer, { backgroundColor }]}>
        <ActivityIndicator size="large" color="#0047AB" />
        <Text style={[styles.loadingText, { color: textColor }]}>{t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
      >
          {/* Candidate Video - 放在第一项 */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('candidateProfile.video')}</Text>

            {/* Show video player if video exists */}
            {videoPlaybackUrl && !isUploadingVideo ? (
              <View style={styles.videoPreviewContainer}>
                <Video
                  ref={videoRef}
                  source={{ uri: videoPlaybackUrl }}
                  style={styles.videoPreview}
                  resizeMode={ResizeMode.COVER}
                  isLooping
                  shouldPlay={isVideoPlaying}
                  isMuted={false}
                  useNativeControls={false}
                  onError={(error) => console.log('Video error:', error)}
                />
                <TouchableOpacity
                  style={styles.videoPlayOverlay}
                  onPress={() => setIsVideoPlaying(!isVideoPlaying)}
                  activeOpacity={0.8}
                >
                  {!isVideoPlaying && (
                    <View style={styles.playButtonContainer}>
                      <Ionicons name="play" size={40} color="white" />
                    </View>
                  )}
                </TouchableOpacity>
                {/* Change video button */}
                <TouchableOpacity
                  style={styles.changeVideoButton}
                  onPress={showVideoOptions}
                >
                  <MaterialIcons name="edit" size={20} color="white" />
                </TouchableOpacity>
                {/* Video status indicator */}
                <View style={[styles.videoStatusBadge, { backgroundColor: localVideoUri ? '#FF9500' : '#34C759' }]}>
                  <Text style={styles.videoStatusText}>
                    {localVideoUri ? t('candidateProfile.videoReady') : t('candidateProfile.videoSelected')}
                  </Text>
                </View>
              </View>
            ) : (
              <TouchableOpacity style={styles.videoPickerButton} onPress={showVideoOptions} disabled={isUploadingVideo}>
                {isUploadingVideo ? (
                  <View style={styles.videoUploading}>
                    <ActivityIndicator size="large" color="#0047AB" />
                    <Text style={[styles.videoUploadingText, { color: textColor }]}>
                      {`📤 ${t('common.uploading')} ${Math.round(uploadProgress)}%`}
                    </Text>
                    <Text style={[styles.videoUploadingSubtext, { color: mutedColor }]}>
                      {t('candidateProfile.uploadingHint')}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.videoPlaceholder}>
                    <MaterialIcons name="video-library" size={40} color={mutedColor} />
                    <Text style={[styles.videoPlaceholderText, { color: mutedColor }]}>
                      {t('candidateProfile.uploadVideo')}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Candidate Name */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('candidateProfile.name')} *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: cardColor, color: textColor }]}
              value={candidateName}
              onChangeText={setCandidateName}
              placeholder={t('candidateProfile.namePlaceholder')}
              placeholderTextColor={mutedColor}
            />
          </View>

          {/* Candidate Title */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('candidateProfile.title')}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: cardColor, color: textColor }]}
              value={candidateTitle}
              onChangeText={setCandidateTitle}
              placeholder={t('candidateProfile.titlePlaceholder')}
              placeholderTextColor={mutedColor}
            />
          </View>

          {/* Candidate Bio */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('candidateProfile.bio')}</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: cardColor, color: textColor }]}
              value={candidateBio}
              onChangeText={setCandidateBio}
              placeholder={t('candidateProfile.bioPlaceholder')}
              placeholderTextColor={mutedColor}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
          </View>

          {/* Candidate Skills */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('candidateProfile.skills')}</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: cardColor, color: textColor }]}
              value={candidateSkills}
              onChangeText={setCandidateSkills}
              placeholder={t('candidateProfile.skillsPlaceholder')}
              placeholderTextColor={mutedColor}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Candidate Education */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('candidateProfile.education')}</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: cardColor, color: textColor }]}
              value={candidateEducation}
              onChangeText={setCandidateEducation}
              placeholder={t('candidateProfile.educationPlaceholder')}
              placeholderTextColor={mutedColor}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Candidate Experience */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('candidateProfile.experience')}</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: cardColor, color: textColor }]}
              value={candidateExperience}
              onChangeText={setCandidateExperience}
              placeholder={t('candidateProfile.experiencePlaceholder')}
              placeholderTextColor={mutedColor}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
          </View>

          {/* Candidate Languages */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('candidateProfile.languages')}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: cardColor, color: textColor }]}
              value={candidateLanguages}
              onChangeText={setCandidateLanguages}
              placeholder={t('candidateProfile.languagesPlaceholder')}
              placeholderTextColor={mutedColor}
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, (isSaving || isUploadingVideo) && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isSaving || isUploadingVideo}
          >
            {isSaving || isUploadingVideo ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>{t('common.saveChanges')}</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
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
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 32,
    lineHeight: 22,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    minHeight: 100,
  },
  imagePickerButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#E5E5E5',
    borderStyle: 'dashed',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  imagePlaceholderText: {
    fontSize: 12,
    marginTop: 8,
  },
  videoPickerButton: {
    borderWidth: 2,
    borderColor: '#E5E5E5',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 24,
  },
  videoSelected: {
    alignItems: 'center',
  },
  videoSelectedText: {
    fontSize: 14,
    marginTop: 8,
    fontWeight: '500',
  },
  videoPlaceholder: {
    alignItems: 'center',
  },
  videoPlaceholderText: {
    fontSize: 14,
    marginTop: 8,
  },
  videoUploading: {
    alignItems: 'center',
  },
  videoUploadingText: {
    fontSize: 14,
    marginTop: 8,
    fontWeight: '500',
  },
  videoUploadingSubtext: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  videoPreviewContainer: {
    width: '100%',
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    position: 'relative',
  },
  videoPreview: {
    width: '100%',
    height: '100%',
  },
  videoPlayOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 5,
  },
  changeVideoButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoStatusBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  videoStatusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#0047AB',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});

