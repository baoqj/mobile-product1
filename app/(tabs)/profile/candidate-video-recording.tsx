import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Animated,
  Alert,
  ActivityIndicator,
  PanResponder,
  Platform,
  NativeModules,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { generateCandidatePrompt, CandidateProfileContext } from '@/src/services/groq-ai';

const { width, height } = Dimensions.get('window');

// Get system language
const getSystemLanguage = (): string => {
  const locale = Platform.OS === 'ios'
    ? NativeModules.SettingsManager?.settings?.AppleLocale ||
      NativeModules.SettingsManager?.settings?.AppleLanguages?.[0]
    : NativeModules.I18nManager?.localeIdentifier;

  if (locale?.startsWith('zh')) return 'zh';
  if (locale?.startsWith('fr')) return 'fr';
  if (locale?.startsWith('es')) return 'es';
  return 'en';
};

// Supported languages
const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
];

// Candidate keyword categories
const KEYWORD_CATEGORIES = [
  {
    title: 'Professional Title',
    keywords: ['Software Engineer', 'Product Manager', 'Designer', 'Data Analyst', 'Marketing Manager'],
  },
  {
    title: 'Skills',
    keywords: ['React', 'TypeScript', 'Python', 'SQL', 'AWS', 'Figma', 'Communication', 'Leadership'],
  },
  {
    title: 'Experience Level',
    keywords: ['Entry-level', '2-3 years', '5+ years', 'Senior', 'Lead', 'Manager'],
  },
  {
    title: 'Education',
    keywords: ['Bachelor\'s Degree', 'Master\'s Degree', 'PhD', 'Self-taught', 'Bootcamp'],
  },
  {
    title: 'Strengths',
    keywords: ['Problem-solving', 'Team player', 'Creative', 'Detail-oriented', 'Fast learner'],
  },
  {
    title: 'Career Goals',
    keywords: ['Growth', 'Leadership', 'Innovation', 'Impact', 'Work-life balance'],
  },
];

export default function CandidateVideoRecordingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    name?: string;
    title?: string;
    bio?: string;
    skills?: string;
    education?: string;
    experience?: string;
    languages?: string;
  }>();

  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [isRecording, setIsRecording] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedVideoUri, setRecordedVideoUri] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [showPrompt, setShowPrompt] = useState(true);
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [promptText, setPromptText] = useState(
    'Introduce yourself and highlight your key skills and experience. Share what makes you unique and what you\'re looking for in your next role.'
  );

  // AI keyword panel state
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [selectedKeywords, setSelectedKeywords] = useState<Record<string, string[]>>({});
  const [selectedLanguage, setSelectedLanguage] = useState<string>(getSystemLanguage());

  // Prompt area state
  const [promptFontSize, setPromptFontSize] = useState(16);
  const [promptHeight, setPromptHeight] = useState(height * 0.3);
  const [showPromptMinimized, setShowPromptMinimized] = useState(false);
  const promptHeightAnim = useRef(new Animated.Value(height * 0.3)).current;

  const recordButtonScale = useRef(new Animated.Value(1)).current;
  const timerInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoRef = useRef<any>(null);
  const cameraReadyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!permission) {
      requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    setIsCameraReady(false);
    cameraReadyTimeoutRef.current = setTimeout(() => {
      if (!isCameraReady) {
        setIsCameraReady(true);
      }
    }, 3000);

    return () => {
      if (timerInterval.current) clearInterval(timerInterval.current);
      if (cameraReadyTimeoutRef.current) clearTimeout(cameraReadyTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (recordedVideoUri) {
      setIsVideoLoaded(false);
    } else {
      setIsCameraReady(false);
      setIsVideoLoaded(false);
      if (cameraReadyTimeoutRef.current) clearTimeout(cameraReadyTimeoutRef.current);
      cameraReadyTimeoutRef.current = setTimeout(() => {
        setIsCameraReady(true);
      }, 3000);
    }
  }, [recordedVideoUri]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleRecordPress = async () => {
    if (recordedVideoUri) {
      setRecordedVideoUri(null);
      setRecordingTime(0);
      setIsPlaying(false);
      setIsVideoLoaded(false);
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
        timerInterval.current = null;
      }
      return;
    }

    if (!cameraRef.current || !isCameraReady) {
      if (!isRecording) {
        Alert.alert('Camera not ready', 'Please wait for the camera to initialize');
      }
      return;
    }

    if (isRecording) {
      try {
        cameraRef.current.stopRecording();
        setIsRecording(false);
        if (timerInterval.current) clearInterval(timerInterval.current);
        Animated.spring(recordButtonScale, { toValue: 1, useNativeDriver: true }).start();
      } catch (error) {
        console.error('Error stopping recording:', error);
        setIsRecording(false);
        if (timerInterval.current) clearInterval(timerInterval.current);
      }
    } else {
      try {
        setIsRecording(true);
        setRecordingTime(0);
        timerInterval.current = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
        Animated.spring(recordButtonScale, { toValue: 0.8, useNativeDriver: true }).start();
        await new Promise(resolve => setTimeout(resolve, 600));
        if (!cameraRef.current) throw new Error('Camera reference lost');
        const video = await cameraRef.current.recordAsync({ maxDuration: 60 });
        setIsRecording(false);
        if (timerInterval.current) {
          clearInterval(timerInterval.current);
          timerInterval.current = null;
        }
        if (video) {
          setRecordedVideoUri(video.uri);
          setIsVideoLoaded(false);
          setIsPlaying(false);
        }
      } catch (error) {
        console.error('Error recording video:', error);
        Alert.alert('Error', 'Failed to record video. Please try again.');
        setIsRecording(false);
        if (timerInterval.current) clearInterval(timerInterval.current);
        Animated.spring(recordButtonScale, { toValue: 1, useNativeDriver: true }).start();
      }
    }
  };

  const handleSwitchCamera = () => setFacing(current => (current === 'back' ? 'front' : 'back'));

  const handleCameraReady = useCallback(() => {
    if (cameraReadyTimeoutRef.current) clearTimeout(cameraReadyTimeoutRef.current);
    setIsCameraReady(true);
  }, []);

  const handleTogglePrompt = () => {
    if (showPromptMinimized) {
      setShowPromptMinimized(false);
      setShowPrompt(true);
    } else {
      setShowPrompt(false);
      setShowPromptMinimized(true);
    }
  };

  const handleMinimizePrompt = () => {
    setShowPrompt(false);
    setShowPromptMinimized(true);
  };

  const handleRestorePrompt = () => {
    setShowPrompt(true);
    setShowPromptMinimized(false);
  };

  const handleIncreaseFontSize = () => setPromptFontSize(prev => Math.min(prev + 2, 24));
  const handleDecreaseFontSize = () => setPromptFontSize(prev => Math.max(prev - 2, 12));

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        const newHeight = promptHeight - gestureState.dy;
        const clampedHeight = Math.max(200, Math.min(height - 200, newHeight));
        promptHeightAnim.setValue(clampedHeight);
      },
      onPanResponderRelease: (_, gestureState) => {
        const newHeight = promptHeight - gestureState.dy;
        const clampedHeight = Math.max(200, Math.min(height - 200, newHeight));
        setPromptHeight(clampedHeight);
        Animated.spring(promptHeightAnim, { toValue: clampedHeight, useNativeDriver: false }).start();
      },
    })
  ).current;

  const handleToggleAIPanel = () => {
    setShowAIPanel(prev => !prev);
    if (showAIPanel) setShowPrompt(false);
  };

  const handleKeywordToggle = (category: string, keyword: string) => {
    setSelectedKeywords(prev => {
      const categoryKeywords = prev[category] || [];
      const isSelected = categoryKeywords.includes(keyword);
      if (isSelected) {
        return { ...prev, [category]: categoryKeywords.filter(k => k !== keyword) };
      } else {
        return { ...prev, [category]: [...categoryKeywords, keyword] };
      }
    });
  };

  const handleGeneratePromptFromKeywords = async () => {
    const allKeywords: string[] = [];
    Object.values(selectedKeywords).forEach(keywords => allKeywords.push(...keywords));
    if (allKeywords.length === 0) {
      Alert.alert('No keywords selected', 'Please select at least one keyword to generate a prompt.');
      return;
    }
    setIsGeneratingPrompt(true);
    setShowAIPanel(false);
    setShowPrompt(true);
    setShowPromptMinimized(false);
    try {
      const keywordsByCategory: Record<string, string[]> = {};
      KEYWORD_CATEGORIES.forEach(cat => {
        const keywords = selectedKeywords[cat.title] || [];
        if (keywords.length > 0) keywordsByCategory[cat.title] = keywords;
      });
      const context: CandidateProfileContext = {
        name: params.name,
        title: params.title || keywordsByCategory['Professional Title']?.[0],
        bio: params.bio,
        skills: params.skills || keywordsByCategory['Skills']?.join(', '),
        education: params.education || keywordsByCategory['Education']?.[0],
        experience: params.experience || keywordsByCategory['Experience Level']?.[0],
        languages: params.languages,
        keywords: keywordsByCategory,
        language: selectedLanguage,
      };
      const generatedPrompt = await generateCandidatePrompt(context);
      setPromptText(generatedPrompt);
    } catch (error) {
      console.error('Error generating prompt:', error);
      Alert.alert('Error', 'Failed to generate prompt. Please try again.');
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const handleGeneratePrompt = async () => {
    setIsGeneratingPrompt(true);
    setShowPrompt(true);
    setShowPromptMinimized(false);
    try {
      const context: CandidateProfileContext = {
        name: params.name,
        title: params.title,
        bio: params.bio,
        skills: params.skills,
        education: params.education,
        experience: params.experience,
        languages: params.languages,
        language: selectedLanguage,
      };
      const generatedPrompt = await generateCandidatePrompt(context);
      setPromptText(generatedPrompt);
    } catch (error) {
      console.error('Error generating prompt:', error);
      Alert.alert('Error', 'Failed to generate prompt. Please try again.');
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const handleVideoPress = async () => {
    if (!videoRef.current || !isVideoLoaded) return;
    try {
      const status = await videoRef.current.getStatusAsync();
      if (!status.isLoaded) return;
      if (status.isPlaying) {
        await videoRef.current.pauseAsync();
      } else {
        await videoRef.current.playAsync();
      }
    } catch (error) {
      console.error('Error toggling video playback:', error);
    }
  };

  const handleSaveVideo = () => {
    if (recordedVideoUri) {
      console.log('📹 [RECORDING] Saving video and navigating back...');
      console.log('📹 [RECORDING] Video URI:', recordedVideoUri);
      // Navigate back to candidate profile with the recorded video URI
      router.replace({
        pathname: '/(tabs)/profile/candidate-profile',
        params: { recordedVideoUri: recordedVideoUri },
      });
    } else {
      console.warn('⚠️ [RECORDING] No video URI to save');
    }
  };

  if (!permission) {
    return <View style={styles.container}><Text>Requesting camera permission...</Text></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>Camera permission is required</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* Camera or Video Preview */}
      {recordedVideoUri ? (
        <>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={handleVideoPress} activeOpacity={1}>
            <Video
              ref={videoRef}
              source={{ uri: recordedVideoUri }}
              style={StyleSheet.absoluteFill}
              resizeMode={ResizeMode.COVER}
              isLooping={false}
              shouldPlay={false}
              onLoad={() => setIsVideoLoaded(true)}
              onPlaybackStatusUpdate={(status: any) => {
                if (status.isLoaded) {
                  if (!isVideoLoaded) setIsVideoLoaded(true);
                  if (status.isPlaying !== isPlaying) setIsPlaying(status.isPlaying);
                  if (status.didJustFinish) {
                    setIsPlaying(false);
                    videoRef.current?.setPositionAsync(0);
                  }
                }
              }}
            />
          </TouchableOpacity>
          {!isVideoLoaded && (
            <View style={styles.videoLoadingContainer}>
              <ActivityIndicator size="large" color="white" />
              <Text style={styles.videoLoadingText}>Loading video...</Text>
            </View>
          )}
        </>
      ) : (
        <CameraView
          key={`camera-${facing}`}
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
          mode="video"
          onCameraReady={handleCameraReady}
        />
      )}

      {/* UI Overlay */}
      <View style={styles.overlay} pointerEvents="box-none">
        {/* Top Controls */}
        <View style={styles.topControls}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={32} color="white" />
          </TouchableOpacity>
          <View style={styles.recordingIndicator}>
            {isRecording && <View style={styles.redDot} />}
            <Text style={styles.timerText}>{formatTime(recordingTime)}</Text>
            {isRecording && <Text style={styles.recText}>REC</Text>}
          </View>
          <TouchableOpacity
            style={[styles.aiButton, showAIPanel && styles.aiButtonActive]}
            onPress={handleToggleAIPanel}
          >
            <Ionicons name="sparkles" size={24} color={showAIPanel ? '#FFD700' : 'white'} />
          </TouchableOpacity>
        </View>

        {/* Middle Area */}
        <View style={styles.middleArea}>
          {/* AI Panel */}
          {showAIPanel && !recordedVideoUri && (
            <View style={styles.aiPanel}>
              <View style={styles.aiPanelHeader}>
                <Text style={styles.aiPanelTitle}>Select Keywords for AI Prompt</Text>
                <TouchableOpacity onPress={handleToggleAIPanel}>
                  <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.aiPanelScroll} showsVerticalScrollIndicator={false}>
                {/* Language Selector */}
                <View style={styles.languageSelector}>
                  <Text style={styles.languageSelectorLabel}>Language:</Text>
                  <View style={styles.languageButtons}>
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <TouchableOpacity
                        key={lang.code}
                        style={[styles.languageButton, selectedLanguage === lang.code && styles.languageButtonSelected]}
                        onPress={() => setSelectedLanguage(lang.code)}
                      >
                        <Text style={styles.languageFlag}>{lang.flag}</Text>
                        <Text style={[styles.languageButtonText, selectedLanguage === lang.code && styles.languageButtonTextSelected]}>
                          {lang.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                {KEYWORD_CATEGORIES.map((category) => (
                  <View key={category.title} style={styles.categorySection}>
                    <Text style={styles.categoryTitle}>{category.title}</Text>
                    <View style={styles.keywordsContainer}>
                      {category.keywords.map((keyword) => {
                        const isSelected = selectedKeywords[category.title]?.includes(keyword);
                        return (
                          <TouchableOpacity
                            key={keyword}
                            style={[styles.keywordChip, isSelected && styles.keywordChipSelected]}
                            onPress={() => handleKeywordToggle(category.title, keyword)}
                          >
                            <Text style={[styles.keywordText, isSelected && styles.keywordTextSelected]}>{keyword}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </ScrollView>
              <TouchableOpacity style={styles.generateButton} onPress={handleGeneratePromptFromKeywords} disabled={isGeneratingPrompt}>
                {isGeneratingPrompt ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={20} color="white" />
                    <Text style={styles.generateButtonText}>Generate Prompt</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Prompt Overlay */}
          {showPrompt && !recordedVideoUri && !showAIPanel && (
            <Animated.View style={[styles.promptOverlay, { height: promptHeightAnim }]}>
              <View {...panResponder.panHandlers} style={styles.promptDragHandle}>
                <View style={styles.promptDragBar} />
              </View>
              <View style={styles.promptControls}>
                <View style={styles.fontSizeControls}>
                  <TouchableOpacity style={styles.fontSizeButton} onPress={handleDecreaseFontSize}>
                    <Ionicons name="remove" size={18} color="white" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.fontSizeButton} onPress={handleIncreaseFontSize}>
                    <Ionicons name="add" size={18} color="white" />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity style={styles.promptCloseButton} onPress={handleMinimizePrompt}>
                  <Ionicons name="close" size={20} color="white" />
                </TouchableOpacity>
              </View>
              {isGeneratingPrompt ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="white" />
                  <Text style={styles.loadingText}>Generating prompt...</Text>
                </View>
              ) : (
                <ScrollView style={styles.promptScrollView} contentContainerStyle={styles.promptContent} showsVerticalScrollIndicator={false}>
                  <Text style={[styles.promptText, { fontSize: promptFontSize }]}>{promptText}</Text>
                </ScrollView>
              )}
            </Animated.View>
          )}

          {/* Restore Prompt Button */}
          {showPromptMinimized && !recordedVideoUri && !showAIPanel && (
            <TouchableOpacity style={styles.restorePromptButton} onPress={handleRestorePrompt}>
              <Ionicons name="chatbox-ellipses-outline" size={24} color="white" />
            </TouchableOpacity>
          )}

          {/* Play Button for Video Preview */}
          {recordedVideoUri && (
            <View style={styles.playButtonContainer} pointerEvents="none">
              {!isPlaying && <Ionicons name="play-circle" size={80} color="white" />}
            </View>
          )}
        </View>

        {/* Bottom Controls */}
        <View style={styles.bottomControls}>
          <View style={styles.sideButtonContainer}>
            {recordedVideoUri ? (
              <TouchableOpacity style={styles.smallButton} onPress={() => router.back()}>
                <Ionicons name="close" size={28} color="white" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.smallButton, (!isCameraReady || isRecording) && styles.smallButtonDisabled]}
                onPress={handleSwitchCamera}
                disabled={!isCameraReady || isRecording}
              >
                <Ionicons name="camera-reverse-outline" size={28} color={(!isCameraReady || isRecording) ? 'rgba(255, 255, 255, 0.3)' : 'white'} />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.recordButtonContainer}>
            <Animated.View style={{ transform: [{ scale: recordButtonScale }] }}>
              <TouchableOpacity
                style={[
                  styles.recordButton,
                  isRecording && styles.recordButtonActive,
                  recordedVideoUri && styles.recordButtonRetake,
                  !isCameraReady && !recordedVideoUri && styles.recordButtonDisabled,
                ]}
                onPress={handleRecordPress}
                activeOpacity={0.8}
                disabled={!isCameraReady && !recordedVideoUri}
              >
                {recordedVideoUri ? (
                  <Ionicons name="refresh" size={40} color="white" />
                ) : (
                  <View style={[styles.recordButtonInner, isRecording && styles.recordButtonInnerActive]} />
                )}
              </TouchableOpacity>
            </Animated.View>
          </View>
          <View style={styles.sideButtonContainer}>
            {recordedVideoUri ? (
              <TouchableOpacity style={styles.smallButton} onPress={handleSaveVideo}>
                <Ionicons name="checkmark" size={28} color="white" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.smallButton, !isCameraReady && styles.smallButtonDisabled]}
                onPress={handleGeneratePrompt}
                disabled={!isCameraReady}
              >
                <Ionicons name="bulb-outline" size={28} color={!isCameraReady ? 'rgba(255, 255, 255, 0.3)' : 'white'} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Camera Loading Overlay */}
      {!isCameraReady && !recordedVideoUri && (
        <View style={styles.loadingOverlay} pointerEvents="auto">
          <ActivityIndicator size="large" color="white" />
          <Text style={styles.loadingText}>Initializing camera...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 10, justifyContent: 'space-between' },
  topControls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 50, paddingHorizontal: 20, paddingBottom: 20 },
  backButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  recordingIndicator: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  redDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#FF0000' },
  timerText: { color: 'white', fontSize: 18, fontWeight: '600', fontFamily: 'monospace' },
  recText: { color: '#FF0000', fontSize: 16, fontWeight: '700' },
  aiButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  aiButtonActive: { backgroundColor: 'rgba(255, 215, 0, 0.2)', borderRadius: 22 },
  middleArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  aiPanel: { position: 'absolute', top: 20, left: 16, right: 16, bottom: 20, backgroundColor: 'rgba(0, 0, 0, 0.85)', borderRadius: 16, padding: 16, maxHeight: height * 0.7 },
  aiPanelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.2)' },
  aiPanelTitle: { color: 'white', fontSize: 18, fontWeight: '600' },
  languageSelector: { marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.2)' },
  languageSelectorLabel: { color: 'white', fontSize: 14, fontWeight: '600', marginBottom: 8 },
  languageButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  languageButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255, 255, 255, 0.15)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.3)', gap: 4 },
  languageButtonSelected: { backgroundColor: '#0047AB', borderColor: '#0066FF' },
  languageFlag: { fontSize: 16 },
  languageButtonText: { color: 'white', fontSize: 12 },
  languageButtonTextSelected: { fontWeight: '600' },
  aiPanelScroll: { flex: 1 },
  categorySection: { marginBottom: 20 },
  categoryTitle: { color: '#FFD700', fontSize: 14, fontWeight: '600', marginBottom: 8 },
  keywordsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  keywordChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255, 255, 255, 0.15)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.3)' },
  keywordChipSelected: { backgroundColor: '#0047AB', borderColor: '#0066FF' },
  keywordText: { color: 'white', fontSize: 13 },
  keywordTextSelected: { color: 'white', fontWeight: '600' },
  generateButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFD700', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 24, marginTop: 12, gap: 8 },
  generateButtonText: { color: '#000', fontSize: 16, fontWeight: '600' },
  promptOverlay: { position: 'absolute', bottom: 20, left: 16, right: 16, backgroundColor: 'rgba(0, 0, 0, 0.75)', borderRadius: 12, overflow: 'hidden' },
  promptDragHandle: { width: '100%', height: 32, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  promptDragBar: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, 0.5)' },
  promptControls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, backgroundColor: 'rgba(0, 0, 0, 0.3)' },
  fontSizeControls: { flexDirection: 'row', gap: 8 },
  fontSizeButton: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255, 255, 255, 0.2)', justifyContent: 'center', alignItems: 'center' },
  promptCloseButton: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255, 255, 255, 0.2)', justifyContent: 'center', alignItems: 'center' },
  promptScrollView: { flex: 1, paddingHorizontal: 16, paddingVertical: 12 },
  promptContent: { flexGrow: 1 },
  promptText: { color: 'white', lineHeight: 24, textAlign: 'center' },
  restorePromptButton: { position: 'absolute', right: 20, bottom: 120, width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'rgba(255, 255, 255, 0.3)' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: 'white', fontSize: 14 },
  bottomControls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 30, paddingBottom: 40 },
  sideButtonContainer: { width: 80, alignItems: 'center', justifyContent: 'center' },
  recordButtonContainer: { alignItems: 'center', justifyContent: 'center' },
  smallButton: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255, 255, 255, 0.2)', justifyContent: 'center', alignItems: 'center' },
  smallButtonDisabled: { backgroundColor: 'rgba(255, 255, 255, 0.05)', opacity: 0.5 },
  recordButton: { width: 84, height: 84, borderRadius: 42, backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center', borderWidth: 5, borderColor: 'rgba(255, 255, 255, 0.4)' },
  recordButtonActive: { borderColor: 'rgba(255, 0, 0, 0.6)' },
  recordButtonRetake: { borderColor: 'rgba(255, 152, 0, 0.6)' },
  recordButtonDisabled: { borderColor: 'rgba(255, 255, 255, 0.2)' },
  recordButtonInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'white' },
  recordButtonInnerActive: { width: 32, height: 32, borderRadius: 4, backgroundColor: '#FF0000' },
  playButtonContainer: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0, 0, 0, 0.8)', justifyContent: 'center', alignItems: 'center', zIndex: 20, gap: 12 },
  permissionText: { color: 'white', fontSize: 16, marginBottom: 20, textAlign: 'center' },
  permissionButton: { backgroundColor: '#007AFF', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  permissionButtonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  videoLoadingContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.7)', zIndex: 10 },
  videoLoadingText: { color: 'white', fontSize: 16, marginTop: 12 },
});

