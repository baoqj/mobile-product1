import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '@/src/config/api';

export interface CompanyProfile {
  id?: string;
  companyLogo?: string | null;
  companyName: string;
  companyWebsite?: string;
  companyDescription?: string;
  companyVision?: string;  // Company vision statement
  companyAddress?: string;  // Maps to 'location' in backend
  companyContact?: string;  // Not in current schema, store locally
  companyVideo?: string | null;  // Video URL from R2 bucket (company/video)
  companyVideoThumbnail?: string | null;  // Thumbnail URL from R2 bucket
  companyAudio?: string | null;  // Audio URL from R2 bucket
  streamUid?: string;  // Stream UID for temporary playback while R2 processing
  industry?: string;
  size?: string;
}

// Backend company schema mapping
interface BackendCompany {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  website?: string | null;
  description?: string | null;
  vision?: string | null;  // Company vision
  industry?: string | null;
  location?: string | null;
  size?: string | null;
  videoUrl?: string | null;  // R2 video URL
  thumbnailUrl?: string | null;  // R2 thumbnail URL
  audioUrl?: string | null;  // R2 audio URL
  verified?: boolean;
  ownerUserId: string;
  createdAt: string;
  updatedAt: string;
}

interface CompanyProfileState {
  profile: CompanyProfile | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;

  // Actions
  setProfile: (profile: CompanyProfile) => void;
  saveProfile: (profile: CompanyProfile, token?: string | null) => Promise<void>;
  loadProfile: (token?: string | null) => Promise<void>;
  clearProfile: () => void;

  // Helpers
  hasValidCompanyProfile: () => boolean;  // Check if company profile has required fields filled
}

const STORAGE_KEY = 'companyProfile';

// Convert backend company to frontend profile
const backendToFrontend = (company: BackendCompany): CompanyProfile => ({
  id: company.id,
  companyName: company.name,
  companyLogo: company.logoUrl,
  companyWebsite: company.website || undefined,
  companyDescription: company.description || undefined,
  companyVision: company.vision || undefined,
  companyAddress: company.location || undefined,
  companyVideo: company.videoUrl || undefined,
  companyVideoThumbnail: company.thumbnailUrl || undefined,
  companyAudio: company.audioUrl || undefined,
  industry: company.industry || undefined,
  size: company.size || undefined,
});

// Convert frontend profile to backend format
const frontendToBackend = (profile: CompanyProfile) => ({
  name: profile.companyName,
  logoUrl: profile.companyLogo,
  website: profile.companyWebsite,
  description: profile.companyDescription,
  vision: profile.companyVision,
  location: profile.companyAddress,
  videoUrl: profile.companyVideo,
  thumbnailUrl: profile.companyVideoThumbnail,
  audioUrl: profile.companyAudio,
  industry: profile.industry,
  size: profile.size,
});

export const useCompanyProfileStore = create<CompanyProfileState>((set, get) => ({
  profile: null,
  isLoading: false,
  isSaving: false,
  error: null,

  setProfile: (profile: CompanyProfile) => {
    set({ profile });
    // Also save to local storage as cache
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  },

  saveProfile: async (profile: CompanyProfile, token?: string | null) => {
    set({ isSaving: true, error: null });
    try {
      console.log('💾 [COMPANY_PROFILE] Saving to backend...');
      console.log('💾 [COMPANY_PROFILE] Token present:', !!token, token ? `(${token.substring(0, 20)}...)` : '(null)');

      // Build headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      } else {
        console.warn('⚠️ [COMPANY_PROFILE] No auth token provided - request may fail with 401');
      }

      const requestBody = frontendToBackend(profile);
      console.log('💾 [COMPANY_PROFILE] Profile companyLogo:', profile.companyLogo);
      console.log('💾 [COMPANY_PROFILE] Request body logoUrl:', requestBody.logoUrl);
      console.log('💾 [COMPANY_PROFILE] Request body:', JSON.stringify(requestBody, null, 2));

      // Call backend API
      const response = await fetch(`${API_BASE_URL}/api/v1/companies/me`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify(requestBody),
      });

      console.log('💾 [COMPANY_PROFILE] Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ [COMPANY_PROFILE] Error response:', errorText);
        let errorMessage = `Failed to save: ${response.status}`;
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      const savedCompany = await response.json() as BackendCompany;
      const savedProfile = backendToFrontend(savedCompany);

      // Preserve local-only fields (contact is not in backend schema)
      savedProfile.companyContact = profile.companyContact;

      set({ profile: savedProfile, isSaving: false });

      // Cache locally
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(savedProfile));

      console.log('✅ [COMPANY_PROFILE] Saved to backend successfully');
    } catch (error: any) {
      console.error('❌ [COMPANY_PROFILE] Save failed:', error);

      // Fallback: save to local storage only
      set({ profile, isSaving: false });
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));

      set({
        error: error.message || 'Failed to save company profile',
        isSaving: false,
      });
      throw error;
    }
  },

  loadProfile: async (token?: string | null) => {
    set({ isLoading: true, error: null });
    try {
      console.log('📥 [COMPANY_PROFILE] Loading from backend...');

      // Build headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Origin': 'https://jobumi.com',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Try to load from backend first
      const response = await fetch(`${API_BASE_URL}/api/v1/companies/me`, {
        method: 'GET',
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        const company = await response.json() as BackendCompany;
        const profile = backendToFrontend(company);

        // Load local-only fields from cache (contact is not in backend schema)
        const cached = await AsyncStorage.getItem(STORAGE_KEY);
        if (cached) {
          const cachedProfile = JSON.parse(cached) as CompanyProfile;
          profile.companyContact = cachedProfile.companyContact;
        }

        set({ profile, isLoading: false });

        // Update cache
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));

        console.log('✅ [COMPANY_PROFILE] Loaded from backend');
        return;
      }

      // If 404, user has no company - clear any stale cache and return null
      if (response.status === 404) {
        console.log('ℹ️ [COMPANY_PROFILE] No company in backend, clearing stale cache...');
        await AsyncStorage.removeItem(STORAGE_KEY);
        set({ profile: null, isLoading: false });
        console.log('ℹ️ [COMPANY_PROFILE] No company found for this user');
        return;
      }

      // No profile found anywhere
      set({ profile: null, isLoading: false });
      console.log('ℹ️ [COMPANY_PROFILE] No profile found');
    } catch (error: any) {
      console.error('❌ [COMPANY_PROFILE] Load failed:', error);

      // Fallback: try local storage
      try {
        const cached = await AsyncStorage.getItem(STORAGE_KEY);
        if (cached) {
          const profile = JSON.parse(cached) as CompanyProfile;
          set({ profile, isLoading: false });
          console.log('✅ [COMPANY_PROFILE] Loaded from local cache (fallback)');
          return;
        }
      } catch (cacheError) {
        console.error('❌ [COMPANY_PROFILE] Local cache load failed:', cacheError);
      }

      set({
        error: error.message || 'Failed to load company profile',
        isLoading: false,
      });
    }
  },

  clearProfile: () => {
    set({ profile: null, error: null });
    AsyncStorage.removeItem(STORAGE_KEY);
  },

  // Check if company profile has minimum required fields filled
  // At minimum, we require company name (required field) and id (means it's saved to backend)
  hasValidCompanyProfile: () => {
    const profile = get().profile;
    if (!profile) return false;

    // Company must have an ID (saved to backend) and a company name (required field)
    const hasId = !!profile.id;
    const hasName = !!profile.companyName?.trim();

    console.log('🏢 [COMPANY_PROFILE] Checking validity:', { hasId, hasName, profile: profile?.companyName });

    return hasId && hasName;
  },
}));

