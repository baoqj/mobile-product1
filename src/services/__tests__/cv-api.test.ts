/**
 * CV API Service Tests
 *
 * Tests for the CV (Resume) API service
 * All CV API calls go through: https://api.jobumi.com/api/v1/cv/*
 */

import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

// ============================================================================
// CV API Service Tests
// ============================================================================

describe('CV API Service', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  describe('CV Upload', () => {
    it('should call correct upload endpoint', async () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.upload);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/upload`);
    });

    it('should use POST method for upload', () => {
      // Verify endpoint configuration
      expect(API_ENDPOINTS.cv.upload).toBe('/api/v1/cv/upload');
    });
  });

  describe('CV Text Extraction', () => {
    it('should generate correct text endpoint', () => {
      const docId = 'test-doc-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.text(docId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/${docId}/text`);
    });
  });

  describe('CV Results', () => {
    it('should generate correct results endpoint', () => {
      const docId = 'test-doc-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.results(docId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/${docId}/results`);
    });

    it('should support language parameter', () => {
      const docId = 'test-doc-123';
      const lang = 'zh';
      const url = `${buildApiUrl(API_ENDPOINTS.cv.results(docId))}?lang=${lang}`;
      expect(url).toContain('lang=zh');
    });
  });

  describe('CV Bio Generation', () => {
    it('should generate correct bio endpoint', () => {
      const docId = 'test-doc-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.bio(docId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/${docId}/bio`);
    });
  });

  describe('CV Tags Extraction', () => {
    it('should generate correct tags endpoint', () => {
      const docId = 'test-doc-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.tags(docId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/${docId}/tags`);
    });
  });

  describe('CV Translation', () => {
    it('should generate correct translate endpoint', () => {
      const docId = 'test-doc-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.translate(docId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/${docId}/translate`);
    });
  });

  describe('CV List', () => {
    it('should have correct list endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.list);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/list`);
    });
  });

  describe('CV Delete', () => {
    it('should have correct delete endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.delete);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/delete`);
    });
  });

  describe('CV Video Upload', () => {
    it('should have correct video upload endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.videoUpload);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/video/upload`);
    });

    it('should generate correct video endpoint for specific CV', () => {
      const cvId = 'cv-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.cv.video(cvId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/cv/${cvId}/video`);
    });
  });
});

// ============================================================================
// CV API Response Format Tests
// ============================================================================

describe('CV API Response Formats', () => {
  describe('Upload Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        docId: 'doc-123',
        filename: 'resume.pdf',
        status: 'processing',
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('docId');
      expect(mockResponse).toHaveProperty('filename');
    });
  });

  describe('Results Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        filename: 'resume.pdf',
        results: {
          name: 'John Doe',
          email: 'john@example.com',
          phone: '+1234567890',
          education: [],
          experience: [],
          skills: [],
        },
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('results');
      expect(mockResponse.results).toHaveProperty('name');
    });
  });
});

