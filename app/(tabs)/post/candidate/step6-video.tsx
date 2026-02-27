import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Video, ResizeMode } from 'expo-av';

const TOTAL_STEPS = 8; // 移除 Questions 步骤
const CURRENT_STEP = 6;

export default function Step6VideoScreen() {
  const { resumeId } = useLocalSearchParams<{ resumeId: string }>();
  const { currentResume, updateResume, resumes } = useResumeStore();
  const { t } = useTranslation();

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');

  // Find the resume from store
  const resume = currentResume || resumes.find(r => r.id === resumeId);

  const [videoUri, setVideoUri] = useState(resume?.videoUri || '');
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<Video>(null);

  // Sync videoUri when resume data changes
  useEffect(() => {
    if (resume?.videoUri) {
      console.log('[Step6-Video] Loading video from resume:', resume.videoUri);
      setVideoUri(resume.videoUri);
    }
  }, [resume?.id]);

  const pickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Please grant permission to access your videos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      quality: 1,
      videoMaxDuration: 60,
    });

    if (!result.canceled && result.assets[0]) {
      setVideoUri(result.assets[0].uri);
    }
  };

  const recordVideo = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Please grant permission to use the camera');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      quality: 1,
      videoMaxDuration: 60,
    });

    if (!result.canceled && result.assets[0]) {
      setVideoUri(result.assets[0].uri);
    }
  };

  const removeVideo = () => {
    setVideoUri('');
  };

  const togglePlayback = async () => {
    if (videoRef.current) {
      if (isPlaying) {
        await videoRef.current.pauseAsync();
      } else {
        await videoRef.current.playAsync();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleContinue = () => {
    if (resumeId && resume) {
      updateResume(resumeId, { videoUri, currentStep: CURRENT_STEP + 1 });
    }
    // 跳过 Questions 步骤，直接到 Verification
    router.push(`/(tabs)/post/candidate/step8-verification?resumeId=${resumeId}` as any);
  };

  const handleSkip = () => {
    if (resumeId && resume) {
      updateResume(resumeId, { currentStep: CURRENT_STEP + 1 });
    }
    // 跳过 Questions 步骤，直接到 Verification
    router.push(`/(tabs)/post/candidate/step8-verification?resumeId=${resumeId}` as any);
  };

  const handleBack = () => {
    // Save current content before going back
    if (resumeId && resume && videoUri) {
      updateResume(resumeId, { videoUri });
    }
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Progress */}
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { backgroundColor: borderColor }]}>
            <View style={[styles.progressFill, { width: `${(CURRENT_STEP / TOTAL_STEPS) * 100}%`, backgroundColor: primaryColor }]} />
          </View>
          <Text style={[styles.progressText, { color: textColor }]}>
            Step {CURRENT_STEP} / {TOTAL_STEPS}
          </Text>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>
            {t('cvSteps.video')}
          </Text>
          <Text style={[styles.subtitle, { color: textColor, opacity: 0.6 }]}>
            Record or upload a short video introduction (optional)
          </Text>
        </View>

        {/* Video Area */}
        {videoUri ? (
          <View style={[styles.videoContainer, { borderColor }]}>
            <Video
              ref={videoRef}
              source={{ uri: videoUri }}
              style={styles.video}
              resizeMode={ResizeMode.COVER}
              isLooping
              onPlaybackStatusUpdate={(status) => {
                if (status.isLoaded) {
                  setIsPlaying(status.isPlaying);
                }
              }}
            />
            <TouchableOpacity style={styles.playButton} onPress={togglePlayback}>
              <Ionicons
                name={isPlaying ? 'pause-circle' : 'play-circle'}
                size={64}
                color="white"
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.removeButton} onPress={removeVideo}>
              <Ionicons name="close-circle" size={32} color="#DC2626" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.uploadArea, { borderColor: primaryColor }]}>
            <Ionicons name="videocam-outline" size={48} color={primaryColor} />
            <Text style={[styles.uploadText, { color: textColor }]}>
              Add a video introduction
            </Text>
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={[styles.uploadButton, { backgroundColor: primaryColor }]}
                onPress={recordVideo}
              >
                <Ionicons name="camera" size={20} color="white" />
                <Text style={styles.uploadButtonText}>Record</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.uploadButton, { backgroundColor: cardColor, borderColor, borderWidth: 1 }]}
                onPress={pickVideo}
              >
                <Ionicons name="folder-open" size={20} color={textColor} />
                <Text style={[styles.uploadButtonText, { color: textColor }]}>Upload</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Tips */}
        <View style={[styles.tipsCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.tipsTitle, { color: textColor }]}>
            💡 Tips for a great video
          </Text>
          <Text style={[styles.tipText, { color: textColor, opacity: 0.7 }]}>
            • Keep it under 60 seconds
          </Text>
          <Text style={[styles.tipText, { color: textColor, opacity: 0.7 }]}>
            • Introduce yourself and your experience
          </Text>
          <Text style={[styles.tipText, { color: textColor, opacity: 0.7 }]}>
            • Speak clearly and look at the camera
          </Text>
          <Text style={[styles.tipText, { color: textColor, opacity: 0.7 }]}>
            • Good lighting makes a difference
          </Text>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Buttons - 没有视频时显示 Back+Skip，有视频时显示 Back+Continue */}
      <View style={[styles.bottomBar, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
        <TouchableOpacity
          style={[styles.backButton, { borderColor }]}
          onPress={handleBack}
        >
          <Text style={[styles.backButtonText, { color: textColor }]}>
            {t('cvSteps.back')}
          </Text>
        </TouchableOpacity>

        {videoUri ? (
          <TouchableOpacity
            style={[styles.continueButton, { backgroundColor: primaryColor }]}
            onPress={handleContinue}
          >
            <Text style={styles.continueButtonText}>
              {t('cvSteps.continue')}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.skipButton, { borderColor }]}
            onPress={handleSkip}
          >
            <Text style={[styles.skipButtonText, { color: textColor }]}>
              Skip
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  progressContainer: { marginBottom: 24 },
  progressBar: { height: 4, borderRadius: 2, marginBottom: 8 },
  progressFill: { height: '100%', borderRadius: 2 },
  progressText: { fontSize: 12, textAlign: 'center' },
  header: { marginBottom: 24 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 8 },
  subtitle: { fontSize: 16 },
  videoContainer: { height: 280, borderRadius: 12, borderWidth: 1, overflow: 'hidden', marginBottom: 24, position: 'relative' },
  video: { width: '100%', height: '100%' },
  playButton: { position: 'absolute', top: '50%', left: '50%', transform: [{ translateX: -32 }, { translateY: -32 }] },
  removeButton: { position: 'absolute', top: 12, right: 12 },
  uploadArea: { height: 200, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  uploadText: { fontSize: 16, marginTop: 12, marginBottom: 16 },
  buttonRow: { flexDirection: 'row', gap: 12 },
  uploadButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8, gap: 8 },
  uploadButtonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  tipsCard: { borderRadius: 12, borderWidth: 1, padding: 16 },
  tipsTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  tipText: { fontSize: 14, marginBottom: 4 },
  bottomBar: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1 },
  backButton: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 16, alignItems: 'center' },
  backButtonText: { fontSize: 16, fontWeight: '600' },
  skipButton: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 16, alignItems: 'center' },
  skipButtonText: { fontSize: 16, fontWeight: '600' },
  continueButton: { flex: 2, borderRadius: 8, padding: 16, alignItems: 'center' },
  continueButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

