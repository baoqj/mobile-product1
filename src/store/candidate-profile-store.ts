import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '@/src/config/api';

// Frontend profile interface (simplified for UI)
export interface CandidateProfile {
  id?: string;
  candidatePhoto?: string | null;
  candidateName: string;
  candidateTitle?: string;
  candidateBio?: string;
  candidateSkills?: string;
  candidateEducation?: string;
  candidateExperience?: string;
  candidateLanguages?: string;
  candidateVideo?: string | null;
  candidateThumbnail?: string | null;
  /** Cloudflare Stream UID for video playback before R2 processing completes */
  streamUid?: string | null;
}

// Backend profile interface (matches API schema)
interface BackendCandidateProfile {
  id: string;
  userId: string;
  title: string;
  bio?: string | null;
  skills?: string[] | null;
  education?: Array<{
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate?: string;
  }> | null;
  experience?: Array<{
    company: string;
    position: string;
    description: string;
    startDate: string;
    endDate?: string;
  }> | null;
  languages?: Array<{
    language: string;
    proficiency: string;
  }> | null;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  imageUrl?: string | null;
  /** Cloudflare Stream UID for video playback before R2 processing completes */
  streamUid?: string | null;
  isPrimary?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Convert backend profile to frontend format
const backendToFrontend = (backend: BackendCandidateProfile): CandidateProfile => ({
  id: backend.id,
  candidateName: backend.title,
  candidateTitle: backend.title,
  candidateBio: backend.bio || undefined,
  candidateSkills: backend.skills?.join(', ') || undefined,
  candidateEducation: backend.education?.map(e => `${e.degree} in ${e.field} at ${e.institution}`).join('; ') || undefined,
  candidateExperience: backend.experience?.map(e => `${e.position} at ${e.company}`).join('; ') || undefined,
  candidateLanguages: backend.languages?.map(l => `${l.language} (${l.proficiency})`).join(', ') || undefined,
  candidateVideo: backend.videoUrl || undefined,
  candidateThumbnail: backend.thumbnailUrl || undefined,
  candidatePhoto: backend.imageUrl || undefined,
  streamUid: backend.streamUid || undefined,
});

// Convert frontend profile to backend format
const frontendToBackend = (frontend: CandidateProfile): Partial<BackendCandidateProfile> => {
  const result: Partial<BackendCandidateProfile> = {
    title: frontend.candidateName || frontend.candidateTitle || 'My Profile',
  };

  // Only include fields if they have values (avoid sending null which Zod rejects)
  if (frontend.candidateBio) {
    result.bio = frontend.candidateBio;
  }
  if (frontend.candidateSkills) {
    const skills = frontend.candidateSkills.split(',').map(s => s.trim()).filter(Boolean);
    if (skills.length > 0) {
      result.skills = skills;
    }
  }
  if (frontend.candidateVideo) {
    result.videoUrl = frontend.candidateVideo;
  }
  if (frontend.candidateThumbnail) {
    result.thumbnailUrl = frontend.candidateThumbnail;
  }
  if (frontend.candidatePhoto) {
    result.imageUrl = frontend.candidatePhoto;
  }
  if (frontend.streamUid) {
    result.streamUid = frontend.streamUid;
  }

  return result;
};

interface CandidateProfileState {
  profile: CandidateProfile | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;

  // Actions
  setProfile: (profile: CandidateProfile) => void;
  updateProfile: (updates: Partial<CandidateProfile>) => Promise<void>;
  loadProfile: (token?: string | null) => Promise<void>;
  saveProfile: (profile: CandidateProfile, token?: string | null) => Promise<void>;
  clearProfile: () => void;
  reset: () => Promise<void>;
}

const STORAGE_KEY = 'candidateProfile';

export const useCandidateProfileStore = create<CandidateProfileState>((set, get) => ({
  profile: null,
  isLoading: false,
  isSaving: false,
  error: null,

  setProfile: (profile: CandidateProfile) => {
    set({ profile });
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  },

  updateProfile: async (updates: Partial<CandidateProfile>) => {
    set({ isSaving: true, error: null });
    try {
      const currentProfile = get().profile;
      const updatedProfile = currentProfile 
        ? { ...currentProfile, ...updates }
        : { candidateName: '', ...updates } as CandidateProfile;
      
      set({ profile: updatedProfile, isSaving: false });
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedProfile));
    } catch (error: any) {
      set({
        error: error.message || 'Failed to update candidate profile',
        isSaving: false,
      });
      throw error;
    }
  },

  loadProfile: async (token?: string | null) => {
    set({ isLoading: true, error: null });
    try {
      // Build headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Try to load from backend first
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/candidate-profiles/me`, {
          method: 'GET',
          headers,
          credentials: 'include',
        });

        if (response.ok) {
          const backendProfile = await response.json() as BackendCandidateProfile;
          const profile = backendToFrontend(backendProfile);

          // Save to local storage for offline access
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
          set({ profile, isLoading: false });
          console.log('✅ [CANDIDATE_PROFILE_STORE] Profile loaded from backend:', profile);
          return;
        }
      } catch (fetchError) {
        console.log('⚠️ [CANDIDATE_PROFILE_STORE] Backend fetch failed, using local storage:', fetchError);
      }

      // Fallback to local storage
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const profile = JSON.parse(stored) as CandidateProfile;
        set({ profile, isLoading: false });
        console.log('📱 [CANDIDATE_PROFILE_STORE] Profile loaded from local storage');
      } else {
        set({ isLoading: false });
      }
    } catch (error: any) {
      set({
        error: error.message || 'Failed to load candidate profile',
        isLoading: false,
      });
    }
  },

  saveProfile: async (profile: CandidateProfile, token?: string | null) => {
    set({ isSaving: true, error: null });
    try {
      console.log('💾 [CANDIDATE_PROFILE_STORE] Saving to backend...');

      // Build headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Save to backend API
      const response = await fetch(`${API_BASE_URL}/api/v1/candidate-profiles/me`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify(frontendToBackend(profile)),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = typeof errorData === 'object'
          ? (errorData.error || errorData.message || JSON.stringify(errorData))
          : String(errorData);
        console.error('❌ [CANDIDATE_PROFILE_STORE] Backend error:', response.status, errorData);
        throw new Error(errorMessage || `Failed to save: ${response.status}`);
      }

      const savedBackend = await response.json() as BackendCandidateProfile;
      const savedProfile = backendToFrontend(savedBackend);

      // Preserve local-only fields
      savedProfile.candidateEducation = profile.candidateEducation;
      savedProfile.candidateExperience = profile.candidateExperience;
      savedProfile.candidateLanguages = profile.candidateLanguages;

      // Save to local storage
      set({ profile: savedProfile });
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(savedProfile));

      console.log('✅ [CANDIDATE_PROFILE_STORE] Profile saved to backend:', savedProfile);
      set({ isSaving: false });
    } catch (error: any) {
      console.error('❌ [CANDIDATE_PROFILE_STORE] Save failed:', error);

      // Fallback: save to local storage only
      set({ profile });
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      console.log('📱 [CANDIDATE_PROFILE_STORE] Profile saved to local storage (offline)');

      set({
        error: error.message || 'Failed to save candidate profile',
        isSaving: false,
      });
      throw error;
    }
  },

  clearProfile: () => {
    set({ profile: null, error: null });
    AsyncStorage.removeItem(STORAGE_KEY);
  },

  reset: async () => {
    set({
      profile: null,
      isLoading: false,
      isSaving: false,
      error: null,
    });
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear candidate profile from storage:', error);
    }
  },
}));

