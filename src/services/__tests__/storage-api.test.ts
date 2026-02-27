/**
 * Storage API Service Tests
 *
 * Tests for the Storage (R2) API service
 * All Storage API calls go through: https://api.jobumi.com/api/v1/storage/*
 */

import { API_BASE_URL, API_ENDPOINTS, buildApiUrl, R2_CONFIG, buildR2Url, getStoragePath } from '@/src/config/api';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

// ============================================================================
// Storage API Endpoint Tests
// ============================================================================

describe('Storage API Endpoints', () => {
  describe('Upload URL', () => {
    it('should have correct upload-url endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.storage.uploadUrl);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/storage/upload-url`);
    });
  });

  describe('Direct Upload', () => {
    it('should have correct upload endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.storage.upload);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/storage/upload`);
    });
  });

  describe('List Files', () => {
    it('should have correct list endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.storage.list);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/storage/list`);
    });
  });

  describe('File Operations', () => {
    it('should generate correct file endpoint', () => {
      const path = 'jd/video/test.mp4';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.storage.file(path));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/storage/file/${path}`);
    });

    it('should generate correct delete endpoint', () => {
      const path = 'jd/video/test.mp4';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.storage.delete(path));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/storage/file/${path}`);
    });
  });
});

// ============================================================================
// R2 Configuration Tests
// ============================================================================

describe('R2 Configuration', () => {
  describe('R2_CONFIG', () => {
    it('should have correct bucket name', () => {
      expect(R2_CONFIG.bucketName).toBe('jobumi-video');
    });

    it('should have correct public base URL', () => {
      expect(R2_CONFIG.publicBaseUrl).toBeDefined();
      expect(R2_CONFIG.publicBaseUrl).toContain('r2');
    });
  });

  describe('buildR2Url', () => {
    it('should build correct R2 public URL', () => {
      const path = 'jd/video/test.mp4';
      const url = buildR2Url(path);
      expect(url).toBe(`${R2_CONFIG.publicBaseUrl}/${path}`);
    });

    it('should handle paths with leading slash', () => {
      const path = '/jd/video/test.mp4';
      const url = buildR2Url(path);
      // Should normalize the path
      expect(url).toContain('jd/video/test.mp4');
    });
  });

  describe('getStoragePath', () => {
    it('should return correct path for JD video', () => {
      const path = getStoragePath('jd', 'video');
      expect(path).toBe('jd/video');
    });

    it('should return correct path for JD audio', () => {
      const path = getStoragePath('jd', 'audio');
      expect(path).toBe('jd/audio');
    });

    it('should return correct path for CV document', () => {
      const path = getStoragePath('cv', 'document');
      expect(path).toBe('cv/document');
    });

    it('should return correct path for CV video', () => {
      const path = getStoragePath('cv', 'video');
      expect(path).toBe('cv/video');
    });

    it('should return correct path for company video', () => {
      const path = getStoragePath('company', 'video');
      expect(path).toBe('company/video');
    });

    it('should return correct path for moment video', () => {
      const path = getStoragePath('moment', 'video');
      expect(path).toBe('moment/video');
    });

    it('should return correct path for course video', () => {
      const path = getStoragePath('course', 'video');
      expect(path).toBe('course/video');
    });

    it('should return correct path for pics', () => {
      const path = getStoragePath('pics', 'avatar');
      expect(path).toBe('pics/avatar');
    });
  });
});

// ============================================================================
// Storage API Response Format Tests
// ============================================================================

describe('Storage API Response Formats', () => {
  describe('Upload URL Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        uploadUrl: 'https://r2.example.com/upload?signature=xxx',
        key: 'jd/video/test.mp4',
        expiresAt: '2024-01-01T01:00:00Z',
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('uploadUrl');
      expect(mockResponse).toHaveProperty('key');
    });
  });

  describe('List Files Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        files: [
          { key: 'jd/video/test1.mp4', size: 1024000, lastModified: '2024-01-01T00:00:00Z' },
          { key: 'jd/video/test2.mp4', size: 2048000, lastModified: '2024-01-02T00:00:00Z' },
        ],
        truncated: false,
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('files');
      expect(Array.isArray(mockResponse.files)).toBe(true);
    });
  });
});

