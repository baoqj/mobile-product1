import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Recruiter 创建 Job Offer 的表单数据
export interface RecruiterFormData {
  // Editing mode - if set, we're editing an existing offer
  editingOfferId?: string;

  // Video upload
  videoUri?: string; // Local video URI (for recording/uploading)
  videoUrl?: string; // R2 video URL (for playback from cloud)
  videoId?: string;
  batchFolder?: string;
  streamUid?: string;
  thumbnailUrl?: string;
  // Cover image selection (job offer video)
  coverImageUri?: string; // Local cover image URI (manual or auto)
  coverImageSource?: 'manual' | 'auto';
  coverTimeMs?: number; // Time (ms) used for auto frame capture
  coverImageId?: string; // Storage entity ID for cover upload
  coverVideoUri?: string; // Video URI used to generate cover
  // Video metadata - detected from video file
  aspectRatio?: string; // e.g., "1.77778" (16:9) or "0.5625" (9:16)
  videoDuration?: number; // Video duration in seconds

  // AI-generated data
  transcript?: string;
  extractedTags?: Record<string, string[]>;
  generatedJD?: {
    title: string;
    company?: string;
    location?: string;
    type?: string;
    contractType?: string;
    workLocationType?: string;
    description: string;
    responsibilities: string[];
    requirements: string[];
    benefits: string[];
    skills: string[];
    salaryRange?: string;
  };

  // User-edited data (overrides AI-generated)
  jobTitle?: string;
  companyName?: string;
  location?: string;
  jobType?: string; // remote, hybrid, onsite
  contractType?: string; // full-time, part-time, contract, internship, freelance
  workLocationType?: string;
  description?: string;
  responsibilities?: string[];
  requirements?: string[];
  skills?: string[];
  benefits?: string[];
  salaryMin?: string;
  salaryMax?: string;
  salaryCurrency?: string; // USD, EUR, etc.
  salaryPeriod?: string; // yearly, monthly, hourly
  questions?: string[];
}

// Job Offer 草稿
export interface JobOfferDraft {
  id: string;
  status: 'editing' | 'published';
  currentStep: number;
  formData: RecruiterFormData;
  createdAt: string;
  updatedAt: string;
}

// Video Content 表单数据 (用于发布视频内容)
export interface VideoContentFormData {
  videoUri?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  aspectRatio?: number | null;
  duration?: number | null;
  ownerRole?: 'recruiter' | 'candidate';
  videoType?: 'my_company' | 'my_skill' | 'course';
  title?: string;
  description?: string;
  tags?: string[];
  category?: string;
  // My Skill 专用字段
  skillCategory?: string;
  skillLevel?: string;
  yearsOfExperience?: number;
  workPreference?: 'remote' | 'hybrid' | 'onsite';
  preferredJobTypes?: string[];
  expectedSalaryMin?: number;
  expectedSalaryMax?: number;
  salaryCurrency?: string;
  availableFrom?: string;
  workExperience?: Array<{
    company: string;
    position: string;
    startDate: string;
    endDate?: string;
    description?: string;
  }>;
  education?: Array<{
    institution: string;
    degree: string;
    field: string;
    graduationYear: number;
  }>;
  location?: string;
  // My Company 专用字段
  companyName?: string;
  companyLogo?: string;
  industry?: string;
  companySize?: string;
  companyWebsite?: string;
}

// Candidate 创建 Profile 的表单数据
interface CandidateFormData {
  cvUri?: string;
  cvFileName?: string;
  positions?: Array<{
    title: string;
    company: string;
    startDate: string;
    endDate?: string;
    description: string;
  }>;
  education?: Array<{
    school: string;
    degree: string;
    field: string;
    startDate: string;
    endDate?: string;
  }>;
  languages?: Array<{
    language: string;
    proficiency: string;
  }>;
  bio?: string;
  videoUri?: string;
}

interface PostState {
  // 当前步骤（Recruiter: 1-7, Candidate: 1-7）
  currentStep: number;

  // 表单数据
  recruiterFormData: RecruiterFormData;
  candidateFormData: CandidateFormData;
  videoContentFormData: VideoContentFormData;

  // 是否有未保存的更改
  hasUnsavedChanges: boolean;

  // 草稿列表
  drafts: JobOfferDraft[];

  // 当前正在编辑的草稿 ID
  currentDraftId: string | null;

  // Actions
  setCurrentStep: (step: number) => void;
  resetSteps: () => void;

  // Recruiter actions
  updateRecruiterFormData: (data: Partial<RecruiterFormData>) => void;
  clearRecruiterFormData: () => void;

  // Candidate actions
  updateCandidateFormData: (data: Partial<CandidateFormData>) => void;
  clearCandidateFormData: () => void;

  // Video Content actions
  updateVideoContentFormData: (data: Partial<VideoContentFormData>) => void;
  resetVideoContentFormData: () => void;

  // Unsaved changes
  setHasUnsavedChanges: (hasChanges: boolean) => void;

  // Draft actions
  saveDraft: () => Promise<string>; // 返回草稿 ID
  loadDraft: (draftId: string) => Promise<void>;
  deleteDraft: (draftId: string) => Promise<void>;
  getDrafts: () => JobOfferDraft[];

  // Persistence
  saveToStorage: () => Promise<void>;
  loadFromStorage: () => Promise<void>;
  reset: () => Promise<void>;
}

const STORAGE_KEYS = {
  CURRENT_STEP: '@post_current_step',
  RECRUITER_FORM: '@post_recruiter_form',
  CANDIDATE_FORM: '@post_candidate_form',
  HAS_UNSAVED: '@post_has_unsaved',
  DRAFTS: '@post_drafts',
  CURRENT_DRAFT_ID: '@post_current_draft_id',
};

export const usePostStore = create<PostState>((set, get) => ({
  currentStep: 1,
  recruiterFormData: {},
  candidateFormData: {},
  videoContentFormData: {},
  hasUnsavedChanges: false,
  drafts: [],
  currentDraftId: null,

  setCurrentStep: (step: number) => {
    set({ currentStep: step });
    get().saveToStorage();
  },

  resetSteps: () => {
    set({ 
      currentStep: 1,
      hasUnsavedChanges: false,
    });
    get().saveToStorage();
  },

  updateRecruiterFormData: (data: Partial<RecruiterFormData>) => {
    set((state) => ({
      recruiterFormData: { ...state.recruiterFormData, ...data },
      hasUnsavedChanges: true,
    }));
    get().saveToStorage();
  },

  clearRecruiterFormData: () => {
    set({ 
      recruiterFormData: {},
      hasUnsavedChanges: false,
    });
    get().saveToStorage();
  },

  updateCandidateFormData: (data: Partial<CandidateFormData>) => {
    set((state) => ({
      candidateFormData: { ...state.candidateFormData, ...data },
      hasUnsavedChanges: true,
    }));
    get().saveToStorage();
  },

  clearCandidateFormData: () => {
    set({
      candidateFormData: {},
      hasUnsavedChanges: false,
    });
    get().saveToStorage();
  },

  updateVideoContentFormData: (data: Partial<VideoContentFormData>) => {
    set((state) => ({
      videoContentFormData: { ...state.videoContentFormData, ...data },
    }));
  },

  resetVideoContentFormData: () => {
    set({ videoContentFormData: {} });
  },

  setHasUnsavedChanges: (hasChanges: boolean) => {
    set({ hasUnsavedChanges: hasChanges });
  },

  // 保存草稿
  saveDraft: async () => {
    const state = get();
    const now = new Date().toISOString();

    let draftId = state.currentDraftId;
    let drafts = [...state.drafts];

    if (draftId) {
      // 更新现有草稿
      const index = drafts.findIndex(d => d.id === draftId);
      if (index !== -1) {
        drafts[index] = {
          ...drafts[index],
          currentStep: state.currentStep,
          formData: state.recruiterFormData,
          updatedAt: now,
        };
      }
    } else {
      // 创建新草稿
      draftId = `draft_${Date.now()}`;
      drafts.push({
        id: draftId,
        status: 'editing',
        currentStep: state.currentStep,
        formData: state.recruiterFormData,
        createdAt: now,
        updatedAt: now,
      });
    }

    set({
      drafts,
      currentDraftId: draftId,
      hasUnsavedChanges: false,
    });

    // 保存到 AsyncStorage
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(drafts));
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_DRAFT_ID, draftId);
    } catch (error) {
      console.error('Error saving draft:', error);
    }

    return draftId;
  },

  // 加载草稿
  loadDraft: async (draftId: string) => {
    const state = get();
    const draft = state.drafts.find(d => d.id === draftId);

    if (draft) {
      set({
        currentStep: draft.currentStep,
        recruiterFormData: draft.formData,
        currentDraftId: draftId,
        hasUnsavedChanges: false,
      });

      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_DRAFT_ID, draftId);
    }
  },

  // 删除草稿
  deleteDraft: async (draftId: string) => {
    const state = get();
    const drafts = state.drafts.filter(d => d.id !== draftId);

    set({ drafts });

    try {
      await AsyncStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(drafts));

      if (state.currentDraftId === draftId) {
        await AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_DRAFT_ID);
        set({ currentDraftId: null });
      }
    } catch (error) {
      console.error('Error deleting draft:', error);
    }
  },

  // 获取所有草稿
  getDrafts: () => {
    return get().drafts;
  },

  saveToStorage: async () => {
    try {
      const state = get();
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.CURRENT_STEP, state.currentStep.toString()),
        AsyncStorage.setItem(STORAGE_KEYS.RECRUITER_FORM, JSON.stringify(state.recruiterFormData)),
        AsyncStorage.setItem(STORAGE_KEYS.CANDIDATE_FORM, JSON.stringify(state.candidateFormData)),
        AsyncStorage.setItem(STORAGE_KEYS.HAS_UNSAVED, state.hasUnsavedChanges.toString()),
        AsyncStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(state.drafts)),
        state.currentDraftId
          ? AsyncStorage.setItem(STORAGE_KEYS.CURRENT_DRAFT_ID, state.currentDraftId)
          : AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_DRAFT_ID),
      ]);
    } catch (error) {
      console.error('Error saving post state to storage:', error);
    }
  },

  loadFromStorage: async () => {
    try {
      const [currentStep, recruiterForm, candidateForm, hasUnsaved, drafts, currentDraftId] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.CURRENT_STEP),
        AsyncStorage.getItem(STORAGE_KEYS.RECRUITER_FORM),
        AsyncStorage.getItem(STORAGE_KEYS.CANDIDATE_FORM),
        AsyncStorage.getItem(STORAGE_KEYS.HAS_UNSAVED),
        AsyncStorage.getItem(STORAGE_KEYS.DRAFTS),
        AsyncStorage.getItem(STORAGE_KEYS.CURRENT_DRAFT_ID),
      ]);

      set({
        currentStep: currentStep ? parseInt(currentStep) : 1,
        recruiterFormData: recruiterForm ? JSON.parse(recruiterForm) : {},
        candidateFormData: candidateForm ? JSON.parse(candidateForm) : {},
        hasUnsavedChanges: hasUnsaved === 'true',
        drafts: drafts ? JSON.parse(drafts) : [],
        currentDraftId: currentDraftId || null,
      });
    } catch (error) {
      console.error('Error loading post state from storage:', error);
    }
  },

  reset: async () => {
    set({
      currentStep: 1,
      recruiterFormData: {},
      candidateFormData: {},
      hasUnsavedChanges: false,
      drafts: [],
      currentDraftId: null,
    });
    try {
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_STEP),
        AsyncStorage.removeItem(STORAGE_KEYS.RECRUITER_FORM),
        AsyncStorage.removeItem(STORAGE_KEYS.CANDIDATE_FORM),
        AsyncStorage.removeItem(STORAGE_KEYS.HAS_UNSAVED),
        AsyncStorage.removeItem(STORAGE_KEYS.DRAFTS),
        AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_DRAFT_ID),
      ]);
    } catch (error) {
      console.error('Error clearing post state from storage:', error);
    }
  },
}));
