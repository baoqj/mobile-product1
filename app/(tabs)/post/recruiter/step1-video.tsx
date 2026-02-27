import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import * as Crypto from 'expo-crypto';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';
import { useAuthStore } from '@/src/store/auth-store';
import * as JDGenAPI from '@/src/services/jd-generator-api';
import { useTranslation } from '@/src/i18n';
import { API_BASE_URL, R2_CONFIG } from '@/src/config/api';

const { width } = Dimensions.get('window');

export default function Step1VideoScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const { t } = useTranslation();
  const { sessionToken } = useAuthStore();
  const { updateRecruiterFormData, recruiterFormData } = usePostStore();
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
  const [batchFolder, setBatchFolder] = useState<string | null>(null);

  // Cover image state
  const [manualCoverUri, setManualCoverUri] = useState<string | null>(null);
  const [autoCoverUri, setAutoCoverUri] = useState<string | null>(null);
  const [coverTimeMs, setCoverTimeMs] = useState(500);
  const [isCoverGenerating, setIsCoverGenerating] = useState(false);
  const [isCoverUploading, setIsCoverUploading] = useState(false);

  // Playback state for slider
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);

  // 滑动选帧时，Cover Image 区域实时预览的帧 URI
  const [seekingPreviewUri, setSeekingPreviewUri] = useState<string | null>(null);
  const lastThumbnailGenTimeRef = useRef<number>(0);

  // Error handling state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorType, setErrorType] = useState<'warning' | 'error' | null>(null);

  // 🔥 视频元数据状态 - aspectRatio 和 duration
  const [videoMetadata, setVideoMetadata] = useState<{
    aspectRatio: string | null;
    duration: number | null;
    width: number | null;
    height: number | null;
  }>({ aspectRatio: null, duration: null, width: null, height: null });
  const hasExtractedMetadata = useRef(false); // 防止重复提取元数据
  const lastAutoCoverRef = useRef<string | null>(null);
  const lastSeekTimeRef = useRef<number>(0); // 节流：上次 seek 的时间戳
  const wasPlayingBeforeSeek = useRef(false); // 记录滑动前是否在播放

  // 请求相机权限
  useEffect(() => {
    if (!permission) {
      requestPermission();
    }
  }, [permission]);

  // 从 store 中加载已保存的视频和上传状态
  useFocusEffect(
    React.useCallback(() => {
      console.log('📥 [STEP1] Loading from store:', {
        videoUri: recruiterFormData.videoUri,
        videoId: recruiterFormData.videoId,
        batchFolder: recruiterFormData.batchFolder,
        aspectRatio: recruiterFormData.aspectRatio,
        videoDuration: recruiterFormData.videoDuration,
        coverImageSource: recruiterFormData.coverImageSource,
        coverTimeMs: recruiterFormData.coverTimeMs,
      });

      // If cover belongs to a different video, clear it
      const coverInvalid =
        recruiterFormData.coverVideoUri &&
        recruiterFormData.videoUri &&
        recruiterFormData.coverVideoUri !== recruiterFormData.videoUri;

      if (coverInvalid) {
        console.log('🧹 [STEP1] Clearing cover state due to video change');
        setManualCoverUri(null);
        setAutoCoverUri(null);
        setCoverTimeMs(500);
        updateRecruiterFormData({
          coverImageUri: undefined,
          coverImageSource: undefined,
          coverTimeMs: undefined,
          coverImageId: undefined,
          coverVideoUri: undefined,
          thumbnailUrl: undefined,
        });
      }

      if (recruiterFormData.videoUri) {
        setRecordedVideo(recruiterFormData.videoUri);
        setUploadedVideo(null);
        setShowCamera(false);

        // 🔥 如果已有元数据，从 store 恢复；否则重置标志以便重新提取
        if (recruiterFormData.aspectRatio && recruiterFormData.videoDuration) {
          setVideoMetadata({
            aspectRatio: recruiterFormData.aspectRatio,
            duration: recruiterFormData.videoDuration,
            width: null,
            height: null,
          });
          hasExtractedMetadata.current = true;
          console.log('📐 [STEP1] Restored video metadata from store');
        } else {
          // 视频没有元数据，需要重新提取
          hasExtractedMetadata.current = false;
          console.log('📐 [STEP1] No metadata in store, will extract from video');
        }
      }
      // 恢复上传状态 - 如果视频已经上传过，恢复 batchFolder
      if (recruiterFormData.batchFolder) {
        setBatchFolder(recruiterFormData.batchFolder);
      }

      // Restore cover selection (only if valid for current video)
      if (!coverInvalid) {
        if (recruiterFormData.coverImageUri && recruiterFormData.coverImageSource) {
          if (recruiterFormData.coverImageSource === 'manual') {
            setManualCoverUri(recruiterFormData.coverImageUri);
            setAutoCoverUri(null);
          } else {
            setAutoCoverUri(recruiterFormData.coverImageUri);
            setManualCoverUri(null);
          }
        }
        if (typeof recruiterFormData.coverTimeMs === 'number') {
          setCoverTimeMs(recruiterFormData.coverTimeMs);
        }
      }
    }, [
      recruiterFormData.videoUri,
      recruiterFormData.batchFolder,
      recruiterFormData.aspectRatio,
      recruiterFormData.videoDuration,
      recruiterFormData.coverImageUri,
      recruiterFormData.coverImageSource,
      recruiterFormData.coverTimeMs,
      recruiterFormData.coverVideoUri,
    ])
  );

  const getCurrentVideoUri = () => recordedVideo || uploadedVideo?.uri || null;

  const formatTime = (ms: number) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const resetCoverSelection = () => {
    setManualCoverUri(null);
    setAutoCoverUri(null);
    setCoverTimeMs(500);
    lastAutoCoverRef.current = null;
    updateRecruiterFormData({
      coverImageUri: undefined,
      coverImageSource: undefined,
      coverTimeMs: undefined,
      coverImageId: undefined,
      coverVideoUri: undefined,
      thumbnailUrl: undefined,
    });
  };

  const uploadCoverToR2 = async (localUri: string): Promise<string | null> => {
    try {
      setIsCoverUploading(true);
      const coverId = recruiterFormData.coverImageId || Crypto.randomUUID();
      if (!recruiterFormData.coverImageId) {
        updateRecruiterFormData({ coverImageId: coverId });
      }

      const ext = localUri.split('.').pop()?.toLowerCase() || 'jpg';
      const mime = ext === 'png' ? 'png' : 'jpeg';

      const formData = new FormData();
      formData.append('file', {
        uri: localUri,
        type: `image/${mime}`,
        name: `cover.${ext}`,
      } as any);
      formData.append('category', 'jd');
      formData.append('subCategory', 'thumbnails');
      formData.append('entityId', coverId);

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
        throw new Error(error.error || 'Cover upload failed');
      }

      const result = await response.json();
      const coverUrl = `${R2_CONFIG.publicBaseUrl}/${result.key}`;
      updateRecruiterFormData({ thumbnailUrl: coverUrl });
      console.log('✅ [STEP1] Cover uploaded:', coverUrl);
      return coverUrl;
    } catch (error: any) {
      console.error('❌ [STEP1] Cover upload failed:', error);
      setErrorType('warning');
      setErrorMessage(error.message || 'Cover upload failed. You can continue without a cover.');
      return null;
    } finally {
      setIsCoverUploading(false);
    }
  };

  const generateAutoCover = async (timeMs: number, selectAsCover: boolean): Promise<string | null> => {
    const videoUri = getCurrentVideoUri();
    if (!videoUri) return null;
    try {
      setIsCoverGenerating(true);
      const { uri } = await VideoThumbnails.getThumbnailAsync(videoUri, {
        time: Math.max(0, timeMs),
      });
      setAutoCoverUri(uri);
      setCoverTimeMs(timeMs);

      if (selectAsCover) {
        updateRecruiterFormData({
          coverImageUri: uri,
          coverImageSource: 'auto',
          coverTimeMs: timeMs,
          coverVideoUri: videoUri,
        });
        // 不再立即上传，延迟到用户点击 Continue 时上传
      }

      return uri;
    } catch (error: any) {
      console.error('❌ [STEP1] Auto cover generation failed:', error);
      setErrorType('warning');
      setErrorMessage('Failed to generate cover from video. You can try another time point.');
      return null;
    } finally {
      setIsCoverGenerating(false);
    }
  };

  const handlePickCoverImage = async () => {
    const videoUri = getCurrentVideoUri();
    if (!videoUri) {
      setErrorType('warning');
      setErrorMessage('Please record or upload a video first.');
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow photo library access to upload a cover image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [9, 16],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const localUri = result.assets[0].uri;
      setManualCoverUri(localUri);
      updateRecruiterFormData({
        coverImageUri: localUri,
        coverImageSource: 'manual',
        coverVideoUri: videoUri,
      });
      // 不再立即上传，延迟到用户点击 Continue 时上传
    }
  };

  const handleCaptureCurrentFrame = async () => {
    const timeMs = Math.max(0, Math.min(playbackPosition, playbackDuration || playbackPosition));
    await generateAutoCover(timeMs, !manualCoverUri);
  };

  const handleUseAutoCover = async (timeMs: number) => {
    setManualCoverUri(null);
    updateRecruiterFormData({
      coverImageSource: 'auto',
      coverImageUri: undefined,
      coverVideoUri: getCurrentVideoUri() || undefined,
      coverTimeMs: timeMs,
    });
    await generateAutoCover(timeMs, true);
  };

  const handleRemoveManualCover = async () => {
    const fallbackTime = coverTimeMs || 500;
    setManualCoverUri(null);
    updateRecruiterFormData({
      coverImageSource: 'auto',
      coverImageUri: undefined,
      coverVideoUri: getCurrentVideoUri() || undefined,
      coverTimeMs: fallbackTime,
    });
    await generateAutoCover(fallbackTime, true);
  };

  useEffect(() => {
    const videoUri = getCurrentVideoUri();
    if (!videoUri) return;
    if (manualCoverUri || autoCoverUri) return;
    if (lastAutoCoverRef.current === videoUri) return;
    lastAutoCoverRef.current = videoUri;
    generateAutoCover(500, true);
  }, [recordedVideo, uploadedVideo?.uri, manualCoverUri, autoCoverUri]);

  const handleStartRecording = async () => {
    if (!cameraRef.current) return;

    try {
      setIsRecording(true);
      const video = await cameraRef.current.recordAsync();
      if (video) {
        setRecordedVideo(video.uri);
        setShowCamera(false);
        resetCoverSelection();
        // 🔥 重置元数据提取标志，以便提取新录制视频的元数据
        hasExtractedMetadata.current = false;
        setVideoMetadata({ aspectRatio: null, duration: null, width: null, height: null });
      }
    } catch (error) {
      console.error('Error recording video:', error);
      setErrorType('error');
      setErrorMessage('Failed to record video. Please try again.');
    } finally {
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (cameraRef.current && isRecording) {
      cameraRef.current.stopRecording();
    }
  };

  const handleRecordAgain = () => {
    router.push('/(tabs)/post/recruiter/fullscreen-recording' as any);
  };

  const handlePlayVideo = async () => {
    if (videoRef.current) {
      if (isPlaying) {
        // 暂停播放
        await videoRef.current.pauseAsync();
        setIsPlaying(false);
      } else {
        // 开始播放或继续播放
        await videoRef.current.playAsync();
        setIsPlaying(true);
      }
    }
  };

  const handleVideoPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      // 同步播放状态
      if (status.isPlaying !== isPlaying) {
        setIsPlaying(status.isPlaying);
      }

      // 更新播放进度（用于滑动条）
      if (!isSeeking) {
        setPlaybackPosition(status.positionMillis || 0);
      }
      if (status.durationMillis && status.durationMillis !== playbackDuration) {
        setPlaybackDuration(status.durationMillis);
      }

      // 播放完成后，重置到开头以便重播
      if (status.didJustFinish) {
        setIsPlaying(false);
        // 重置视频位置到开头
        videoRef.current?.setPositionAsync(0);
      }

      // 🔥 提取视频元数据（只提取一次）
      // AVPlaybackStatusSuccess 包含 naturalSize: { width, height } 和 durationMillis
      const statusWithSize = status as { naturalSize?: { width: number; height: number }; durationMillis?: number };
      if (!hasExtractedMetadata.current && statusWithSize.naturalSize) {
        const { width, height } = statusWithSize.naturalSize;
        const durationMillis = statusWithSize.durationMillis || 0;
        const durationSeconds = Math.round(durationMillis / 1000);

        // 计算长宽比（宽/高）
        const aspectRatio = height > 0 ? (width / height).toFixed(6) : '1.777778';

        console.log('📐 [STEP1] Video metadata extracted:', {
          width,
          height,
          aspectRatio,
          durationSeconds,
        });

        setVideoMetadata({
          aspectRatio,
          duration: durationSeconds,
          width,
          height,
        });

        // 保存到 store
        updateRecruiterFormData({
          aspectRatio,
          videoDuration: durationSeconds,
        });

        hasExtractedMetadata.current = true;
      }
    }
  };

  const handleUploadVideo = async () => {
    try {
      // 🔥 立即停止正在播放的视频预览
      if (videoRef.current && isPlaying) {
        await videoRef.current.pauseAsync();
        setIsPlaying(false);
      }

      const result = await DocumentPicker.getDocumentAsync({
        type: 'video/*',
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      if (result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        setUploadedVideo(file);
        setRecordedVideo(null);
        setShowCamera(false);
        console.log('📹 [STEP1] Selected new video:', file.name);
        resetCoverSelection();

        // 🔥 重置元数据提取标志，以便重新提取新视频的元数据
        hasExtractedMetadata.current = false;
        setVideoMetadata({ aspectRatio: null, duration: null, width: null, height: null });

        // 清除之前的上传状态，因为用户选择了新视频
        setBatchFolder(null);
        // 清除 store 中的上传状态
        updateRecruiterFormData({
          videoId: undefined,
          batchFolder: undefined,
          streamUid: undefined,
          aspectRatio: undefined,
          videoDuration: undefined,
        });
        console.log('🔄 [STEP1] Cleared previous upload state - new video will be uploaded');
      }
    } catch (error) {
      console.error('Error picking video:', error);
      setErrorType('error');
      setErrorMessage('Failed to pick video. Please try again.');
    }
  };

  // 🔥 主动获取视频元数据的辅助函数
  const extractVideoMetadata = async (uri: string): Promise<{ aspectRatio: string; duration: number }> => {
    try {
      // 使用 videoRef 获取当前视频的状态
      if (videoRef.current) {
        const status = await videoRef.current.getStatusAsync();

        if (status.isLoaded) {
          const statusWithSize = status as any;
          if (statusWithSize.naturalSize) {
            const { width, height } = statusWithSize.naturalSize;
            const durationMillis = statusWithSize.durationMillis || 0;
            const durationSeconds = Math.round(durationMillis / 1000);
            const aspectRatio = height > 0 ? (width / height).toFixed(6) : '1.777778';

            console.log('📐 [STEP1] Extracted metadata via getStatusAsync:', {
              width, height, aspectRatio, durationSeconds
            });

            return { aspectRatio, duration: durationSeconds };
          }
        }
      }

      // 如果 videoRef 不可用，尝试使用 Audio.Sound 加载视频获取时长
      // 注意：这种方法可能无法获取 naturalSize
      console.log('📐 [STEP1] videoRef not available or not loaded, using default aspect ratio');
    } catch (error) {
      console.warn('⚠️ [STEP1] Failed to extract metadata:', error);
    }

    // 如果无法获取，返回默认值（9:16 竖屏视频更常见）
    console.log('📐 [STEP1] Using default metadata (9:16, 0s)');
    return { aspectRatio: '0.5625', duration: 0 };
  };

  const handleContinue = async () => {
    const videoUri = recordedVideo || uploadedVideo?.uri;

    if (!videoUri) {
      setErrorType('warning');
      setErrorMessage('Please record or upload a video to continue');
      return;
    }

    // 获取当前封面 URI（优先手动上传，其次自动截取）
    let coverUri = manualCoverUri || autoCoverUri || recruiterFormData.coverImageUri || null;
    if (!coverUri) {
      try {
        coverUri = await generateAutoCover(500, true);
      } catch (error) {
        console.warn('⚠️ [STEP1] Auto cover generation failed, continuing without cover');
      }
    }

    // 上传封面到 R2（延迟上传：只在 Continue 时才上传）
    if (coverUri) {
      try {
        await uploadCoverToR2(coverUri);
      } catch (error) {
        console.warn('⚠️ [STEP1] Cover upload failed, continuing without cover');
      }
    }

    // 检查视频是否已经上传过（用户从后续步骤返回的情况）
    // 如果视频URI没有变化且已有 videoId，直接跳转到下一步
    const isVideoAlreadyUploaded = recruiterFormData.videoId &&
      recruiterFormData.batchFolder &&
      recruiterFormData.videoUri === videoUri;

    if (isVideoAlreadyUploaded) {
      console.log('✅ [STEP1] Video already uploaded, skipping re-upload');
      console.log('   - Video ID:', recruiterFormData.videoId);
      console.log('   - Batch Folder:', recruiterFormData.batchFolder);
      router.push('/(tabs)/post/recruiter/step2-general' as any);
      return;
    }

    // 如果还没有上传和处理，开始完整流程
    if (!batchFolder && !isUploading) {
      try {
        setIsUploading(true);

        // 🔥 在上传前确保获取视频元数据
        let currentAspectRatio = videoMetadata.aspectRatio;
        let currentDuration = videoMetadata.duration;

        if (!currentAspectRatio || currentDuration === null) {
          console.log('📐 [STEP1] Metadata not yet extracted, extracting now...');
          setProcessingStatus('Analyzing video...');
          const metadata = await extractVideoMetadata(videoUri);
          currentAspectRatio = metadata.aspectRatio;
          currentDuration = metadata.duration;

          // 更新本地状态
          setVideoMetadata({
            aspectRatio: currentAspectRatio,
            duration: currentDuration,
            width: null,
            height: null,
          });
          hasExtractedMetadata.current = true;

          // 保存到 store
          updateRecruiterFormData({
            aspectRatio: currentAspectRatio,
            videoDuration: currentDuration,
          });

          console.log('📐 [STEP1] Metadata saved to store:', { currentAspectRatio, currentDuration });
        }
        setUploadProgress(0);
        setProcessingStatus('Initializing upload...');
        console.log('📤 Starting video upload and processing...');

        // Step 1: Initialize upload
        const filename = videoUri.split('/').pop() || `video_${Date.now()}.mp4`;
        const fileSize = 10 * 1024 * 1024; // Estimate 10MB, actual size would need to be determined

        console.log('🔧 Initializing upload for:', filename);
        const initResponse = await JDGenAPI.initializeUpload(
          filename,
          'video/mp4',
          fileSize,
          'video'
        );

        console.log('✅ Upload initialized:', initResponse);
        setBatchFolder(initResponse.batchFolder);
        setUploadProgress(10);

        // Step 2: Upload video file using TUS protocol
        setProcessingStatus('Uploading video...');
        console.log('📤 Uploading video file via TUS...');

        let streamUid: string;
        try {
          streamUid = await JDGenAPI.uploadVideoViaTUS(
            videoUri,
            initResponse.videoId,
            initResponse.finalBaseName,
            (progress) => {
              // Progress: 0 to 1, map to 10% to 40%
              const percentage = 10 + progress * 30;
              setUploadProgress(percentage);
              console.log(`📊 Upload progress: ${(progress * 100).toFixed(1)}%`);
            }
          );
          console.log('✅ Video uploaded successfully');
          console.log('📦 Stream UID:', streamUid);
          setUploadProgress(40);
        } catch (uploadError) {
          console.error('❌ TUS upload failed:', uploadError);
          throw new Error(`Video upload failed: ${uploadError}`);
        }

        // Step 3: Notify backend that upload is complete
        setProcessingStatus('Notifying upload complete...');
        console.log('📢 Notifying backend of upload completion...');
        console.log('📦 Notification data:', {
          videoId: initResponse.videoId,
          streamUid: streamUid,
          finalBaseName: initResponse.finalBaseName,
          language: 'en',
          category: 'jd',
        });

        try {
          await JDGenAPI.notifyUploadComplete(
            initResponse.videoId,
            streamUid,
            initResponse.finalBaseName,
            'en',
            'jd' // JD category for Job Description videos
          );
          console.log('✅ Upload notification sent successfully');
          setUploadProgress(100);
        } catch (notifyError) {
          console.error('❌ Failed to notify upload completion:', notifyError);
          throw new Error(`Failed to notify upload completion: ${notifyError}`);
        }

        // 🎯 NEW STRATEGY: Don't wait for processing to complete
        // Video processing will continue in background (handled by Queue Consumer)
        // The next steps (Step 2-7) will show processing status and auto-fill when ready
        setProcessingStatus('Upload complete! Processing in background...');

        console.log('✅ Video uploaded successfully!');
        console.log(`  - Video ID: ${initResponse.videoId}`);
        console.log(`  - Batch Folder: ${initResponse.batchFolder}`);
        console.log(`  - Aspect Ratio: ${currentAspectRatio}`);
        console.log(`  - Duration: ${currentDuration}s`);
        console.log(`  - Processing will continue in background`);
        console.log(`  - User can fill in job details while video is being processed`);

        // 🔥 Store videoId, batchFolder, AND video metadata in recruiter form data
        updateRecruiterFormData({
          videoUri,
          videoId: initResponse.videoId,
          batchFolder: initResponse.batchFolder,
          streamUid: streamUid,
          // 🔥 确保保存视频元数据
          aspectRatio: currentAspectRatio || undefined,
          videoDuration: currentDuration || undefined,
        });

        console.log('📐 [STEP1] Saved to store:', {
          aspectRatio: currentAspectRatio,
          videoDuration: currentDuration,
        });

        setIsUploading(false);

        // Navigate to next step immediately
        router.push('/(tabs)/post/recruiter/step2-general' as any);

      } catch (error) {
        console.error('❌ Upload failed:', error);
        setIsUploading(false);
        setUploadProgress(0);
        setProcessingStatus('');
        setErrorType('error');
        setErrorMessage(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    } else {
      // No video selected
      setErrorType('error');
      setErrorMessage('Please record or upload a video first');
    }
  };

  const handleSkip = () => {
    // 跳过视频，进入手动填写流程
    updateRecruiterFormData({
      videoUri: undefined,
      generatedJD: undefined,
      transcript: undefined,
      extractedTags: undefined,
      coverImageUri: undefined,
      coverImageSource: undefined,
      coverTimeMs: undefined,
      coverImageId: undefined,
      coverVideoUri: undefined,
      thumbnailUrl: undefined,
    });
    router.push('/(tabs)/post/recruiter/step2-general' as any);
  };

  const toggleCameraType = () => {
    setFacing((current: CameraType) =>
      current === 'back' ? 'front' : 'back'
    );
  };

  const selectedCoverUri = manualCoverUri || autoCoverUri;

  if (!permission) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <Text>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <Text style={styles.errorText}>No access to camera</Text>
        <TouchableOpacity
          style={styles.continueButton}
          onPress={handleSkip}
        >
          <Text style={styles.continueButtonText}>Skip this step</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Progress indicator */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '14%' }]} />
          </View>
          <Text style={styles.progressText}>Step 1 of 7</Text>
        </View>

        {/* Error Message Display */}
        {errorMessage && (
          <View style={[
            styles.errorContainer,
            errorType === 'warning' ? styles.warningContainer : styles.errorContainerRed
          ]}>
            <View style={styles.errorHeader}>
              <Ionicons
                name={errorType === 'warning' ? 'warning-outline' : 'alert-circle-outline'}
                size={24}
                color={errorType === 'warning' ? '#F59E0B' : '#EF4444'}
              />
              <Text style={[
                styles.errorTitle,
                errorType === 'warning' ? styles.warningTitle : styles.errorTitleRed
              ]}>
                {errorType === 'warning' ? 'Warning' : 'Error'}
              </Text>
            </View>
            <Text style={styles.errorTextDetailed}>{errorMessage}</Text>
            <View style={styles.errorActions}>
              <TouchableOpacity
                style={styles.dismissButton}
                onPress={() => {
                  setErrorMessage(null);
                  setErrorType(null);
                }}
              >
                <Text style={styles.dismissButtonText}>Dismiss</Text>
              </TouchableOpacity>
              {errorType === 'error' && (
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={handleContinue}
                >
                  <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Title - 只在没有视频时显示 */}
        {!recordedVideo && !uploadedVideo && (
          <>
            <Text style={styles.title}>{t('post.recordVideoOffer')}</Text>
            <Text style={styles.subtitle}>
              {t('post.recordVideoOfferDesc')}
            </Text>
          </>
        )}

        {/* 录制或上传选项 */}
        {!showCamera && !recordedVideo && !uploadedVideo ? (
          <View style={styles.optionsContainer}>
            {/* 录制视频选项 - 全屏模式 */}
            <TouchableOpacity
              style={styles.optionCard}
              onPress={() => router.push('/(tabs)/post/recruiter/fullscreen-recording' as any)}
              activeOpacity={0.7}
            >
              <View style={styles.optionIcon}>
                <Ionicons name="videocam" size={48} color="#0047AB" />
              </View>
              <Text style={styles.optionTitle}>Record Video</Text>
              <Text style={styles.optionDescription}>
                Use your camera to record a video offer
              </Text>
            </TouchableOpacity>

            {/* 上传视频选项 */}
            <TouchableOpacity
              style={styles.optionCard}
              onPress={handleUploadVideo}
              activeOpacity={0.7}
            >
              <View style={styles.optionIcon}>
                <Ionicons name="cloud-upload-outline" size={48} color="#0047AB" />
              </View>
              <Text style={styles.optionTitle}>Upload Video</Text>
              <Text style={styles.optionDescription}>
                Choose a video from your device
              </Text>
            </TouchableOpacity>
          </View>
        ) : showCamera && !recordedVideo && !uploadedVideo ? (
          <View style={styles.cameraContainer}>
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing={facing}
            >
              <View style={styles.cameraControls}>
                <TouchableOpacity
                  style={styles.flipButton}
                  onPress={toggleCameraType}
                >
                  <Ionicons name="camera-reverse" size={32} color="white" />
                </TouchableOpacity>
              </View>
            </CameraView>

            <View style={styles.recordControls}>
              {!isRecording ? (
                <TouchableOpacity
                  style={styles.recordButton}
                  onPress={handleStartRecording}
                >
                  <View style={styles.recordButtonInner} />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.stopButton}
                  onPress={handleStopRecording}
                >
                  <View style={styles.stopButtonInner} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : recordedVideo || uploadedVideo ? (
          <View style={styles.videoPreviewContainer}>
            {/* 竖向视频预览 - 可点击播放 */}
            <TouchableOpacity
              style={styles.videoWrapper}
              onPress={handlePlayVideo}
              activeOpacity={0.9}
            >
              <Video
                ref={videoRef}
                source={{ uri: recordedVideo || uploadedVideo?.uri || '' }}
              style={styles.videoPreview}
              resizeMode={ResizeMode.COVER}
              shouldPlay={false}
              isLooping={false}
              progressUpdateIntervalMillis={200}
              onPlaybackStatusUpdate={handleVideoPlaybackStatusUpdate}
                onError={(error) => {
                  console.error('❌ [STEP1] Video playback error:', error);
                  // 如果视频文件不存在或损坏，清除状态让用户重新上传
                  setRecordedVideo(null);
                  setUploadedVideo(null);
                  setErrorType('warning');
                  setErrorMessage('Video file not found. Please record or upload again.');
                }}
              />
              {/* 播放/暂停图标覆盖层 - 滑动选帧时隐藏，让用户清晰看到视频画面 */}
              {!isPlaying && !isSeeking && (
                <View style={styles.playOverlay}>
                  <View style={styles.playButton}>
                    <Ionicons name="play" size={48} color="white" />
                  </View>
                </View>
              )}
            </TouchableOpacity>

            {/* 上传进度指示器 */}
            {isUploading && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="large" color="#0047AB" />
                <Text style={styles.uploadingText}>
                  {processingStatus || 'Uploading...'}
                </Text>
                <View style={styles.uploadProgressBarContainer}>
                  <View style={[styles.uploadProgressBar, { width: `${uploadProgress}%` }]} />
                </View>
                <Text style={styles.uploadProgressText}>{Math.round(uploadProgress)}%</Text>
              </View>
            )}

            {/* Pick a frame 滑杆 - 视频预览区域下方 */}
            <View style={styles.coverSliderContainer}>
              <View style={styles.coverSliderHeader}>
                <Text style={styles.coverSliderTitle}>{t('post.pickAFrame')}</Text>
                <Text style={styles.coverSliderTime}>
                  {formatTime(playbackPosition)} / {formatTime(playbackDuration)}
                </Text>
              </View>

              <Slider
                style={styles.coverSlider}
                minimumValue={0}
                maximumValue={Math.max(playbackDuration, 1)}
                value={Math.min(playbackPosition, playbackDuration || 0)}
                minimumTrackTintColor="#0047AB"
                maximumTrackTintColor="#E5E5E5"
                thumbTintColor="#0047AB"
                onSlidingStart={() => {
                  wasPlayingBeforeSeek.current = isPlaying;
                  if (isPlaying && videoRef.current) {
                    videoRef.current.pauseAsync();
                    setIsPlaying(false);
                  }
                  setIsSeeking(true);
                  const videoUri = getCurrentVideoUri();
                  if (videoUri) {
                    VideoThumbnails.getThumbnailAsync(videoUri, {
                      time: Math.max(0, playbackPosition),
                      quality: 0.5,
                    }).then(({ uri }) => setSeekingPreviewUri(uri))
                      .catch(() => {});
                  }
                }}
                onValueChange={(value: number) => {
                  setPlaybackPosition(value);
                  const now = Date.now();
                  if (now - lastSeekTimeRef.current > 100) {
                    lastSeekTimeRef.current = now;
                    videoRef.current?.setPositionAsync?.(value, { toleranceMillisBefore: 0, toleranceMillisAfter: 0 })
                      ?.catch(() => {}); // 忽略 "Seeking interrupted" 错误
                  }
                  if (now - lastThumbnailGenTimeRef.current > 200) {
                    lastThumbnailGenTimeRef.current = now;
                    const videoUri = getCurrentVideoUri();
                    if (videoUri) {
                      VideoThumbnails.getThumbnailAsync(videoUri, {
                        time: Math.max(0, value),
                        quality: 0.5,
                      }).then(({ uri }) => setSeekingPreviewUri(uri))
                        .catch(() => {});
                    }
                  }
                }}
                onSlidingComplete={(value: number) => {
                  setIsSeeking(false);
                  setSeekingPreviewUri(null);
                  videoRef.current?.setPositionAsync?.(value, { toleranceMillisBefore: 0, toleranceMillisAfter: 0 })
                    ?.catch(() => {}); // 忽略 "Seeking interrupted" 错误
                }}
                disabled={!playbackDuration}
              />

              <TouchableOpacity
                style={[
                  styles.coverCaptureButton,
                  (!playbackDuration || isCoverGenerating || isCoverUploading) && styles.coverCaptureButtonDisabled,
                ]}
                onPress={handleCaptureCurrentFrame}
                disabled={!playbackDuration || isCoverGenerating || isCoverUploading}
              >
                <Text style={styles.coverCaptureButtonText}>{t('post.captureThisFrame')}</Text>
              </TouchableOpacity>
            </View>

            {/* Cover selection */}
            <View style={styles.coverSection}>
              <View style={styles.coverHeader}>
                <Text style={styles.coverTitle}>Cover Image</Text>
                {(isCoverGenerating || isCoverUploading) && (
                  <View style={styles.coverStatus}>
                    <ActivityIndicator size="small" color="#0047AB" />
                    <Text style={styles.coverStatusText}>
                      {isCoverGenerating ? 'Generating...' : 'Uploading...'}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.coverPreviewRow}>
                {/* 滑动选帧时实时显示当前帧，否则显示已选封面 */}
                {(isSeeking && seekingPreviewUri) || selectedCoverUri ? (
                  <Image
                    source={{ uri: (isSeeking && seekingPreviewUri) ? seekingPreviewUri : selectedCoverUri! }}
                    style={styles.coverPreview}
                  />
                ) : (
                  <View style={styles.coverPlaceholder}>
                    <Ionicons name="image-outline" size={28} color="#999" />
                    <Text style={styles.coverPlaceholderText}>{t('post.noCoverSelected')}</Text>
                  </View>
                )}
                {/* 按钮放在封面图片右侧，上面 First Frame，下面 Upload Cover */}
                <View style={styles.coverSideButtons}>
                  <TouchableOpacity
                    style={styles.coverButton}
                    onPress={() => handleUseAutoCover(500)}
                    disabled={isCoverUploading || isCoverGenerating}
                  >
                    <Ionicons name="flash" size={18} color="#0047AB" />
                    <Text style={styles.coverButtonText}>{t('post.firstFrame')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.coverButton}
                    onPress={handlePickCoverImage}
                    disabled={isCoverUploading || isCoverGenerating}
                  >
                    <Ionicons name="image" size={18} color="#0047AB" />
                    <Text style={styles.coverButtonText}>{t('post.uploadCover')}</Text>
                  </TouchableOpacity>
                  {manualCoverUri && (
                    <TouchableOpacity style={styles.coverLinkButton} onPress={handleRemoveManualCover}>
                      <Text style={styles.coverLinkText}>Use Auto Cover</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          </View>
        ) : null}

        {/* Record Again 和 Upload Video 按钮 */}
        {(recordedVideo || uploadedVideo) && (
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
            <TouchableOpacity
              style={[styles.actionButtonLong, { flex: 1 }, isUploading && styles.actionButtonDisabled]}
              onPress={handleRecordAgain}
              disabled={isUploading}
            >
              <Ionicons name="videocam" size={20} color={isUploading ? '#CCCCCC' : '#0047AB'} />
              <Text style={[styles.actionButtonText, isUploading && styles.actionButtonTextDisabled]}>{t('post.recordAgain')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButtonLong, { flex: 1 }, isUploading && styles.actionButtonDisabled]}
              onPress={handleUploadVideo}
              disabled={isUploading}
            >
              <Ionicons name="cloud-upload-outline" size={20} color={isUploading ? '#CCCCCC' : '#0047AB'} />
              <Text style={[styles.actionButtonText, isUploading && styles.actionButtonTextDisabled]}>
                {batchFolder ? t('post.reuploadVideo') : t('post.uploadVideo')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Bottom buttons - 上移，取消 Tips */}
        <View style={styles.bottomButtons}>
          <TouchableOpacity
            style={[styles.skipButton, isUploading && styles.skipButtonDisabled]}
            onPress={handleSkip}
            activeOpacity={0.7}
            disabled={isUploading}
          >
            <Text style={[styles.skipButtonText, isUploading && styles.skipButtonTextDisabled]}>{t('post.skip')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.continueButton,
              (!(recordedVideo || uploadedVideo) || isUploading) && styles.continueButtonDisabled
            ]}
            onPress={handleContinue}
            activeOpacity={0.8}
            disabled={!(recordedVideo || uploadedVideo) || isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.continueButtonText}>{t('post.continue')}</Text>
            )}
          </TouchableOpacity>
        </View>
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
    paddingBottom: 20,
  },
  optionsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  optionCard: {
    borderWidth: 2,
    borderColor: '#0047AB',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#F8FAFF',
  },
  optionIcon: {
    marginBottom: 12,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0047AB',
    marginBottom: 8,
  },
  optionDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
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
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  startCameraButton: {
    borderWidth: 2,
    borderColor: '#0047AB',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFF',
    marginBottom: 24,
  },
  startCameraText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0047AB',
    marginTop: 16,
  },
  cameraContainer: {
    marginBottom: 24,
  },
  camera: {
    width: width - 40,
    height: (width - 40) * 1.33,
    borderRadius: 12,
    overflow: 'hidden',
  },
  cameraControls: {
    flex: 1,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 20,
  },
  flipButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordControls: {
    alignItems: 'center',
    marginTop: 20,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF0000',
  },
  stopButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopButtonInner: {
    width: 40,
    height: 40,
    backgroundColor: '#FF0000',
  },
  videoPreviewContainer: {
    marginBottom: 24,
  },
  videoWrapper: {
    position: 'relative',
    width: (width - 40) * 0.5, // 缩小50%
    height: (width - 40) * 0.5 * 1.78, // 9:16 竖向视频比例，缩小50%
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    marginBottom: 16,
    alignSelf: 'center', // 居中显示
  },
  videoPreview: {
    width: '100%',
    height: '100%',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    gap: 12,
    padding: 24,
  },
  uploadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0047AB',
    textAlign: 'center',
  },
  uploadProgressBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: '#E5E5E5',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 8,
  },
  uploadProgressBar: {
    height: '100%',
    backgroundColor: '#0047AB',
    borderRadius: 4,
  },
  uploadProgressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginTop: 4,
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 8,
  },
  fileName: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: 16,
  },
  actionButtonsVertical: {
    gap: 12,
  },
  actionButtonLong: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0047AB',
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0047AB',
  },
  actionButtonDisabled: {
    borderColor: '#CCCCCC',
    backgroundColor: '#F5F5F5',
  },
  actionButtonTextDisabled: {
    color: '#CCCCCC',
  },
  coverSection: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
  },
  coverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  coverTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  coverStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  coverStatusText: {
    fontSize: 12,
    color: '#666',
  },
  coverPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  coverPreview: {
    width: 90,
    height: 160,
    borderRadius: 8,
    backgroundColor: '#000',
  },
  coverPlaceholder: {
    width: 90,
    height: 160,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  coverPlaceholderText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 6,
  },
  coverSideButtons: {
    flex: 1,
    gap: 10,
    justifyContent: 'center',
  },
  coverLinkButton: {
    paddingVertical: 4,
  },
  coverLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0047AB',
  },

  coverButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0047AB',
    backgroundColor: '#F8FAFF',
    gap: 8,
  },
  coverButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0047AB',
  },
  coverSliderContainer: {
    marginTop: 4,
  },
  coverSliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  coverSliderTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  coverSliderTime: {
    fontSize: 12,
    color: '#666',
  },
  coverSlider: {
    width: '100%',
    height: 36,
  },
  coverCaptureButton: {
    marginTop: 8,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#0047AB',
    alignItems: 'center',
  },
  coverCaptureButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
  coverCaptureButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#0047AB',
    backgroundColor: '#FFFFFF',
  },
  retakeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0047AB',
    marginLeft: 8,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#0047AB',
    backgroundColor: '#FFFFFF',
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0047AB',
    marginLeft: 8,
  },

  bottomButtons: {
    flexDirection: 'row',
    marginTop: 32,
    gap: 12,
  },
  skipButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  skipButtonDisabled: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E5E5E5',
  },
  skipButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '700',
  },
  skipButtonTextDisabled: {
    color: '#CCCCCC',
  },
  continueButton: {
    flex: 2,
    backgroundColor: '#0047AB',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  // Three-phase processing styles
  phaseContainer: {
    marginBottom: 16,
    width: '100%',
  },
  phaseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  phaseIconPlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E5E5',
    backgroundColor: '#F5F5F5',
  },
  phaseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#999',
  },
  phaseTitleActive: {
    color: '#0047AB',
  },
  phaseTitleComplete: {
    color: '#4CAF50',
  },
  phaseProgressBar: {
    width: '100%',
    height: 4,
    backgroundColor: '#E5E5E5',
    borderRadius: 2,
    marginTop: 8,
    marginLeft: 36,
    overflow: 'hidden',
  },
  phaseProgressFill: {
    height: '100%',
    backgroundColor: '#0047AB',
    borderRadius: 2,
  },
  overallProgressContainer: {
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    width: '100%',
    alignItems: 'center',
  },

  // Error message styles
  errorContainer: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  warningContainer: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FEF3C7',
  },
  errorContainerRed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FEE2E2',
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  warningTitle: {
    color: '#F59E0B',
  },
  errorTitleRed: {
    color: '#EF4444',
  },
  errorTextDetailed: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'flex-end',
  },
  dismissButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  dismissButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  retryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#0047AB',
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
