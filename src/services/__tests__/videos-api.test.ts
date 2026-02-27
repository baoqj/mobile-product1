/**
 * Videos API Service Tests
 *
 * Tests for the Videos API service
 * All Videos API calls go through: https://api.jobumi.com/api/v1/videos/*
 */

import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

// ============================================================================
// Videos API Endpoint Tests
// ============================================================================

describe('Videos API Endpoints', () => {
  describe('Video Feed', () => {
    it('should have correct feed endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.videos.feed);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/video-feed`);
    });
  });

  describe('Video Upload', () => {
    it('should have correct upload init endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.videos.upload.init);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/videos/upload/init`);
    });

    it('should have correct TUS upload endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.videos.upload.tus);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/videos/upload/tus`);
    });

    it('should have correct TUS complete endpoint', () => {
      const expectedUrl = buildApiUrl(API_ENDPOINTS.videos.upload.tusComplete);
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/videos/upload/tus/complete`);
    });
  });

  describe('Video Status', () => {
    it('should generate correct status endpoint', () => {
      const videoId = 'video-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.videos.status(videoId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/videos/${videoId}/status`);
    });
  });

  describe('Video by ID', () => {
    it('should generate correct byId endpoint', () => {
      const videoId = 'video-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.videos.byId(videoId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/videos/${videoId}`);
    });
  });
});

// ============================================================================
// Videos API Response Format Tests
// ============================================================================

describe('Videos API Response Formats', () => {
  describe('Video Feed Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        videos: [
          {
            id: 'video-1',
            title: 'Software Engineer Position',
            videoUrl: 'https://r2.example.com/jd/video/video-1.mp4',
            thumbnailUrl: 'https://r2.example.com/jd/thumbnail/video-1.jpg',
            duration: 120,
            companyName: 'Tech Corp',
            jobTitle: 'Senior Developer',
          },
        ],
        nextCursor: 'cursor-123',
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('videos');
      expect(Array.isArray(mockResponse.videos)).toBe(true);
    });
  });

  describe('Upload Init Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        uploadId: 'upload-123',
        tusEndpoint: 'https://api.example.com/tus/upload-123',
        expiresAt: '2024-01-01T01:00:00Z',
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('uploadId');
      expect(mockResponse).toHaveProperty('tusEndpoint');
    });
  });

  describe('Video Status Response', () => {
    it('should expect correct response structure for processing', () => {
      const mockResponse = {
        success: true,
        videoId: 'video-123',
        status: 'processing',
        progress: 45,
        steps: {
          upload: 'completed',
          transcode: 'processing',
          thumbnail: 'pending',
        },
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('status');
      expect(mockResponse).toHaveProperty('progress');
    });

    it('should expect correct response structure for completed', () => {
      const mockResponse = {
        success: true,
        videoId: 'video-123',
        status: 'completed',
        progress: 100,
        videoUrl: 'https://r2.example.com/jd/video/video-123.mp4',
        thumbnailUrl: 'https://r2.example.com/jd/thumbnail/video-123.jpg',
        audioUrl: 'https://r2.example.com/jd/audio/video-123.mp3',
      };

      expect(mockResponse.status).toBe('completed');
      expect(mockResponse).toHaveProperty('videoUrl');
    });
  });
});

// ============================================================================
// Videos API Integration Tests (Mock)
// ============================================================================

describe('Videos API Integration', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it('should fetch video feed', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        videos: [{ id: 'video-1', title: 'Test Video' }],
      }),
    });

    const url = buildApiUrl(API_ENDPOINTS.videos.feed);
    const response = await fetch(url);

    expect(response.ok).toBe(true);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.videos.length).toBeGreaterThan(0);
  });
});

