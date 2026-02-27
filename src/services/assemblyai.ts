/**
 * ASR (Automatic Speech Recognition) Service
 *
 * All ASR API calls now go through the unified JobUmi API:
 * https://api.jobumi.com/api/v1/asr/*
 *
 * API 文档: JobUmi-App/PRD/API/API-Reference.md
 *
 * This service provides speech-to-text transcription via the unified API.
 * The backend uses AssemblyAI for actual transcription.
 */

import { API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

// Legacy direct API access (fallback only)
const ASSEMBLYAI_API_KEY = 'b7224676719c40c9ab01089445cd1385';
const ASSEMBLYAI_API_BASE = 'https://api.assemblyai.com/v2';

export interface AssemblyAITranscript {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'error';
  text?: string;
  language_code?: string;
  confidence?: number;
  audio_duration?: number;
  words?: Array<{
    text: string;
    start: number;
    end: number;
    confidence: number;
  }>;
  error?: string;
}

export interface TranscriptionProgress {
  status: 'queued' | 'processing' | 'completed' | 'error';
  progress?: number; // 0-100
  message?: string;
}

/**
 * Submit audio URL for transcription via unified API
 * POST /api/v1/asr/transcribe
 */
export async function submitTranscription(audioUrl: string): Promise<string> {
  console.log('📡 [ASR] Submitting transcription request via unified API...');
  console.log('🎵 [ASR] Audio URL:', audioUrl);

  const url = buildApiUrl(API_ENDPOINTS.asr.transcribe);
  console.log('[ASR] Transcribe URL:', url);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        audioUrl: audioUrl, // Backend expects 'audioUrl', not 'audio_url'
      }),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ [ASR] Transcription submitted via unified API, ID:', data.jobId || data.id);
      return data.jobId || data.id;
    }

    // Log the error for debugging
    const errorText = await response.text().catch(() => '');
    console.log('⚠️ [ASR] Unified API failed:', response.status, errorText, ', falling back to direct AssemblyAI...');
  } catch (error) {
    console.log('⚠️ [ASR] Unified API error, falling back to direct AssemblyAI...', error);
  }

  // Fallback: Direct AssemblyAI API
  const response = await fetch(`${ASSEMBLYAI_API_BASE}/transcript`, {
    method: 'POST',
    headers: {
      'Authorization': ASSEMBLYAI_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      audio_url: audioUrl,
      language_detection: true,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('❌ [ASR] Submission failed:', response.status, error);
    throw new Error(`ASR submission failed: ${response.status} ${error}`);
  }

  const data = await response.json();
  console.log('✅ [ASR] Transcription submitted via direct API, ID:', data.id);

  return data.id;
}

/**
 * Get transcription status and result
 * GET /api/v1/asr/{jobId}
 */
export async function getTranscription(transcriptId: string): Promise<AssemblyAITranscript> {
  // Try unified API first
  const url = buildApiUrl(API_ENDPOINTS.asr.byId(transcriptId));
  console.log('[ASR] Get transcription URL:', url);

  try {
    const response = await fetch(url);

    if (response.ok) {
      const data = await response.json();
      // Map unified API response to AssemblyAITranscript format
      // Backend returns: { success, jobId, status, text, language, confidence, duration, error }
      return {
        id: data.jobId || transcriptId,
        status: data.status,
        text: data.text, // Backend returns text directly, not nested in transcript
        language_code: data.language,
        confidence: data.confidence,
        audio_duration: data.duration,
        words: data.words,
        error: data.error,
      };
    }
  } catch (error) {
    console.log('⚠️ [ASR] Unified API error, falling back to direct API...', error);
  }

  // Fallback: Direct AssemblyAI API
  const response = await fetch(`${ASSEMBLYAI_API_BASE}/transcript/${transcriptId}`, {
    headers: {
      'Authorization': ASSEMBLYAI_API_KEY,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get transcription: ${response.status} ${error}`);
  }

  return response.json();
}

/**
 * Poll for transcription completion
 */
export async function pollTranscription(
  transcriptId: string,
  onProgress?: (progress: TranscriptionProgress) => void,
  maxAttempts: number = 60,
  intervalMs: number = 3000
): Promise<AssemblyAITranscript> {
  console.log('⏳ [ASR] Polling for transcription completion...');
  console.log(`📊 [ASR] Max attempts: ${maxAttempts}, Interval: ${intervalMs}ms`);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const result = await getTranscription(transcriptId);

    console.log(`🔄 [ASR] Attempt ${attempt}/${maxAttempts}: status = ${result.status}`);

    // Call progress callback
    if (onProgress) {
      const progress: TranscriptionProgress = {
        status: result.status,
        progress: result.status === 'completed' ? 100 : 
                 result.status === 'processing' ? Math.min(90, attempt * 3) :
                 result.status === 'queued' ? 10 : 0,
        message: result.status === 'queued' ? 'Waiting in queue...' :
                result.status === 'processing' ? 'Transcribing audio...' :
                result.status === 'completed' ? 'Transcription complete!' :
                result.error || 'Processing...',
      };
      onProgress(progress);
    }

    // Check if completed
    if (result.status === 'completed') {
      console.log('✅ [ASR] Transcription completed!');
      console.log(`📝 [ASR] Text length: ${result.text?.length || 0} characters`);
      console.log(`🌍 [ASR] Language: ${result.language_code}`);
      console.log(`📊 [ASR] Confidence: ${result.confidence}`);
      console.log(`⏱️  [ASR] Duration: ${result.audio_duration} seconds`);
      return result;
    }

    // Check if error
    if (result.status === 'error') {
      console.error('❌ [ASR] Transcription failed:', result.error);
      throw new Error(result.error || 'Transcription failed');
    }

    // Wait before next attempt
    if (attempt < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
  }

  throw new Error('Transcription timeout: max polling attempts reached');
}

/**
 * Transcribe audio from URL (all-in-one function)
 */
export async function transcribeAudio(
  audioUrl: string,
  onProgress?: (progress: TranscriptionProgress) => void
): Promise<AssemblyAITranscript> {
  console.log('🎬 [ASR] Starting transcription process...');

  // Submit transcription
  const transcriptId = await submitTranscription(audioUrl);

  // Poll for completion
  const result = await pollTranscription(transcriptId, onProgress);

  return result;
}

/**
 * Get SRT subtitle file
 * GET /api/v1/asr/{jobId}/srt
 */
export async function getSrtSubtitle(jobId: string): Promise<string> {
  const url = buildApiUrl(API_ENDPOINTS.asr.srt(jobId));
  console.log('[ASR] Get SRT URL:', url);

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get SRT: ${response.status} ${error}`);
  }

  return response.text();
}

/**
 * Get VTT subtitle file
 * GET /api/v1/asr/{jobId}/vtt
 */
export async function getVttSubtitle(jobId: string): Promise<string> {
  const url = buildApiUrl(API_ENDPOINTS.asr.vtt(jobId));
  console.log('[ASR] Get VTT URL:', url);

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get VTT: ${response.status} ${error}`);
  }

  return response.text();
}

/**
 * Save transcription result to R2
 * POST /api/v1/asr/{jobId}/save
 */
export async function saveTranscription(jobId: string): Promise<void> {
  const url = buildApiUrl(API_ENDPOINTS.asr.save(jobId));
  console.log('[ASR] Save transcription URL:', url);

  const response = await fetch(url, {
    method: 'POST',
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to save transcription: ${response.status} ${error}`);
  }
}

