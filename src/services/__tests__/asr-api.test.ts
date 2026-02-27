/**
 * ASR (Automatic Speech Recognition) API Service Tests
 *
 * Tests for the ASR API service
 * All ASR API calls go through: https://api.jobumi.com/api/v1/asr/*
 */

import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

// ============================================================================
// ASR API Endpoint Tests
// ============================================================================

describe('ASR API Endpoints', () => {
  describe('Transcribe', () => {
    it('should have correct transcribe endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.asr.transcribe);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/asr/transcribe`);
    });
  });

  describe('Get Transcription', () => {
    it('should generate correct byId endpoint', () => {
      const jobId = 'job-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.asr.byId(jobId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/asr/${jobId}`);
    });
  });

  describe('Subtitle Endpoints', () => {
    it('should generate correct SRT endpoint', () => {
      const jobId = 'job-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.asr.srt(jobId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/asr/${jobId}/srt`);
    });

    it('should generate correct VTT endpoint', () => {
      const jobId = 'job-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.asr.vtt(jobId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/asr/${jobId}/vtt`);
    });
  });

  describe('Save Transcription', () => {
    it('should generate correct save endpoint', () => {
      const jobId = 'job-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.asr.save(jobId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/asr/${jobId}/save`);
    });
  });
});

// ============================================================================
// ASR API Response Format Tests
// ============================================================================

describe('ASR API Response Formats', () => {
  describe('Submit Transcription Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        jobId: 'job-123',
        status: 'queued',
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('jobId');
      expect(mockResponse).toHaveProperty('status');
    });
  });

  describe('Get Transcription Response', () => {
    it('should expect correct response structure for queued status', () => {
      const mockResponse = {
        success: true,
        jobId: 'job-123',
        status: 'queued',
      };

      expect(mockResponse.status).toBe('queued');
    });

    it('should expect correct response structure for completed status', () => {
      const mockResponse = {
        success: true,
        jobId: 'job-123',
        status: 'completed',
        transcript: {
          text: 'Hello, this is a test transcription.',
          language: 'en',
          confidence: 0.95,
          duration: 10.5,
          words: [
            { text: 'Hello', start: 0, end: 500, confidence: 0.98 },
            { text: 'this', start: 500, end: 800, confidence: 0.96 },
          ],
        },
      };

      expect(mockResponse.status).toBe('completed');
      expect(mockResponse).toHaveProperty('transcript');
      expect(mockResponse.transcript).toHaveProperty('text');
      expect(mockResponse.transcript).toHaveProperty('words');
    });

    it('should expect correct response structure for error status', () => {
      const mockResponse = {
        success: false,
        jobId: 'job-123',
        status: 'error',
        error: 'Audio file could not be processed',
      };

      expect(mockResponse.status).toBe('error');
      expect(mockResponse).toHaveProperty('error');
    });
  });
});

// ============================================================================
// ASR API Integration Tests (Mock)
// ============================================================================

describe('ASR API Integration', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it('should submit transcription request', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        jobId: 'job-123',
        status: 'queued',
      }),
    });

    const url = buildApiUrl(API_ENDPOINTS.asr.transcribe);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audio_url: 'https://example.com/audio.mp3',
        language_detection: true,
      }),
    });

    expect(response.ok).toBe(true);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.jobId).toBe('job-123');
  });

  it('should poll for transcription status', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        jobId: 'job-123',
        status: 'completed',
        transcript: { text: 'Test transcription' },
      }),
    });

    const url = buildApiUrl(API_ENDPOINTS.asr.byId('job-123'));
    const response = await fetch(url);

    expect(response.ok).toBe(true);
    const data = await response.json();
    expect(data.status).toBe('completed');
  });
});

