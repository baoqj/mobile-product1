/**
 * CV Analysis API Service
 *
 * All CV API calls now go through the unified JobUmi API:
 * https://api.jobumi.com/api/v1/cv/*
 *
 * API 文档: JobUmi-App/PRD/API/API-Reference.md
 *
 * 典型流程:
 * 1. POST /api/v1/cv/upload - 上传文件，返回 docId
 * 2. GET /api/v1/cv/{docId}/text - 获取提取的原文本
 * 3. GET /api/v1/cv/{docId}/results - 获取结构化数据
 * 4. POST /api/v1/cv/{docId}/bio - 生成 bio（可选）
 * 5. POST /api/v1/cv/{docId}/tags - 提取标签
 * 6. POST /api/v1/cv/{docId}/translate - 翻译简历
 */

import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

// Bearer token for authentication (从环境变量获取或使用默认值)
const BEARER_TOKEN = process.env.EXPO_PUBLIC_CV_API_TOKEN || '';

export interface CVFile {
  filename: string;
  size: number;
  uploadedAt: string;
}

export interface CVResult {
  filename: string;
  status: 'processing' | 'completed' | 'failed';
  // Raw text can come in multiple field names
  rawText?: string;
  raw_text?: string;
  text?: string;
  error?: string;
  // Data can be nested or flat
  data?: {
    personalInfo?: {
      name?: string;
      email?: string;
      phone?: string;
      location?: string;
      linkedin?: string;
      github?: string;
    };
    personal_info?: {
      name?: string;
      email?: string;
      phone?: string;
      location?: string;
      linkedin?: string;
      github?: string;
    };
    summary?: string;
    experience?: Array<{
      title: string;
      company: string;
      location?: string;
      startDate: string;
      start_date?: string;
      endDate?: string;
      end_date?: string;
      description: string;
      responsibilities?: string[];
    }>;
    work_experience?: Array<{
      title: string;
      company: string;
      location?: string;
      startDate?: string;
      start_date?: string;
      endDate?: string;
      end_date?: string;
      description: string;
      responsibilities?: string[];
    }>;
    education?: Array<{
      school: string;
      degree: string;
      field: string;
      location?: string;
      startDate?: string;
      start_date?: string;
      endDate?: string;
      end_date?: string;
      gpa?: string;
    }>;
    skills?: string[];
    languages?: Array<{
      language: string;
      proficiency: string;
    }>;
    certifications?: Array<{
      name: string;
      issuer: string;
      date: string;
    }>;
  };
  // Some APIs return data at root level
  personalInfo?: any;
  personal_info?: any;
  summary?: string;
  experience?: any[];
  work_experience?: any[];
  education?: any[];
  skills?: string[];
  languages?: any[];
  certifications?: any[];
  processedAt?: string;
}

// 上传响应接口
// 新 API 返回格式
export interface UploadResponse {
  success: boolean;
  error?: string;
  docId?: string;
  status?: string;
  result?: {
    docId: string;
    lang_detected: string;
    extracted: Record<string, {
      name?: string;
      email?: string;
      phone?: string;
      address?: string;
      profile?: string;
      education?: Array<{ school?: string; degree?: string; field?: string; year?: string }>;
      experience?: Array<{ company?: string; position?: string; duration?: string; description?: string }>;
      skills?: string[];
      certifications?: string[];
      position_applied?: string;
    }>;
    bio: Record<string, string>;
    tags: Record<string, string[]>;
    storage: {
      original: { exists: boolean; r2Key: string };
      text: { exists: boolean; r2Key: string };
      result: { exists: boolean; r2Key: string };
    };
    file_format: string;
    status: string;
  };
  // 旧 API 兼容字段（可选）
  message?: string;
  batch_id?: string;
  results?: Array<{
    filename: string;
    original_filename: string;
    success: boolean;
    message: string;
    file_format: string;
    text?: string;
    storage?: {
      original: { r2Key: string };
      text: { r2Key: string };
      result: { r2Key: string };
    };
    converted_at: string;
  }>;
  errors?: any[];
}

// 文本响应接口
export interface TextResponse {
  success: boolean;
  filename: string;
  text: string;
}

// 结果响应接口
export interface ResultsResponse {
  success: boolean;
  status: string;
  filename: string;
  lang: string;
  result: {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;
    summary?: string;
    education?: any[];
    experience?: any[];
    skills?: string[];
    certifications?: any[];
    desired_position?: string;
    languages?: any[];
  };
  full_data?: any;
}

// Bio 生成响应接口
export interface BioResponse {
  success: boolean;
  message: string;
  filename: string;
  style: string;
  bio: {
    en?: string;
    fr?: string;
    es?: string;
    zh?: string;
  };
}

class CVApiService {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private getHeaders(includeAuth: boolean = true): HeadersInit {
    const headers: HeadersInit = {};
    if (includeAuth && BEARER_TOKEN) {
      headers['Authorization'] = `Bearer ${BEARER_TOKEN}`;
    }
    return headers;
  }

  /**
   * 上传文件
   * POST /api/upload
   *
   * 返回 batch_id 和每个文件的 filename（用于后续 API 调用）
   */
  /**
   * 上传文件（支持多种格式）
   *
   * React Native 中 FormData 需要特殊处理：
   * - 使用 { uri, type, name } 格式而不是 Blob
   */
  async uploadPDF(file: File | Blob, originalFilename: string): Promise<UploadResponse> {
    const formData = new FormData();

    console.log('[CV-API] Uploading file:', originalFilename);
    console.log('[CV-API] File type:', file instanceof Blob ? 'Blob' : 'File');

    // 确定 MIME 类型
    let mimeType = 'application/octet-stream';
    const lowerName = originalFilename.toLowerCase();
    if (lowerName.endsWith('.pdf')) {
      mimeType = 'application/pdf';
    } else if (lowerName.endsWith('.docx')) {
      mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    } else if (lowerName.endsWith('.doc')) {
      mimeType = 'application/msword';
    } else if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) {
      mimeType = 'image/jpeg';
    } else if (lowerName.endsWith('.png')) {
      mimeType = 'image/png';
    } else if (lowerName.endsWith('.webp')) {
      mimeType = 'image/webp';
    }

    // API 期望字段名为 'file'（单数）
    // 在 React Native 中，需要正确设置 type
    if (file instanceof Blob) {
      // 创建一个带有正确 MIME 类型的新 Blob
      const typedBlob = new Blob([file], { type: mimeType });
      formData.append('file', typedBlob, originalFilename);
    } else {
      formData.append('file', file, originalFilename);
    }

    console.log('[CV-API] MIME type:', mimeType);

    // Use unified API endpoint
    const uploadUrl = buildApiUrl(API_ENDPOINTS.cv.upload);
    console.log('[CV-API] Upload URL:', uploadUrl);

    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[CV-API] Upload failed:', errorText);
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[CV-API] Upload response:', JSON.stringify(data, null, 2));
    return data;
  }

  /**
   * 上传文件（使用 URI - React Native 专用）
   *
   * 在 React Native 中，使用文件 URI 直接上传更可靠
   */
  async uploadFromUri(fileUri: string, originalFilename: string, mimeType?: string): Promise<UploadResponse> {
    const formData = new FormData();

    console.log('[CV-API] Uploading from URI:', fileUri);
    console.log('[CV-API] Original filename:', originalFilename);

    // 确定 MIME 类型
    let detectedMimeType = mimeType || 'application/octet-stream';
    const lowerName = originalFilename.toLowerCase();
    if (!mimeType) {
      if (lowerName.endsWith('.pdf')) {
        detectedMimeType = 'application/pdf';
      } else if (lowerName.endsWith('.docx')) {
        detectedMimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      } else if (lowerName.endsWith('.doc')) {
        detectedMimeType = 'application/msword';
      } else if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) {
        detectedMimeType = 'image/jpeg';
      } else if (lowerName.endsWith('.png')) {
        detectedMimeType = 'image/png';
      } else if (lowerName.endsWith('.webp')) {
        detectedMimeType = 'image/webp';
      }
    }

    console.log('[CV-API] MIME type:', detectedMimeType);

    // React Native FormData 格式
    // API 期望字段名为 'file'（单数）
    // @ts-ignore - React Native 特殊格式
    formData.append('file', {
      uri: fileUri,
      type: detectedMimeType,
      name: originalFilename,
    });

    // Use unified API endpoint
    const uploadUrl = buildApiUrl(API_ENDPOINTS.cv.upload);
    console.log('[CV-API] Upload URL:', uploadUrl);

    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[CV-API] Upload failed:', errorText);
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[CV-API] Upload response:', JSON.stringify(data, null, 2));
    return data;
  }

  /**
   * 获取提取的原文本
   * GET /api/v1/cv/{docId}/text
   */
  async getText(resumeId: string): Promise<TextResponse> {
    console.log('[CV-API] Getting text for:', resumeId);
    const url = buildApiUrl(API_ENDPOINTS.cv.text(resumeId));
    console.log('[CV-API] Full URL:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    console.log('[CV-API] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[CV-API] Get text failed:', errorText);
      throw new Error(`Get text failed: ${response.statusText}`);
    }

    const responseText = await response.text();
    console.log('[CV-API] Raw response (first 500 chars):', responseText.substring(0, 500));

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('[CV-API] Failed to parse JSON:', e);
      throw new Error('Invalid JSON response from text API');
    }

    console.log('[CV-API] Text response success:', data.success);
    console.log('[CV-API] Text response filename:', data.filename);
    console.log('[CV-API] Text response text length:', data.text?.length || 0);
    console.log('[CV-API] Text response text preview:', data.text?.substring(0, 200) || 'EMPTY');

    return data;
  }

  /**
   * 获取结构化结果
   * GET /api/v1/cv/{docId}/results
   *
   * 可选参数:
   * - lang: en|fr|es|zh (默认 en)
   * - fields: 逗号分隔的字段列表
   */
  async getResults(resumeId: string, lang: string = 'en'): Promise<ResultsResponse> {
    console.log('[CV-API] Getting results for:', resumeId);

    const url = `${buildApiUrl(API_ENDPOINTS.cv.results(resumeId))}?lang=${lang}`;
    console.log('[CV-API] Results URL:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[CV-API] Get results failed:', errorText);
      throw new Error(`Get results failed: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[CV-API] Results response:', JSON.stringify(data, null, 2));
    return data;
  }

  /**
   * 生成多语言 Bio
   * POST /api/v1/cv/{docId}/bio
   *
   * 可选参数:
   * - style: short|professional|... (默认 professional)
   */
  async generateBio(resumeId: string, style: string = 'professional'): Promise<BioResponse> {
    console.log('[CV-API] Generating bio for:', resumeId, 'style:', style);

    const url = buildApiUrl(API_ENDPOINTS.cv.bio(resumeId));
    console.log('[CV-API] Bio URL:', url);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...this.getHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ style }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[CV-API] Generate bio failed:', errorText);
      throw new Error(`Generate bio failed: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[CV-API] Bio response:', JSON.stringify(data, null, 2));
    return data;
  }

  /**
   * 旧版兼容方法 - 保留用于兼容现有代码
   * 实际调用 getResults
   */
  async getResult(filename: string): Promise<CVResult> {
    try {
      const resultsResponse = await this.getResults(filename);

      // 转换为旧格式
      return {
        filename: resultsResponse.filename,
        status: resultsResponse.status === 'done' ? 'completed' : 'processing',
        personalInfo: {
          name: resultsResponse.result?.name,
          email: resultsResponse.result?.email,
          phone: resultsResponse.result?.phone,
          location: resultsResponse.result?.location,
        },
        summary: resultsResponse.result?.summary,
        experience: resultsResponse.result?.experience,
        education: resultsResponse.result?.education,
        skills: resultsResponse.result?.skills,
        languages: resultsResponse.result?.languages,
        certifications: resultsResponse.result?.certifications,
      };
    } catch (error) {
      console.error('[CV-API] getResult error:', error);
      throw error;
    }
  }

  /**
   * List all CV files
   * GET /api/v1/cv/list
   */
  async listFiles(): Promise<CVFile[]> {
    const url = buildApiUrl(API_ENDPOINTS.cv.list);
    console.log('[CV-API] List URL:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error(`List files failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data.files || [];
  }

  /**
   * Extract categorized tags from stored raw text
   * POST /api/v1/cv/{docId}/tags
   *
   * Returns tags in categories: education, majors, skills, positions, certifications, locations, languages
   */
  async extractTags(resumeId: string): Promise<TagsResponse> {
    console.log('[CV-API] Extracting tags for:', resumeId);

    const url = buildApiUrl(API_ENDPOINTS.cv.tags(resumeId));
    console.log('[CV-API] Tags URL:', url);

    const response = await fetch(url, {
      method: 'POST',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[CV-API] Extract tags failed:', errorText);
      throw new Error(`Extract tags failed: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[CV-API] Tags response:', JSON.stringify(data, null, 2));
    return data;
  }

  /**
   * Delete a file or batch from storage
   * POST /api/v1/cv/delete
   *
   * @param filename - Delete a single file by filename
   * @param batchId - Delete an entire batch by batch_id
   */
  async deleteFile(filename?: string, batchId?: string): Promise<DeleteResponse> {
    console.log('[CV-API] Deleting:', filename || batchId);

    const body: any = {};
    if (filename) {
      body.filename = filename;
    } else if (batchId) {
      body.batch_id = batchId;
    } else {
      throw new Error('Either filename or batchId must be provided');
    }

    const url = buildApiUrl(API_ENDPOINTS.cv.delete);
    console.log('[CV-API] Delete URL:', url);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...this.getHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[CV-API] Delete failed:', errorText);
      throw new Error(`Delete failed: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[CV-API] Delete response:', JSON.stringify(data, null, 2));
    return data;
  }

  /**
   * Reprocess a file from original upload (full pipeline)
   * POST /api/v1/cv/{docId}/reprocess
   *
   * Re-runs OCR/text extraction, field extraction, translations, bio, etc.
   */
  async reprocess(filename: string): Promise<ReprocessResponse> {
    console.log('[CV-API] Reprocessing:', filename);

    // Use unified API endpoint - reprocess is a POST to the CV endpoint
    const url = `${buildApiUrl(API_ENDPOINTS.cv.byId(filename))}/reprocess`;
    console.log('[CV-API] Reprocess URL:', url);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...this.getHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ filename }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[CV-API] Reprocess failed:', errorText);
      throw new Error(`Reprocess failed: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[CV-API] Reprocess response:', JSON.stringify(data, null, 2));
    return data;
  }
}

// Tags response interface
export interface TagsResponse {
  success: boolean;
  filename: string;
  tags: {
    education?: string[];
    majors?: string[];
    skills?: string[];
    positions?: string[];
    certifications?: string[];
    locations?: string[];
    languages?: string[];
  };
}

// Delete response interface
export interface DeleteResponse {
  success: boolean;
  message: string;
}

// Reprocess response interface
export interface ReprocessResponse {
  success: boolean;
  queued: boolean;
}

export const cvApiService = new CVApiService();

