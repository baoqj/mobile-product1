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
import { Video, ResizeMode } from 'expo-av';
import { useThemeColor } from '@/components/Themed';
import { useCompanyProfileStore } from '@/src/store/company-profile-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useTranslation } from '@/src/i18n';
import { uploadVideoToR2 } from '@/src/services/video-upload';
import { STREAM_CONFIG } from '@/src/constants/api';
import { API_BASE_URL, R2_CONFIG } from '@/src/config/api';

export default function CompanyProfileScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ recordedVideoUri?: string; returnTo?: string }>();
  const { t } = useTranslation();
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');

  const { profile, saveProfile, loadProfile } = useCompanyProfileStore();
  const { sessionToken } = useAuthStore();

  // Form state
  const [companyLogo, setCompanyLogo] = useState<string | null>(profile?.companyLogo || null);
  const [localLogoUri, setLocalLogoUri] = useState<string | null>(null);  // Local logo before upload
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [companyName, setCompanyName] = useState(profile?.companyName || '');
  const [companyWebsite, setCompanyWebsite] = useState(profile?.companyWebsite || '');
  const [companyDescription, setCompanyDescription] = useState(profile?.companyDescription || '');
  const [companyVision, setCompanyVision] = useState(profile?.companyVision || '');
  const [companyAddress, setCompanyAddress] = useState(profile?.companyAddress || '');
  const [companyContact, setCompanyContact] = useState(profile?.companyContact || '');
  const [companyVideo, setCompanyVideo] = useState<string | null>(profile?.companyVideo || null);
  const [localVideoUri, setLocalVideoUri] = useState<string | null>(null);  // Local video before upload
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoRef = useRef<Video>(null);

  // Get video playback URL
  // Priority: local video > R2 video (persistent) > Stream HLS (temporary fallback)
  const videoPlaybackUrl = useMemo(() => {
    // 1. Local video (just selected/recorded, not yet uploaded)
    if (localVideoUri) return localVideoUri;

    // 2. R2 video (persistent, preferred for playback)
    if (companyVideo) {
      console.log('🎬 Using R2 video for playback:', companyVideo);
      return companyVideo;
    }

    // 3. Stream HLS (fallback while R2 processing is in progress)
    if (profile?.streamUid) {
      const streamUrl = STREAM_CONFIG.getPlaybackUrl(profile.streamUid);
      console.log('🎬 Using Stream HLS for playback (R2 not ready yet):', streamUrl);
      return streamUrl;
    }

    return null;
  }, [localVideoUri, companyVideo, profile?.streamUid]);

  // Load profile on mount
  useEffect(() => {
    loadProfile(sessionToken);
  }, [sessionToken]);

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

  // Update form when profile changes
  useEffect(() => {
    if (profile) {
      setCompanyLogo(profile.companyLogo || null);
      setCompanyName(profile.companyName || '');
      setCompanyWebsite(profile.companyWebsite || '');
      setCompanyDescription(profile.companyDescription || '');
      setCompanyVision(profile.companyVision || '');
      setCompanyAddress(profile.companyAddress || '');
      setCompanyContact(profile.companyContact || '');
      setCompanyVideo(profile.companyVideo || null);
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
      Alert.alert(t('companyProfile.permissionRequired'), t('companyProfile.logoPermission'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      // Store local URI for preview, will upload to R2 when saving
      setLocalLogoUri(result.assets[0].uri);
    }
  };

  // Upload logo to R2 storage
  const uploadLogoToR2 = async (localUri: string): Promise<string | null> => {
    try {
      console.log('📷 [COMPANY_PROFILE] Uploading logo to R2...');

      // Generate unique ID for logo
      const logoId = require('expo-crypto').randomUUID();
      const ext = localUri.split('.').pop() || 'jpg';

      // Create form data for upload
      const formData = new FormData();
      formData.append('file', {
        uri: localUri,
        type: `image/${ext === 'png' ? 'png' : 'jpeg'}`,
        name: `logo.${ext}`,
      } as any);
      formData.append('category', 'company');
      formData.append('subCategory', 'pics');
      formData.append('entityId', logoId);

      // Upload to storage API
      const response = await fetch(`${API_BASE_URL}/api/v1/storage/upload`, {
        method: 'POST',
        headers: {
          'Origin': 'https://jobumi.com',
          ...(sessionToken && { 'Authorization': `Bearer ${sessionToken}` }),
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Upload failed');
      }

      const result = await response.json();

      // Build R2 public URL
      const logoUrl = `${R2_CONFIG.publicBaseUrl}/${result.key}`;
      console.log('✅ [COMPANY_PROFILE] Logo uploaded:', logoUrl);

      return logoUrl;
    } catch (error: any) {
      console.error('❌ [COMPANY_PROFILE] Logo upload failed:', error);
      throw error;
    }
  };

  const pickVideoFromLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('companyProfile.permissionRequired'), t('companyProfile.videoPermission'));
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
      pathname: '/(tabs)/profile/company-video-recording',
      params: {
        companyName,
        companyDescription,
        companyVision,
        companyAddress,
        companyWebsite,
      },
    });
  };

  const showVideoOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [t('common.cancel'), t('companyProfile.recordVideo'), t('companyProfile.uploadVideo')],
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
        t('companyProfile.selectVideoOption'),
        '',
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('companyProfile.recordVideo'), onPress: navigateToRecordVideo },
          { text: t('companyProfile.uploadVideo'), onPress: pickVideoFromLibrary },
        ]
      );
    }
  };

  const handleSave = async () => {
    if (!companyName.trim()) {
      Alert.alert(t('common.error'), t('companyProfile.nameRequired'));
      return;
    }

    console.log('💾 [COMPANY_PROFILE] Saving company profile...');

    try {
      let logoUrl = companyLogo;
      let videoUrl = companyVideo;
      let thumbnailUrl = profile?.companyVideoThumbnail;
      let audioUrl = profile?.companyAudio;
      let streamUid = profile?.streamUid;
      // Generate or use existing profile ID
      const profileId = profile?.id || require('expo-crypto').randomUUID();

      // Upload logo if a new local logo was selected
      if (localLogoUri) {
        setIsUploadingLogo(true);
        try {
          console.log('📷 [COMPANY_PROFILE] Uploading logo to R2...');
          logoUrl = await uploadLogoToR2(localLogoUri);
          setCompanyLogo(logoUrl);
          setLocalLogoUri(null);
          console.log('✅ [COMPANY_PROFILE] Logo uploaded:', logoUrl);
        } catch (uploadError: any) {
          console.error('❌ [COMPANY_PROFILE] Logo upload failed:', uploadError);
          Alert.alert(t('common.error'), t('companyProfile.logoUploadFailed'));
          setIsUploadingLogo(false);
          return;
        } finally {
          setIsUploadingLogo(false);
        }
      }

      // Upload video if a new local video was selected
      if (localVideoUri) {
        setIsUploadingVideo(true);
        setUploadProgress(0);

        try {
          console.log('📹 [COMPANY_PROFILE] Uploading video to cloud for processing...');
          const uploadResult = await uploadVideoToR2({
            videoUri: localVideoUri,
            category: 'company',
            entityId: profileId,
            addWatermark: true,
            useWhiteLogo: false,
            onProgress: setUploadProgress,
            token: sessionToken || undefined,
          });

          videoUrl = uploadResult.videoUrl;
          thumbnailUrl = uploadResult.thumbnailUrl;
          audioUrl = uploadResult.audioUrl;
          streamUid = uploadResult.streamUid;
          console.log('✅ [COMPANY_PROFILE] Video uploaded, processing in cloud:', videoUrl);
          console.log('   Stream UID (for immediate playback):', streamUid);
          // Clear local video URI after successful upload
          setLocalVideoUri(null);
        } catch (uploadError: any) {
          console.error('❌ [COMPANY_PROFILE] Video upload failed:', uploadError);
          Alert.alert(t('common.error'), t('companyProfile.videoUploadFailed'));
          setIsUploadingVideo(false);
          return;
        } finally {
          setIsUploadingVideo(false);
        }
      }

      // Save to backend API and store
      await saveProfile({
        id: profileId,
        companyLogo: logoUrl,  // Use uploaded logo URL
        companyName,
        companyWebsite,
        companyDescription,
        companyVision,
        companyAddress,
        companyContact,
        companyVideo: videoUrl,
        companyVideoThumbnail: thumbnailUrl,
        companyAudio: audioUrl,
        streamUid,
      }, sessionToken);

      // Show success message and navigate appropriately
      const successMessage = params.returnTo === 'job-offer'
        ? 'Company Profile saved! You can now continue publishing your job offer.'
        : t('companyProfile.saveSuccess');

      Alert.alert(t('common.success'), successMessage, [
        {
          text: t('common.ok'),
          onPress: () => {
            // Navigate based on where user came from
            if (params.returnTo === 'job-offer') {
              // Go back to step6-verification to continue publishing
              router.back();
            } else {
              // Normal flow - go back to Profile page
              router.back();
            }
          }
        },
      ]);
    } catch (error: any) {
      console.error('❌ [COMPANY_PROFILE] Save failed:', error);
      // Still show success if it was saved locally
      Alert.alert(
        'Notice',
        'Profile saved locally. It will sync when connection is restored.',
        [
          {
            text: t('common.ok'),
            onPress: () => router.back(),
          }
        ],
      );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
      >
          {/* Company Logo */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('companyProfile.logo')}</Text>
            <TouchableOpacity
              style={styles.imagePickerButton}
              onPress={pickImage}
              disabled={isUploadingLogo}
            >
              {isUploadingLogo ? (
                <View style={styles.imagePlaceholder}>
                  <ActivityIndicator size="large" color={mutedColor} />
                </View>
              ) : (localLogoUri || companyLogo) ? (
                <Image source={{ uri: localLogoUri || companyLogo || '' }} style={styles.logoImage} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <MaterialIcons name="add-a-photo" size={40} color={mutedColor} />
                  <Text style={[styles.imagePlaceholderText, { color: mutedColor }]}>
                    {t('companyProfile.uploadLogo')}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Company Name */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('companyProfile.name')} *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: cardColor, color: textColor }]}
              value={companyName}
              onChangeText={setCompanyName}
              placeholder={t('companyProfile.namePlaceholder')}
              placeholderTextColor={mutedColor}
            />
          </View>

          {/* Company Website */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('companyProfile.website')}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: cardColor, color: textColor }]}
              value={companyWebsite}
              onChangeText={setCompanyWebsite}
              placeholder={t('companyProfile.websitePlaceholder')}
              placeholderTextColor={mutedColor}
              keyboardType="url"
              autoCapitalize="none"
            />
          </View>

          {/* Company Description */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('companyProfile.description')}</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: cardColor, color: textColor }]}
              value={companyDescription}
              onChangeText={setCompanyDescription}
              placeholder={t('companyProfile.descriptionPlaceholder')}
              placeholderTextColor={mutedColor}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
          </View>

          {/* Company Vision */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('companyProfile.vision')}</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: cardColor, color: textColor }]}
              value={companyVision}
              onChangeText={setCompanyVision}
              placeholder={t('companyProfile.visionPlaceholder')}
              placeholderTextColor={mutedColor}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Company Address */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('companyProfile.address')}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: cardColor, color: textColor }]}
              value={companyAddress}
              onChangeText={setCompanyAddress}
              placeholder={t('companyProfile.addressPlaceholder')}
              placeholderTextColor={mutedColor}
            />
          </View>

          {/* Company Contact */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('companyProfile.contact')}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: cardColor, color: textColor }]}
              value={companyContact}
              onChangeText={setCompanyContact}
              placeholder={t('companyProfile.contactPlaceholder')}
              placeholderTextColor={mutedColor}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Company Video */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: textColor }]}>{t('companyProfile.video')}</Text>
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
                    {localVideoUri ? t('companyProfile.videoReady') : t('companyProfile.videoSelected')}
                  </Text>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.videoPickerButton}
                onPress={showVideoOptions}
                disabled={isUploadingVideo}
              >
                {isUploadingVideo ? (
                  <View style={styles.videoUploading}>
                    <ActivityIndicator size="large" color="#007AFF" />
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
                      {t('companyProfile.uploadVideo')}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, (isUploadingVideo || isUploadingLogo) && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isUploadingVideo || isUploadingLogo}
          >
            {(isUploadingVideo || isUploadingLogo) ? (
              <ActivityIndicator color="#fff" />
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
    minHeight: 120,
  },
  imagePickerButton: {
    width: 120,
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#E5E5E5',
    borderStyle: 'dashed',
  },
  logoImage: {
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
  },
  videoPreviewContainer: {
    width: '100%',
    aspectRatio: 9 / 16,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  videoPreview: {
    width: '100%',
    height: '100%',
  },
  videoPlayOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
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
    backgroundColor: '#999',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

