import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCandidateProfiles, getApplicationsByUser, deleteCandidateProfile } from '@/src/services/api';
import { useAuthStore } from './auth-store';

export type ResumeStatus = 'draft' | 'saved' | 'published';

export interface Resume {
  id: string;
  title: string;
  fileName: string;
  fileUri?: string;
  videoUri?: string;
  status: ResumeStatus;
  createdAt: string;
  updatedAt: string;
  currentStep?: number; // Track which step the user is on (for draft resumes)
  isDeleted?: boolean; // Soft delete flag - hidden from My Resumes but kept for linked applications

  // Parsed CV data
  personalInfo?: {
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
    endDate?: string;
    current?: boolean;
    description: string;
    responsibilities?: string[];
  }>;
  education?: Array<{
    school: string;
    degree: string;
    field: string;
    location?: string;
    startDate: string;
    endDate?: string;
    current?: boolean;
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
  bio?: string; // AI-generated bio
  positionApplied?: string; // 应聘职位名称
  questions?: Array<{
    question: string;
    answer: string;
  }>;

  // CV 提取的原文文本
  extractedText?: string;

  // CV API 的 resume_id（用于后续调用 API）
  cvApiResumeId?: string;

  // 后端 candidateProfile 的 ID（用于申请职位时传递给 API）
  backendProfileId?: string;

  // 所有从 CV 抽取的原始数据（用于 JSON 存储到后端，包含非标准字段）
  extractedData?: Record<string, any>;
}

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  resumeId: string;
  resumeTitle: string;
  status: 'pending' | 'viewed' | 'interview' | 'rejected' | 'accepted';
  appliedAt: string;
  updatedAt: string;
}

interface ResumeState {
  // Resumes list
  resumes: Resume[];

  // Applications list
  applications: Application[];

  // Current resume being edited
  currentResume: Resume | null;

  // Upload status
  isUploading: boolean;
  uploadProgress: number;

  // Current user ID for storage isolation
  currentUserId: string | null;

  // Pending tab for My Jobs page navigation
  pendingMyJobsTab: 'applications' | 'resumes' | null;

  // Actions
  setResumes: (resumes: Resume[]) => void;
  addResume: (resume: Resume) => void;
  updateResume: (id: string, data: Partial<Resume>) => void;
  deleteResume: (id: string) => Promise<void>;
  setCurrentResume: (resume: Resume | null) => void;

  setApplications: (applications: Application[]) => void;
  addApplication: (application: Application) => void;
  updateApplication: (id: string, data: Partial<Application>) => void;
  deleteApplication: (id: string) => void;

  setIsUploading: (isUploading: boolean) => void;
  setUploadProgress: (progress: number) => void;

  // Set pending tab for My Jobs page
  setPendingMyJobsTab: (tab: 'applications' | 'resumes' | null) => void;

  // Storage
  saveToStorage: () => Promise<void>;
  loadFromStorage: (userId?: string) => Promise<void>;
  reset: () => Promise<void>;
  clearState: () => void;
}

const STORAGE_KEY_PREFIX = '@jobumi_resume_store_';

// Helper function to get storage key for a user
const getStorageKey = (userId: string | null): string => {
  return userId ? `${STORAGE_KEY_PREFIX}${userId}` : `${STORAGE_KEY_PREFIX}anonymous`;
};

export const useResumeStore = create<ResumeState>((set, get) => ({
  resumes: [],
  applications: [],
  currentResume: null,
  isUploading: false,
  uploadProgress: 0,
  currentUserId: null,
  pendingMyJobsTab: null,

  setResumes: (resumes: Resume[]) => {
    set({ resumes });
    get().saveToStorage();
  },

  addResume: (resume: Resume) => {
    set((state) => ({ resumes: [...state.resumes, resume] }));
    get().saveToStorage();
  },

  updateResume: (id: string, data: Partial<Resume>) => {
    const updatedAt = new Date().toISOString();
    set((state) => {
      // Update resumes array
      const updatedResumes = state.resumes.map((r) =>
        r.id === id ? { ...r, ...data, updatedAt } : r
      );

      // Also update currentResume if it matches the updated resume
      let updatedCurrentResume = state.currentResume;
      if (state.currentResume && state.currentResume.id === id) {
        updatedCurrentResume = { ...state.currentResume, ...data, updatedAt };
      }

      return {
        resumes: updatedResumes,
        currentResume: updatedCurrentResume,
      };
    });
    get().saveToStorage();
  },

  deleteResume: async (id: string) => {
    const state = get();
    const userId = state.currentUserId;
    const token = useAuthStore.getState().sessionToken;

    // 获取要删除的 resume，以获取 backendProfileId
    const resumeToDelete = state.resumes.find(r => r.id === id);
    const backendProfileId = resumeToDelete?.backendProfileId;

    // Soft delete: mark as deleted instead of removing from array
    // This keeps the resume data available for linked applications
    set((state) => ({
      resumes: state.resumes.map((r) =>
        r.id === id ? { ...r, isDeleted: true, updatedAt: new Date().toISOString() } : r
      ),
    }));
    await get().saveToStorage();

    // Try to delete from backend (backend can also implement soft delete)
    // 使用 backendProfileId 而不是本地 id
    if (userId && token && backendProfileId) {
      try {
        console.log('[ResumeStore] Soft deleting profile from backend:', backendProfileId);
        await deleteCandidateProfile(userId, backendProfileId, token);
        console.log('[ResumeStore] Profile soft deleted from backend successfully');
      } catch (error) {
        console.warn('[ResumeStore] Failed to soft delete profile from backend:', error);
        // Local soft deletion already done, don't revert
      }
    } else if (!backendProfileId) {
      console.log('[ResumeStore] No backendProfileId, only deleting locally');
    }
  },

  setCurrentResume: (resume: Resume | null) => {
    set({ currentResume: resume });
  },

  setApplications: (applications: Application[]) => {
    set({ applications });
    get().saveToStorage();
  },

  addApplication: (application: Application) => {
    set((state) => ({ applications: [...state.applications, application] }));
    get().saveToStorage();
  },

  updateApplication: (id: string, data: Partial<Application>) => {
    set((state) => ({
      applications: state.applications.map((a) =>
        a.id === id ? { ...a, ...data, updatedAt: new Date().toISOString() } : a
      ),
    }));
    get().saveToStorage();
  },

  deleteApplication: (id: string) => {
    set((state) => ({
      applications: state.applications.filter((a) => a.id !== id),
    }));
    get().saveToStorage();
  },

  setIsUploading: (isUploading: boolean) => {
    set({ isUploading });
  },

  setUploadProgress: (progress: number) => {
    set({ uploadProgress: progress });
  },

  setPendingMyJobsTab: (tab: 'applications' | 'resumes' | null) => {
    set({ pendingMyJobsTab: tab });
  },

  saveToStorage: async () => {
    try {
      const state = get();
      if (!state.currentUserId) {
        console.log('[ResumeStore] No user ID, skipping save');
        return;
      }
      const storageKey = getStorageKey(state.currentUserId);
      const dataToSave = {
        resumes: state.resumes,
        applications: state.applications,
      };
      await AsyncStorage.setItem(storageKey, JSON.stringify(dataToSave));
      console.log(`[ResumeStore] Saved ${state.resumes.length} resumes and ${state.applications.length} applications for user ${state.currentUserId}`);
    } catch (error) {
      console.error('Failed to save resume store to storage:', error);
    }
  },

  loadFromStorage: async (userId?: string) => {
    try {
      // If userId is provided, set it as current user
      if (userId) {
        set({ currentUserId: userId });
      }

      const state = get();
      const effectiveUserId = userId || state.currentUserId;
      const storageKey = getStorageKey(effectiveUserId);
      console.log(`[ResumeStore] Loading data for user ${effectiveUserId} from ${storageKey}`);

      // Try to load from backend first
      const token = useAuthStore.getState().sessionToken;
      let backendResumes: Resume[] = [];
      let backendApplications: Application[] = [];

      if (effectiveUserId) {
        // Load profiles from backend
        try {
          console.log(`[ResumeStore] Fetching profiles from backend for user: ${effectiveUserId}`);
          const profiles = await getCandidateProfiles(effectiveUserId, token || undefined);
          backendResumes = profiles.map((profile: any) => ({
            id: profile.id,
            title: profile.title || 'My Resume',
            // Use fileName from backend, fallback to positionApplied or empty string
            fileName: profile.fileName || '',
            positionApplied: profile.positionApplied || profile.title || '',
            status: 'saved' as ResumeStatus,
            createdAt: profile.createdAt,
            updatedAt: profile.updatedAt,
            summary: profile.bio,
            bio: profile.bio,
            skills: profile.skills || [],
            education: profile.education?.map((edu: any) => ({
              school: edu.institution,
              degree: edu.degree,
              field: edu.field,
              startDate: edu.startDate,
              endDate: edu.endDate,
            })) || [],
            experience: profile.experience?.map((exp: any) => ({
              title: exp.position,
              company: exp.company,
              description: exp.description,
              startDate: exp.startDate,
              endDate: exp.endDate,
            })) || [],
            languages: profile.languages || [],
            backendProfileId: profile.id, // 保存后端 profile ID 用于申请职位
          }));
          console.log(`[ResumeStore] Loaded ${backendResumes.length} profiles from backend`);
        } catch (apiError) {
          console.warn('[ResumeStore] Failed to load profiles from backend:', apiError);
        }

        // Load applications from backend
        try {
          console.log(`[ResumeStore] Fetching applications from backend for user: ${effectiveUserId}`);
          const apps = await getApplicationsByUser(effectiveUserId, token || undefined);
          backendApplications = apps.map((app: any) => ({
            id: app.id,
            jobId: app.jobId,
            jobTitle: app.job?.title || 'Unknown Job',
            company: app.job?.company?.name || 'Unknown Company',
            resumeId: app.profileId,
            resumeTitle: 'Resume',
            status: app.status || 'pending',
            appliedAt: app.createdAt,
            updatedAt: app.updatedAt,
          }));
          console.log(`[ResumeStore] Loaded ${backendApplications.length} applications from backend`);
        } catch (apiError) {
          console.warn('[ResumeStore] Failed to load applications from backend:', apiError);
        }
      }

      // Load from local storage as fallback/merge
      const data = await AsyncStorage.getItem(storageKey);
      let localResumes: Resume[] = [];
      let localApplications: Application[] = [];
      if (data) {
        const parsed = JSON.parse(data);
        localResumes = parsed.resumes || [];
        localApplications = parsed.applications || [];
      }

      // Merge backend and local data
      // 1. For local resumes that have a matching backendProfileId in backend, update the local resume
      // 2. For local resumes without backendProfileId, try to match by title and update backendProfileId
      // 3. Backend resumes that don't match any local resume are added as new
      const backendResumeIds = new Set(backendResumes.map(r => r.id));
      const backendByTitle = new Map(backendResumes.map(r => [r.title?.toLowerCase(), r]));

      // Update local resumes with backendProfileId if they match a backend resume
      const updatedLocalResumes = localResumes.map(localResume => {
        // If already has backendProfileId and it exists in backend, keep as is
        if (localResume.backendProfileId && backendResumeIds.has(localResume.backendProfileId)) {
          const backendResume = backendResumes.find(br => br.id === localResume.backendProfileId);
          if (backendResume) {
            // Update local with latest backend data but keep local ID
            return {
              ...localResume,
              ...backendResume,
              id: localResume.id, // Keep local ID
              backendProfileId: backendResume.id,
            };
          }
        }

        // Try to match by title if no backendProfileId
        if (!localResume.backendProfileId && localResume.title) {
          const matchingBackend = backendByTitle.get(localResume.title?.toLowerCase());
          if (matchingBackend) {
            console.log(`[ResumeStore] Matched local resume "${localResume.title}" with backend profile ${matchingBackend.id}`);
            return {
              ...localResume,
              backendProfileId: matchingBackend.id,
            };
          }
        }

        return localResume;
      });

      // Find backend resumes that don't have a matching local resume
      const localBackendIds = new Set(updatedLocalResumes.filter(r => r.backendProfileId).map(r => r.backendProfileId));
      const localTitles = new Set(updatedLocalResumes.map(r => r.title?.toLowerCase()));
      const newBackendResumes = backendResumes.filter(br =>
        !localBackendIds.has(br.id) && !localTitles.has(br.title?.toLowerCase())
      );

      const mergedResumes = [
        ...updatedLocalResumes,
        ...newBackendResumes,
      ];

      const backendAppIds = new Set(backendApplications.map(a => a.id));
      const mergedApplications = [
        ...backendApplications,
        ...localApplications.filter(a => !backendAppIds.has(a.id)),
      ];

      set({
        resumes: mergedResumes,
        applications: mergedApplications,
      });
      console.log(`[ResumeStore] Total ${mergedResumes.length} resumes and ${mergedApplications.length} applications loaded`);

      // Update local storage with merged data
      await AsyncStorage.setItem(storageKey, JSON.stringify({
        resumes: mergedResumes,
        applications: mergedApplications,
      }));
    } catch (error) {
      console.error('Failed to load resume store from storage:', error);
    }
  },

  clearState: () => {
    // Only clear in-memory state, don't delete AsyncStorage data
    // This is called on logout to prevent data leakage between users
    set({
      resumes: [],
      applications: [],
      currentResume: null,
      isUploading: false,
      uploadProgress: 0,
      currentUserId: null,
    });
    console.log('[ResumeStore] State cleared (data preserved in storage)');
  },

  reset: async () => {
    const state = get();
    const storageKey = getStorageKey(state.currentUserId);

    set({
      resumes: [],
      applications: [],
      currentResume: null,
      isUploading: false,
      uploadProgress: 0,
    });
    try {
      await AsyncStorage.removeItem(storageKey);
      console.log(`[ResumeStore] Data deleted for user ${state.currentUserId}`);
    } catch (error) {
      console.error('Failed to clear resume store from storage:', error);
    }
  },
}));

