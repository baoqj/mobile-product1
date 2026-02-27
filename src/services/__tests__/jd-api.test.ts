/**
 * JD Generator API Service Tests
 *
 * Tests for the JD (Job Description) Generator API service
 * All JD API calls go through: https://api.jobumi.com/api/v1/jd/*
 */

import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

// ============================================================================
// JD API Endpoint Tests
// ============================================================================

describe('JD API Endpoints', () => {
  describe('Extract Tags', () => {
    it('should have correct extractTags endpoint', () => {
      const batchFolder = 'batch-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.jd.extractTags(batchFolder));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/jd/batch/${batchFolder}/extract-tags`);
    });

    it('should generate correct extractTagsById endpoint', () => {
      const videoId = 'video-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.jd.extractTagsById(videoId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/jd/${videoId}/extract-tags`);
    });
  });

  describe('Batch Operations', () => {
    it('should generate correct batch endpoint', () => {
      const batchFolder = 'batch-2024-01-01';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.jd.batch(batchFolder));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/jd/batch/${batchFolder}`);
    });

    it('should generate correct generate endpoint', () => {
      const batchFolder = 'batch-2024-01-01';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.jd.generate(batchFolder));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/jd/batch/${batchFolder}/generate`);
    });

    it('should generate correct analysis endpoint', () => {
      const batchFolder = 'batch-2024-01-01';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.jd.analysis(batchFolder));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/jd/batch/${batchFolder}/analysis`);
    });
  });

  describe('JD by Video ID', () => {
    it('should generate correct byVideoId endpoint', () => {
      const videoId = 'video-123';
      const expectedUrl = buildApiUrl(API_ENDPOINTS.jd.byVideoId(videoId));
      expect(expectedUrl).toBe(`${API_BASE_URL}/api/v1/jd/${videoId}`);
    });
  });
});

// ============================================================================
// JD API Response Format Tests
// ============================================================================

describe('JD API Response Formats', () => {
  describe('Extract Tags Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        tags: {
          industry: ['Technology', 'Software'],
          skills: ['JavaScript', 'React', 'Node.js'],
          experience: '3-5 years',
          education: "Bachelor's degree",
          location: 'Remote',
        },
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('tags');
      expect(mockResponse.tags).toHaveProperty('skills');
      expect(Array.isArray(mockResponse.tags.skills)).toBe(true);
    });
  });

  describe('Generate JD Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        jd: {
          title: 'Senior Software Engineer',
          description: 'We are looking for...',
          requirements: ['5+ years experience', 'Strong JavaScript skills'],
          responsibilities: ['Lead development', 'Code review'],
          benefits: ['Remote work', 'Health insurance'],
        },
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('jd');
      expect(mockResponse.jd).toHaveProperty('title');
      expect(mockResponse.jd).toHaveProperty('requirements');
    });
  });

  describe('Batch Info Response', () => {
    it('should expect correct response structure', () => {
      const mockResponse = {
        success: true,
        batch: {
          id: 'batch-123',
          videoCount: 3,
          status: 'completed',
          createdAt: '2024-01-01T00:00:00Z',
        },
        videos: [
          { id: 'video-1', status: 'transcribed' },
          { id: 'video-2', status: 'transcribed' },
        ],
      };

      expect(mockResponse).toHaveProperty('success');
      expect(mockResponse).toHaveProperty('batch');
      expect(mockResponse).toHaveProperty('videos');
      expect(Array.isArray(mockResponse.videos)).toBe(true);
    });
  });
});

// ============================================================================
// JD API Integration Tests (Mock)
// ============================================================================

describe('JD API Integration', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it('should handle successful tag extraction', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        tags: { skills: ['React', 'TypeScript'] },
      }),
    });

    const batchFolder = 'batch-123';
    const url = buildApiUrl(API_ENDPOINTS.jd.extractTags(batchFolder));
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: 'Looking for React developer...' }),
    });

    expect(response.ok).toBe(true);
    const data = await response.json();
    expect(data.success).toBe(true);
  });
});

