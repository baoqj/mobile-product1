import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView, Modal, Alert } from 'react-native';
import { transcribeAudio, AssemblyAITranscript, TranscriptionProgress } from '@/src/services/assemblyai';
import { extractJobInfo, ExtractedJobInfo } from '@/src/services/groq-ai';
import { extractTagsFromVideoId, ExtractedTags } from '@/src/services/jd-generator-api';

interface EnhancedTranscriptionProps {
  streamUid: string;
  streamCustomerCode?: string;
  videoId?: string;  // For tags extraction
  onTranscriptComplete?: (transcript: AssemblyAITranscript, extracted?: ExtractedJobInfo, tags?: ExtractedTags) => void;
  onError?: (error: Error) => void;
  userInput?: Partial<ExtractedJobInfo>;
}

type TranscriptionStatus = 'idle' | 'checking_audio' | 'transcribing' | 'extracting' | 'complete' | 'error';

// M4A 文件检查的轮询配置
// 总超时时间: 3 分钟 (180秒)
// Cloudflare Stream 转码通常需要 30-180 秒，取决于视频长度
// Phase 1: 前60秒每2秒查询一次 (高频，等待转码完成)
// Phase 2: 中间60秒每5秒查询一次 (中频，等待下载链接)
// Phase 3: 最后60秒每10秒查询一次 (低频，最终等待)
const POLLING_CONFIG = {
  phase1: { duration: 60, interval: 2000 }, 
  phase2: { duration: 60, interval: 3000 }, 
  phase3: { duration: 60, interval: 5000 }, 
};

export function EnhancedTranscription({
  streamUid,
  streamCustomerCode = '67f80l16ue00rili',
  videoId,
  onTranscriptComplete,
  onError,
  userInput,
}: EnhancedTranscriptionProps) {
  const [status, setStatus] = useState<TranscriptionStatus>('idle');
  const [progress, setProgress] = useState<TranscriptionProgress | null>(null);
  const [transcript, setTranscript] = useState<AssemblyAITranscript | null>(null);
  const [extracted, setExtracted] = useState<ExtractedJobInfo | null>(null);
  const [extractedTags, setExtractedTags] = useState<ExtractedTags | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [showTranscriptModal, setShowTranscriptModal] = useState(false);
  const [audioCheckProgress, setAudioCheckProgress] = useState<string>('');
  const [isAudioReady, setIsAudioReady] = useState(false);

  const pollingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  // 清理轮询
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (pollingRef.current) {
        clearTimeout(pollingRef.current);
      }
    };
  }, []);

  // 组件挂载时自动开始检查 M4A 文件
  useEffect(() => {
    if (streamUid && status === 'idle') {
      startAudioCheck();
    }
  }, [streamUid]);

  // 检查 M4A 文件是否存在
  const checkAudioFile = async (audioUrl: string): Promise<boolean> => {
    try {
      const response = await fetch(audioUrl, { method: 'HEAD' });
      return response.ok;
    } catch (err) {
      console.log('🔍 [EnhancedTranscription] Audio file not ready yet');
      return false;
    }
  };

  // 开始 M4A 文件轮询
  const startAudioCheck = async () => {
    const audioUrl = `https://customer-${streamCustomerCode}.cloudflarestream.com/${streamUid}/downloads/audio.m4a`;
    console.log('🔍 [EnhancedTranscription] Starting M4A file check:', audioUrl);

    setStatus('checking_audio');
    setAudioCheckProgress('Preparing video transcription...');

    let pollCount = 0;
    let elapsedTime = 0;

    const poll = async () => {
      if (!isMountedRef.current) return;

      pollCount++;

      // 确定当前阶段和间隔
      let currentInterval: number;
      let phase: string;

      if (elapsedTime < POLLING_CONFIG.phase1.duration * 1000) {
        currentInterval = POLLING_CONFIG.phase1.interval;
        phase = '1';
      } else if (elapsedTime < (POLLING_CONFIG.phase1.duration + POLLING_CONFIG.phase2.duration) * 1000) {
        currentInterval = POLLING_CONFIG.phase2.interval;
        phase = '2';
      } else if (elapsedTime < (POLLING_CONFIG.phase1.duration + POLLING_CONFIG.phase2.duration + POLLING_CONFIG.phase3.duration) * 1000) {
        currentInterval = POLLING_CONFIG.phase3.interval;
        phase = '3';
      } else {
        // 3分钟后停止轮询，但不终止程序，而是提供友好提示和重试选项
        console.warn('⚠️ [EnhancedTranscription] M4A file check timed out after 3 minutes');
        if (isMountedRef.current) {
          setStatus('idle'); // 设置为 idle 而不是 error，允许用户重试
          setAudioCheckProgress('');
          // 使用带重试按钮的 Alert
          Alert.alert(
            'Video Processing Taking Longer',
            'Your video is still being processed. This may happen with longer videos or during high server load.\n\nWould you like to continue waiting or try again?',
            [
              {
                text: 'Try Again',
                onPress: () => {
                  console.log('🔄 [EnhancedTranscription] User chose to retry');
                  startAudioCheck(); // 重新开始轮询
                },
              },
              {
                text: 'Cancel',
                style: 'cancel',
                onPress: () => {
                  console.log('❌ [EnhancedTranscription] User cancelled');
                  setStatus('error');
                  const cancelError = new Error('Video processing was cancelled by user.');
                  setError(cancelError);
                  if (onError) {
                    onError(cancelError);
                  }
                },
              },
            ]
          );
        }
        return;
      }

      setAudioCheckProgress(`Preparing video transcription... (${Math.floor(elapsedTime / 1000)}s)`);
      console.log(`🔄 [EnhancedTranscription] Polling attempt ${pollCount} (Phase ${phase}, ${Math.floor(elapsedTime / 1000)}s elapsed)`);

      const isReady = await checkAudioFile(audioUrl);

      if (isReady && isMountedRef.current) {
        console.log('✅ [EnhancedTranscription] M4A file is ready!');
        setIsAudioReady(true);
        setAudioCheckProgress('');
        setStatus('idle');
        // 自动开始转录
        startTranscription();
        return;
      }

      elapsedTime += currentInterval;
      pollingRef.current = setTimeout(poll, currentInterval);
    };

    // 开始轮询
    poll();
  };

  const startTranscription = async () => {
    try {
      setStatus('transcribing');
      setError(null);
      setTranscript(null);
      setExtracted(null);

      // Construct M4A URL
      const audioUrl = `https://customer-${streamCustomerCode}.cloudflarestream.com/${streamUid}/downloads/audio.m4a`;
      console.log('🎵 [EnhancedTranscription] Audio URL:', audioUrl);

      // Transcribe audio
      const result = await transcribeAudio(audioUrl, (prog) => {
        setProgress(prog);
      });

      console.log('✅ [EnhancedTranscription] Transcription complete');
      console.log(`📝 [EnhancedTranscription] Text length: ${result.text?.length || 0} characters`);
      console.log(`🌍 [EnhancedTranscription] Language: ${result.language_code}`);
      console.log(`📊 [EnhancedTranscription] Confidence: ${result.confidence}`);

      setTranscript(result);

      // Extract structured information if transcript is not empty
      if (result.text && result.text.trim().length > 0) {
        // Pass the result directly since state update is async
        await extractInformation(result.text, result);
      } else {
        console.warn('⚠️ [EnhancedTranscription] Transcript is empty');
        setStatus('complete');
        if (onTranscriptComplete) {
          onTranscriptComplete(result);
        }
      }
    } catch (err: any) {
      console.error('❌ [EnhancedTranscription] Transcription failed:', err);
      // 用户友好的错误提示
      let userFriendlyMessage = 'Transcription failed. Please try again.';
      if (err.message?.includes('download') || err.message?.includes('fetch')) {
        userFriendlyMessage = 'Could not download audio file. Please check your network connection and try again.';
      } else if (err.message?.includes('timeout')) {
        userFriendlyMessage = 'Transcription timed out. The audio file may be too long.';
      }
      const friendlyError = new Error(userFriendlyMessage);
      setError(friendlyError);
      setStatus('error');
      if (onError) {
        onError(friendlyError);
      }
    }
  };

  // Pass transcriptResult directly since state update is async
  const extractInformation = async (transcriptText: string, transcriptResult?: AssemblyAITranscript) => {
    // Use passed transcriptResult or fallback to state (for re-extraction)
    const currentTranscript = transcriptResult || transcript;

    try {
      setStatus('extracting');
      console.log('🤖 [EnhancedTranscription] Extracting structured information and tags...');

      // Run both extractions in parallel for better performance
      const extractionPromises: Promise<any>[] = [
        extractJobInfo(transcriptText, userInput),
      ];

      // Only extract tags if videoId is provided
      if (videoId) {
        console.log('🏷️ [EnhancedTranscription] Will also extract tags for videoId:', videoId);
        extractionPromises.push(extractTagsFromVideoId(videoId, transcriptText));
      }

      const results = await Promise.allSettled(extractionPromises);

      // Handle job info extraction result
      let extractedInfo: ExtractedJobInfo | null = null;
      if (results[0].status === 'fulfilled') {
        extractedInfo = results[0].value as ExtractedJobInfo;
        setExtracted(extractedInfo);
        console.log('✅ [EnhancedTranscription] Job info extraction complete:', extractedInfo);
      } else {
        console.error('❌ [EnhancedTranscription] Job info extraction failed:', results[0].reason);
      }

      // Handle tags extraction result
      let tags: ExtractedTags | null = null;
      if (results[1] && results[1].status === 'fulfilled') {
        tags = results[1].value as ExtractedTags;
        setExtractedTags(tags);
        console.log('✅ [EnhancedTranscription] Tags extraction complete:', tags);
      } else if (results[1]) {
        console.error('❌ [EnhancedTranscription] Tags extraction failed:', results[1].reason);
      }

      setStatus('complete');
      // Use currentTranscript instead of state variable (which may not be updated yet)
      if (onTranscriptComplete && currentTranscript) {
        console.log('📞 [EnhancedTranscription] Calling onTranscriptComplete with extracted data');
        onTranscriptComplete(currentTranscript, extractedInfo || undefined, tags || undefined);
      } else {
        console.warn('⚠️ [EnhancedTranscription] Cannot call onTranscriptComplete: missing transcript or callback');
      }
    } catch (extractError: any) {
      console.error('❌ [EnhancedTranscription] Extraction failed:', extractError);
      // Continue even if extraction fails
      setStatus('complete');
      if (onTranscriptComplete && currentTranscript) {
        onTranscriptComplete(currentTranscript);
      }
    }
  };

  const reExtract = async () => {
    if (!transcript?.text) {
      console.warn('⚠️ [EnhancedTranscription] No transcript available for re-extraction');
      return;
    }
    await extractInformation(transcript.text);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>🎤 AI Transcription & Extraction</Text>
        <Text style={styles.subtitle}>
          Automatically transcribe your video and extract job information
        </Text>
      </View>

      {/* Audio Check Progress */}
      {status === 'checking_audio' && (
        <View style={styles.progressContainer}>
          <ActivityIndicator color="#007AFF" size="small" />
          <Text style={styles.progressText}>{audioCheckProgress}</Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[
            styles.button,
            styles.primaryButton,
            (status === 'checking_audio' || status === 'transcribing' || status === 'extracting') && styles.buttonDisabled
          ]}
          onPress={startTranscription}
          disabled={status === 'checking_audio' || status === 'transcribing' || status === 'extracting'}
        >
          {(status === 'checking_audio' || status === 'transcribing') ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonIcon}>🎙️</Text>
          )}
          <Text style={styles.buttonText}>
            {status === 'checking_audio'
              ? 'Transcription in progress'
              : status === 'transcribing'
                ? 'Transcripting...'
                : transcript
                  ? 'Re-transcribe'
                  : 'Start Transcription'}
          </Text>
        </TouchableOpacity>

        {transcript && (
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={() => setShowTranscriptModal(true)}
          >
            <Text style={styles.buttonIcon}>📄</Text>
            <Text style={styles.buttonText}>View Text</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Re-extract Button */}
      {transcript && extracted && (
        <TouchableOpacity
          style={[styles.button, styles.tertiaryButton, status === 'extracting' && styles.buttonDisabled]}
          onPress={reExtract}
          disabled={status === 'extracting'}
        >
          {status === 'extracting' ? (
            <ActivityIndicator color="#007AFF" size="small" />
          ) : (
            <Text style={styles.buttonIcon}>🤖</Text>
          )}
          <Text style={[styles.buttonText, styles.tertiaryButtonText]}>
            {status === 'extracting' ? 'Extracting...' : 'Re-extract Information'}
          </Text>
        </TouchableOpacity>
      )}

      {/* Progress Indicator */}
      {status === 'transcribing' && progress && (
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>
            {progress.status === 'queued' && '⏳ Waiting in queue...'}
            {progress.status === 'processing' && `🎙️ Transcribing... ${progress.progress || 0}%`}
            {progress.status === 'completed' && '✅ Transcription complete!'}
          </Text>
        </View>
      )}

      {status === 'extracting' && (
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>🤖 Extracting job information...</Text>
        </View>
      )}

      {/* Status Display */}
      {status === 'complete' && transcript && (
        <View style={styles.statusContainer}>
          <Text style={styles.statusIcon}>✅</Text>
          <View style={styles.statusTextContainer}>
            <Text style={styles.statusTitle}>Transcription Complete!</Text>
            <Text style={styles.statusDetails}>
              {transcript.text?.length || 0} characters • {transcript.language_code} • {((transcript.confidence || 0) * 100).toFixed(1)}% confidence
            </Text>
            {extracted && (
              <Text style={styles.statusExtracted}>
                ✨ Information extracted and auto-filled
              </Text>
            )}
          </View>
        </View>
      )}

      {status === 'error' && error && (
        <View style={styles.errorContainer}>
          <View style={styles.errorContent}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorText}>
              {error.message}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              console.log('🔄 [EnhancedTranscription] Retrying transcription...');
              setError(null);
              setStatus('idle');
              startAudioCheck();
            }}
          >
            <Text style={styles.retryButtonText}>🔄 Try Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Transcript Modal */}
      <Modal
        visible={showTranscriptModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowTranscriptModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Transcript</Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowTranscriptModal(false)}
            >
              <Text style={styles.modalCloseText}>Done</Text>
            </TouchableOpacity>
          </View>

          {transcript && (
            <View style={styles.modalMetadata}>
              <Text style={styles.metadataItem}>
                🌍 Language: {transcript.language_code}
              </Text>
              <Text style={styles.metadataItem}>
                📊 Confidence: {((transcript.confidence || 0) * 100).toFixed(1)}%
              </Text>
              <Text style={styles.metadataItem}>
                📝 Characters: {transcript.text?.length || 0}
              </Text>
            </View>
          )}

          <ScrollView style={styles.modalContent}>
            <Text style={styles.transcriptText}>
              {transcript?.text || 'No transcript available'}
            </Text>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: '#34C759',
  },
  tertiaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonIcon: {
    fontSize: 18,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  tertiaryButtonText: {
    color: '#007AFF',
  },
  progressContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  statusContainer: {
    flexDirection: 'row',
    backgroundColor: '#e8f5e9',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    gap: 12,
  },
  statusIcon: {
    fontSize: 24,
  },
  statusTextContainer: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2e7d32',
    marginBottom: 4,
  },
  statusDetails: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  statusExtracted: {
    fontSize: 13,
    color: '#2e7d32',
    fontWeight: '500',
  },
  errorContainer: {
    backgroundColor: '#fff8e1',
    borderRadius: 8,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#ffcc02',
  },
  errorContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  errorIcon: {
    fontSize: 24,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#6d4c00',
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  modalCloseButton: {
    padding: 8,
  },
  modalCloseText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  modalMetadata: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  metadataItem: {
    fontSize: 13,
    color: '#666',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  transcriptText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#1a1a1a',
  },
});

