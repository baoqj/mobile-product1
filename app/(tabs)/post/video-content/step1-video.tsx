import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Dimensions, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useTranslation } from '@/src/i18n';
import * as JDGenAPI from '@/src/services/jd-generator-api';

const { width } = Dimensions.get('window');

export default function VideoContentStep1Screen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const backgroundColor = useThemeColor({}, 'background');
  const { user } = useAuthStore();
  const { updateVideoContentFormData, videoContentFormData, resetVideoContentFormData } = usePostStore();
  const cameraRef = useRef<CameraView>(null);
  const videoRef = useRef<Video>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [uploadedVideo, setUploadedVideo] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [videoMetadata, setVideoMetadata] = useState<{ aspectRatio: number | null; duration: number | null }>({ aspectRatio: null, duration: null });
  const hasExtractedMetadata = useRef(false);

  useEffect(() => { if (!permission) requestPermission(); }, [permission]);

  useFocusEffect(
    React.useCallback(() => {
      if (!videoContentFormData.videoUri) {
        resetVideoContentFormData();
      } else {
        setRecordedVideo(videoContentFormData.videoUri);
        if (videoContentFormData.aspectRatio && videoContentFormData.duration) {
          setVideoMetadata({ aspectRatio: videoContentFormData.aspectRatio, duration: videoContentFormData.duration });
          hasExtractedMetadata.current = true;
        }
      }
    }, [videoContentFormData.videoUri])
  );

  const handleStartRecording = async () => {
    if (!cameraRef.current) return;
    try {
      setIsRecording(true);
      const video = await cameraRef.current.recordAsync({ maxDuration: 180 });
      if (video?.uri) { setRecordedVideo(video.uri); setShowCamera(false); hasExtractedMetadata.current = false; }
    } catch (error) { console.error('Recording error:', error); Alert.alert('Error', 'Failed to record video'); }
    finally { setIsRecording(false); }
  };

  const handleStopRecording = () => { if (cameraRef.current && isRecording) cameraRef.current.stopRecording(); };

  const handlePickVideo = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'video/*', copyToCacheDirectory: true });
      if (!result.canceled && result.assets[0]) {
        setUploadedVideo(result.assets[0]); setRecordedVideo(result.assets[0].uri); setShowCamera(false); hasExtractedMetadata.current = false;
      }
    } catch (error) { console.error('Pick video error:', error); Alert.alert('Error', 'Failed to pick video'); }
  };

  const handlePlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded && !hasExtractedMetadata.current) {
      const duration = status.durationMillis ? status.durationMillis / 1000 : null;
      // Get aspect ratio from video's natural size
      let aspectRatio = 0.5625; // Default to 9:16 (vertical video)
      if (status.naturalSize && status.naturalSize.width && status.naturalSize.height) {
        aspectRatio = status.naturalSize.width / status.naturalSize.height;
        console.log('📐 Video dimensions:', status.naturalSize.width, 'x', status.naturalSize.height, '=> aspectRatio:', aspectRatio);
      }
      setVideoMetadata({ aspectRatio, duration });
      hasExtractedMetadata.current = true;
    }
    if (status.isLoaded) setIsPlaying(status.isPlaying);
  };

  const handleUploadVideo = async () => {
    if (!recordedVideo) return;
    setIsUploading(true); setUploadProgress(0); setProcessingStatus('Uploading video...');
    try {
      const result = await JDGenAPI.uploadVideoWithProgress(recordedVideo, (p) => setUploadProgress(p), (s) => setProcessingStatus(s));
      if (result.success && result.videoUrl) {
        const ownerRole = user?.role === 'recruiter' ? 'recruiter' : 'candidate';
        updateVideoContentFormData({
          videoUri: recordedVideo, videoUrl: result.videoUrl, thumbnailUrl: result.thumbnailUrl,
          aspectRatio: videoMetadata.aspectRatio, duration: videoMetadata.duration,
          ownerRole, videoType: ownerRole === 'recruiter' ? 'my_company' : 'my_skill',
        });
        router.push('/(tabs)/post/video-content/step2-ai-generate' as any);
      } else { throw new Error(result.error || 'Upload failed'); }
    } catch (error: any) { console.error('Upload error:', error); Alert.alert('Upload Failed', error.message || 'Failed to upload video'); }
    finally { setIsUploading(false); setProcessingStatus(''); }
  };

  const toggleCameraFacing = () => setFacing(c => c === 'back' ? 'front' : 'back');
  const handleRecordAgain = () => { setRecordedVideo(null); setUploadedVideo(null); setShowCamera(true); hasExtractedMetadata.current = false; setVideoMetadata({ aspectRatio: null, duration: null }); };
  const handleBack = () => router.back();

  if (!permission) return <View style={[styles.container, { backgroundColor }]}><ActivityIndicator size="large" color="#0047AB" /></View>;
  if (!permission.granted) return (
    <View style={[styles.container, { backgroundColor }]}>
      <View style={styles.permissionContainer}>
        <Ionicons name="camera-outline" size={64} color="#999" />
        <Text style={styles.permissionText}>Camera permission is required</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}><Text style={styles.permissionButtonText}>Grant Permission</Text></TouchableOpacity>
      </View>
    </View>
  );

  if (showCamera) return (
    <View style={[styles.container, { backgroundColor: '#000' }]}>
      <CameraView ref={cameraRef} style={styles.camera} facing={facing} mode="video">
        <View style={styles.cameraOverlay}>
          <TouchableOpacity style={styles.backButton} onPress={() => setShowCamera(false)}><Ionicons name="close" size={28} color="#FFF" /></TouchableOpacity>
          <View style={styles.cameraControls}>
            <TouchableOpacity style={styles.flipButton} onPress={toggleCameraFacing}><Ionicons name="camera-reverse" size={28} color="#FFF" /></TouchableOpacity>
            <TouchableOpacity style={[styles.recordButton, isRecording && styles.recordingButton]} onPress={isRecording ? handleStopRecording : handleStartRecording}>
              {isRecording ? <View style={styles.stopIcon} /> : <View style={styles.recordIcon} />}
            </TouchableOpacity>
            <View style={{ width: 48 }} />
          </View>
        </View>
      </CameraView>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}><Ionicons name="arrow-back" size={24} color="#333" /></TouchableOpacity>
          <Text style={styles.headerTitle}>{t('post.postVideoContent')}</Text>
          <View style={{ width: 24 }} />
        </View>
        <Text style={styles.stepTitle}>Step 1: Record or Upload Video</Text>
        <Text style={styles.stepDescription}>Create a video to share with the community. Max 3 minutes.</Text>
        {recordedVideo ? (
          <View style={styles.videoPreviewContainer}>
            <Video ref={videoRef} source={{ uri: recordedVideo }} style={styles.videoPreview} resizeMode={ResizeMode.CONTAIN} useNativeControls isLooping onPlaybackStatusUpdate={handlePlaybackStatusUpdate} />
            {videoMetadata.duration && <Text style={styles.metadataText}>Duration: {Math.round(videoMetadata.duration)}s</Text>}
            <View style={styles.actionButtons}>
              <TouchableOpacity style={[styles.actionButton, styles.secondaryButton]} onPress={handleRecordAgain} disabled={isUploading}>
                <Ionicons name="refresh" size={20} color="#0047AB" /><Text style={styles.secondaryButtonText}>Record Again</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionButton, styles.primaryButton, isUploading && styles.disabledButton]} onPress={handleUploadVideo} disabled={isUploading}>
                {isUploading ? <><ActivityIndicator size="small" color="#FFF" /><Text style={styles.primaryButtonText}>{Math.round(uploadProgress)}%</Text></> : <><Ionicons name="cloud-upload" size={20} color="#FFF" /><Text style={styles.primaryButtonText}>Continue</Text></>}
              </TouchableOpacity>
            </View>
            {processingStatus ? <Text style={styles.processingText}>{processingStatus}</Text> : null}
          </View>
        ) : (
          <View style={styles.optionsContainer}>
            <TouchableOpacity style={styles.optionCard} onPress={() => setShowCamera(true)}>
              <View style={[styles.optionIcon, { backgroundColor: '#E3F2FD' }]}><Ionicons name="videocam" size={32} color="#1976D2" /></View>
              <Text style={styles.optionTitle}>{t('post.record')}</Text><Text style={styles.optionDescription}>Use your camera to record a video</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionCard} onPress={handlePickVideo}>
              <View style={[styles.optionIcon, { backgroundColor: '#F3E5F5' }]}><Ionicons name="cloud-upload" size={32} color="#7B1FA2" /></View>
              <Text style={styles.optionTitle}>{t('post.upload')}</Text><Text style={styles.optionDescription}>Select a video from your device</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
  contentContainer: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  stepTitle: { fontSize: 22, fontWeight: '700', color: '#333', marginBottom: 8 },
  stepDescription: { fontSize: 14, color: '#666', marginBottom: 24 },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  permissionText: { fontSize: 16, color: '#666', marginTop: 16, textAlign: 'center' },
  permissionButton: { marginTop: 20, backgroundColor: '#0047AB', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  permissionButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  camera: { flex: 1 },
  cameraOverlay: { flex: 1, justifyContent: 'space-between', padding: 20 },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  cameraControls: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingBottom: 40 },
  flipButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  recordButton: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#FF3B30' },
  recordingButton: { backgroundColor: '#FF3B30' },
  recordIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FF3B30' },
  stopIcon: { width: 24, height: 24, backgroundColor: '#FFF', borderRadius: 4 },
  videoPreviewContainer: { alignItems: 'center' },
  videoPreview: { width: width - 40, height: (width - 40) * 1.78, borderRadius: 12, backgroundColor: '#000' },
  metadataText: { fontSize: 14, color: '#666', marginTop: 12 },
  actionButtons: { flexDirection: 'row', gap: 12, marginTop: 20 },
  actionButton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 },
  primaryButton: { backgroundColor: '#0047AB' },
  secondaryButton: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#0047AB' },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  secondaryButtonText: { color: '#0047AB', fontSize: 16, fontWeight: '600' },
  processingText: { fontSize: 14, color: '#666', marginTop: 12 },
  optionsContainer: { gap: 16 },
  optionCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 20, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  optionIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  optionTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 4 },
  optionDescription: { fontSize: 14, color: '#666', textAlign: 'center' },
});
