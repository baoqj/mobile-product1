/**
 * Course API Service
 * Handles all course-related API calls
 */

import { API_BASE_URL } from '@/src/config/api';

export interface Course {
  id: string;
  authorId: string;
  title: string;
  description?: string;
  introVideoUrl?: string;
  thumbnailUrl?: string;
  category?: string;
  level?: string;
  totalDuration?: number;
  totalChapters?: number;
  totalLessons?: number;
  isFree: boolean;
  price?: number;
  currency?: string;
  status: string;
  enrollmentCount?: number;
  viewCount?: number;
  rating?: number;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface Chapter {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  orderIndex: number;
  isFree?: boolean;
  price?: number;
  duration?: number;
  lessonCount?: number;
  lessons?: Lesson[];
}

export interface Lesson {
  id: string;
  chapterId: string;
  courseId: string;
  title: string;
  description?: string;
  orderIndex: number;
  videoUrl?: string;
  duration?: number;
  aspectRatio?: string;
  isFree?: boolean;
  price?: number;
  resources?: string;
  viewCount?: number;
}

export interface CourseWithChapters extends Course {
  chapters: Chapter[];
}

/**
 * Get all published courses
 */
export async function getCourses(options?: {
  category?: string;
  level?: string;
  limit?: number;
  offset?: number;
}): Promise<Course[]> {
  try {
    const params = new URLSearchParams();
    if (options?.category) params.append('category', options.category);
    if (options?.level) params.append('level', options.level);
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.offset) params.append('offset', options.offset.toString());

    const url = `${API_BASE_URL}/api/v1/courses${params.toString() ? `?${params}` : ''}`;
    console.log('📚 Fetching courses from:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch courses: ${response.status}`);
    }

    const result = await response.json();
    console.log('✅ Courses fetched:', result.data?.length || 0);
    return result.data || [];
  } catch (error) {
    console.error('❌ Get courses error:', error);
    throw error;
  }
}

/**
 * Get course details by ID (includes chapters and lessons)
 */
export async function getCourseById(courseId: string): Promise<CourseWithChapters | null> {
  try {
    const url = `${API_BASE_URL}/api/v1/courses/${courseId}`;
    console.log('📚 Fetching course details:', courseId);

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Failed to fetch course: ${response.status}`);
    }

    const result = await response.json();
    console.log('✅ Course details fetched:', result.data?.title);
    return result.data || null;
  } catch (error) {
    console.error('❌ Get course error:', error);
    throw error;
  }
}

/**
 * Get lesson details by ID
 */
export async function getLessonById(courseId: string, lessonId: string): Promise<Lesson | null> {
  try {
    const url = `${API_BASE_URL}/api/v1/courses/${courseId}/lessons/${lessonId}`;
    console.log('📚 Fetching lesson:', lessonId);

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Failed to fetch lesson: ${response.status}`);
    }

    const result = await response.json();
    console.log('✅ Lesson fetched:', result.data?.title);
    return result.data || null;
  } catch (error) {
    console.error('❌ Get lesson error:', error);
    throw error;
  }
}

