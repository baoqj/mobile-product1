import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeColor } from '@/components/Themed';
import { Ionicons } from '@expo/vector-icons';
import { transcribeAudio, AssemblyAITranscript, TranscriptionProgress } from '@/src/services/assemblyai';
import { extractJobInfo, ExtractedJobInfo } from '@/src/services/groq-ai';

interface DirectTranscriptionProps {
  streamUid: string;
  streamCustomerCode?: string;
  onTranscriptComplete?: (transcript: AssemblyAITranscript, extracted?: ExtractedJobInfo) => void;
  onError?: (error: Error) => void;
  userInput?: Partial<ExtractedJobInfo>;
}

/**
 * Direct Transcription Component
 * Handles direct AssemblyAI transcription and Groq extraction
 */
export function DirectTranscription({
  streamUid,
  streamCustomerCode = '67f80l16ue00rili',
  onTranscriptComplete,
  onError,
  userInput,
}: DirectTranscriptionProps) {
  const router = useRouter();
  const tintColor = useThemeColor({}, 'tint');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');

  const [status, setStatus] = useState<'idle' | 'transcribing' | 'extracting' | 'complete' | 'error'>('idle');
  const [progress, setProgress] = useState<TranscriptionProgress | null>(null);
  const [transcript, setTranscript] = useState<AssemblyAITranscript | null>(null);
  const [extracted, setExtracted] = useState<ExtractedJobInfo | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const startTranscription = async () => {
    try {
      setStatus('transcribing');
      setError(null);

      // Construct M4A URL
      // Note: Cloudflare Stream uses 'audio.m4a' not 'default.m4a'
      // https://customer-67f80l16ue00rili.cloudflarestream.com/d8c0f46cf089a19c3bcb5e1dc43ca233/downloads/audio.m4a
      const audioUrl = `https://customer-${streamCustomerCode}.cloudflarestream.com/${streamUid}/downloads/audio.m4a`;
      console.log('🎵 [DirectTranscription] Audio URL:', audioUrl);

      // Transcribe audio
      const result = await transcribeAudio(audioUrl, (prog) => {
        setProgress(prog);
      });

      setTranscript(result);
      console.log('✅ [DirectTranscription] Transcription complete');

      // Extract structured information if transcript is not empty
      if (result.text && result.text.trim().length > 0) {
        setStatus('extracting');
        console.log('🤖 [DirectTranscription] Extracting structured information...');

        try {
          const extractedInfo = await extractJobInfo(result.text, userInput);
          setExtracted(extractedInfo);
          console.log('✅ [DirectTranscription] Extraction complete:', extractedInfo);

          setStatus('complete');
          if (onTranscriptComplete) {
            onTranscriptComplete(result, extractedInfo);
          }
        } catch (extractError: any) {
          console.error('❌ [DirectTranscription] Extraction failed:', extractError);
          // Continue even if extraction fails
          setStatus('complete');
          if (onTranscriptComplete) {
            onTranscriptComplete(result);
          }
        }
      } else {
        setStatus('complete');
        if (onTranscriptComplete) {
          onTranscriptComplete(result);
        }
      }
    } catch (err: any) {
      console.error('❌ [DirectTranscription] Failed:', err);
      setError(err);
      setStatus('error');
      if (onError) {
        onError(err);
      }
    }
  };

  const viewTranscript = () => {
    if (!transcript) return;

    router.push({
      pathname: '/(tabs)/post/recruiter/transcript-view',
      params: {
        transcript: transcript.text || '',
        language: transcript.language_code || 'unknown',
        confidence: transcript.confidence?.toString() || '0',
        duration: transcript.audio_duration?.toString() || '0',
      },
    });
  };

  return (
    <View style={styles.container}>
      {status === 'idle' && (
        <TouchableOpacity
          style={[styles.button, { backgroundColor: tintColor }]}
          onPress={startTranscription}
        >
          <Ionicons name="mic" size={20} color="white" />
          <Text style={styles.buttonText}>Start Direct Transcription</Text>
        </TouchableOpacity>
      )}

      {status === 'transcribing' && (
        <View style={styles.statusContainer}>
          <ActivityIndicator size="large" color={tintColor} />
          <Text style={[styles.statusText, { color: textColor }]}>
            {progress?.message || 'Transcribing audio...'}
          </Text>
          {progress?.progress !== undefined && (
            <Text style={[styles.progressText, { color: borderColor }]}>
              {progress.progress}%
            </Text>
          )}
        </View>
      )}

      {status === 'extracting' && (
        <View style={styles.statusContainer}>
          <ActivityIndicator size="large" color={tintColor} />
          <Text style={[styles.statusText, { color: textColor }]}>
            Extracting job information...
          </Text>
        </View>
      )}

      {status === 'complete' && transcript && (
        <View style={styles.resultContainer}>
          <Ionicons name="checkmark-circle" size={48} color="#4CAF50" />
          <Text style={[styles.successText, { color: textColor }]}>
            Transcription Complete!
          </Text>
          <Text style={[styles.infoText, { color: borderColor }]}>
            {transcript.text?.length || 0} characters • {transcript.language_code?.toUpperCase()}
          </Text>
          <TouchableOpacity
            style={[styles.viewButton, { borderColor: tintColor }]}
            onPress={viewTranscript}
          >
            <Text style={[styles.viewButtonText, { color: tintColor }]}>
              View Full Transcript
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {status === 'error' && error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color="#F44336" />
          <Text style={styles.errorText}>{error.message}</Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: tintColor }]}
            onPress={startTranscription}
          >
            <Text style={styles.buttonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  statusContainer: {
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
  },
  progressText: {
    fontSize: 14,
  },
  resultContainer: {
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  successText: {
    fontSize: 18,
    fontWeight: '600',
  },
  infoText: {
    fontSize: 14,
  },
  viewButton: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
  },
  viewButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  errorContainer: {
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  errorText: {
    color: '#F44336',
    fontSize: 16,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
});

