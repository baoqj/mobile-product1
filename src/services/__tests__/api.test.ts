/**
 * API Service Tests
 *
 * Tests for the unified JobUmi API service
 * All API calls go through: https://api.jobumi.com/api/v1/*
 */

import {
  API_BASE_URL,
  API_ENDPOINTS,
  buildApiUrl,
  buildR2Url,
  getStoragePath,
  R2_CONFIG,
} from '@/src/config/api';

// ============================================================================
// API Configuration Tests
// ============================================================================

describe('API Configuration', () => {
  describe('API_BASE_URL', () => {
    it('should have correct base URL', () => {
      expect(API_BASE_URL).toBe('https://api.jobumi.com');
    });
  });

  describe('buildApiUrl', () => {
    it('should build URL with leading slash', () => {
      const url = buildApiUrl('/api/v1/auth/login');
      expect(url).toBe('https://api.jobumi.com/api/v1/auth/login');
    });

    it('should build URL without leading slash', () => {
      const url = buildApiUrl('api/v1/auth/login');
      expect(url).toBe('https://api.jobumi.com/api/v1/auth/login');
    });
  });

  describe('buildR2Url', () => {
    it('should build R2 public URL', () => {
      const url = buildR2Url('jd/video/test.mp4');
      expect(url).toBe(`${R2_CONFIG.publicBaseUrl}/jd/video/test.mp4`);
    });
  });

  describe('getStoragePath', () => {
    it('should return correct path for JD video', () => {
      const path = getStoragePath('jd', 'video');
      expect(path).toBe('jd/video');
    });

    it('should return correct path for CV document', () => {
      const path = getStoragePath('cv', 'document');
      expect(path).toBe('cv/document');
    });

    it('should return fallback path for unknown category', () => {
      const path = getStoragePath('jd', 'unknown');
      expect(path).toBe('jd/unknown');
    });
  });
});

// ============================================================================
// API Endpoints Tests
// ============================================================================

describe('API Endpoints', () => {
  describe('Auth Endpoints', () => {
    it('should have correct login endpoint', () => {
      expect(API_ENDPOINTS.auth.login).toBe('/api/v1/auth/login');
    });

    it('should have correct register endpoint', () => {
      expect(API_ENDPOINTS.auth.register).toBe('/api/v1/auth/register');
    });

    it('should have correct logout endpoint', () => {
      expect(API_ENDPOINTS.auth.logout).toBe('/api/v1/auth/logout');
    });
  });

  describe('CV Endpoints', () => {
    it('should have correct upload endpoint', () => {
      expect(API_ENDPOINTS.cv.upload).toBe('/api/v1/cv/upload');
    });

    it('should generate correct byId endpoint', () => {
      expect(API_ENDPOINTS.cv.byId('doc123')).toBe('/api/v1/cv/doc123');
    });

    it('should generate correct results endpoint', () => {
      expect(API_ENDPOINTS.cv.results('doc123')).toBe('/api/v1/cv/doc123/results');
    });

    it('should generate correct bio endpoint', () => {
      expect(API_ENDPOINTS.cv.bio('doc123')).toBe('/api/v1/cv/doc123/bio');
    });

    it('should generate correct tags endpoint', () => {
      expect(API_ENDPOINTS.cv.tags('doc123')).toBe('/api/v1/cv/doc123/tags');
    });
  });

  describe('JD Endpoints', () => {
    it('should have correct extractTags endpoint', () => {
      expect(API_ENDPOINTS.jd.extractTags('batch123')).toBe('/api/v1/jd/batch/batch123/extract-tags');
    });

    it('should generate correct batch endpoint', () => {
      expect(API_ENDPOINTS.jd.batch('batch123')).toBe('/api/v1/jd/batch/batch123');
    });

    it('should generate correct generate endpoint', () => {
      expect(API_ENDPOINTS.jd.generate('batch123')).toBe('/api/v1/jd/batch/batch123/generate');
    });

    it('should generate correct analysis endpoint', () => {
      expect(API_ENDPOINTS.jd.analysis('batch123')).toBe('/api/v1/jd/batch/batch123/analysis');
    });
  });

  describe('ASR Endpoints', () => {
    it('should have correct transcribe endpoint', () => {
      expect(API_ENDPOINTS.asr.transcribe).toBe('/api/v1/asr/transcribe');
    });

    it('should generate correct byId endpoint', () => {
      expect(API_ENDPOINTS.asr.byId('job123')).toBe('/api/v1/asr/job123');
    });

    it('should generate correct srt endpoint', () => {
      expect(API_ENDPOINTS.asr.srt('job123')).toBe('/api/v1/asr/job123/srt');
    });

    it('should generate correct vtt endpoint', () => {
      expect(API_ENDPOINTS.asr.vtt('job123')).toBe('/api/v1/asr/job123/vtt');
    });
  });

  describe('Videos Endpoints', () => {
    it('should have correct upload init endpoint', () => {
      expect(API_ENDPOINTS.videos.upload.init).toBe('/api/v1/videos/upload/init');
    });

    it('should have correct TUS endpoint', () => {
      expect(API_ENDPOINTS.videos.upload.tus).toBe('/api/v1/videos/upload/tus');
    });

    it('should have correct TUS complete endpoint', () => {
      expect(API_ENDPOINTS.videos.upload.tusComplete).toBe('/api/v1/videos/upload/tus/complete');
    });
  });
});

