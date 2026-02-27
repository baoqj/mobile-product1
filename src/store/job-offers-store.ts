import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getJobsByCompany, deleteJob, updateJob } from '@/src/services/api';
import { useCompanyProfileStore } from './company-profile-store';
import { useAuthStore } from './auth-store';

export interface JobOffer {
  id: string;
  title: string;
  companyName: string;
  location: string;
  jobType: string; // remote, hybrid, onsite
  contractType: string; // full-time, part-time, contract, internship, freelance
  workLocationType: string;
  description?: string;
  requirements?: string[] | Array<{ skill: string; level: string }>;
  skills?: string[]; // Technical skills
  personalSkills?: string[]; // Soft skills
  benefits?: string[];
  responsibilities?: string[];

  // Salary fields
  salary?: string; // Display salary string
  salaryMin?: string | number;
  salaryMax?: string | number;
  salaryCurrency?: string; // USD, EUR, etc.
  salaryPeriod?: string; // yearly, monthly, hourly

  questions?: string[];

  // Video fields
  videoUri?: string;
  videoId?: string;
  streamUid?: string;
  videoUrl?: string; // R2 video URL
  thumbnailUrl?: string; // R2 thumbnail URL
  aspectRatio?: string; // e.g., "16:9", "9:16"
  videoDuration?: number; // Duration in seconds

  status: 'draft' | 'published' | 'closed' | 'expired';
  applicants: number;
  videoViews: number; // 视频播放次数
  postedDate: string;
  updatedDate: string;
  expiresAt?: string;

  // 添加用户 ID 以便区分不同用户的 offers
  userId?: string;
}

interface JobOffersState {
  offers: JobOffer[];
  isLoading: boolean;
  error: string | null;
  currentUserId: string | null;

  // Actions
  addOffer: (offer: JobOffer) => Promise<void>;
  updateOffer: (id: string, updates: Partial<JobOffer>) => Promise<void>;
  deleteOffer: (id: string) => Promise<void>;
  getOfferById: (id: string) => JobOffer | undefined;
  loadOffers: (userId?: string) => Promise<void>;
  clearOffers: () => void;
  setCurrentUserId: (userId: string | null) => void;
}

// 使用用户 ID 作为存储键的前缀，确保每个用户的数据独立
const getStorageKey = (userId: string | null) => {
  return userId ? `jobOffers_${userId}` : 'jobOffers';
};

export const useJobOffersStore = create<JobOffersState>((set, get) => ({
  offers: [],
  isLoading: false,
  error: null,
  currentUserId: null,

  setCurrentUserId: (userId: string | null) => {
    set({ currentUserId: userId });
  },

  addOffer: async (offer: JobOffer) => {
    set({ isLoading: true, error: null });
    try {
      const { currentUserId } = get();
      const currentOffers = get().offers;
      // 添加用户 ID 到 offer
      const offerWithUserId = { ...offer, userId: currentUserId || undefined };
      const newOffers = [offerWithUserId, ...currentOffers]; // Add to beginning (newest first)

      // TODO: Call backend API to create offer
      // await createJobOfferAPI(offer);

      set({ offers: newOffers, isLoading: false });
      await AsyncStorage.setItem(getStorageKey(currentUserId), JSON.stringify(newOffers));
      console.log(`✅ [JOB-OFFERS] Saved ${newOffers.length} offers for user ${currentUserId}`);
    } catch (error: any) {
      set({
        error: error.message || 'Failed to add job offer',
        isLoading: false,
      });
      throw error;
    }
  },

  updateOffer: async (id: string, updates: Partial<JobOffer>) => {
    set({ isLoading: true, error: null });
    try {
      const { currentUserId } = get();
      const currentOffers = get().offers;
      const updatedOffers = currentOffers.map(offer =>
        offer.id === id
          ? { ...offer, ...updates, updatedDate: new Date().toISOString() }
          : offer
      );

      // Call backend API to update offer
      const companyProfile = useCompanyProfileStore.getState().profile;
      const companyId = companyProfile?.id;
      const token = useAuthStore.getState().sessionToken;

      if (companyId && token) {
        try {
          await updateJob(companyId, id, {
            status: updates.status,
          }, token);
          console.log('✅ [JOB-OFFERS] Job updated on backend:', id);
        } catch (apiError) {
          console.warn('⚠️ [JOB-OFFERS] Failed to update on backend:', apiError);
          // Continue with local update even if backend fails
        }
      }

      set({ offers: updatedOffers, isLoading: false });
      await AsyncStorage.setItem(getStorageKey(currentUserId), JSON.stringify(updatedOffers));
    } catch (error: any) {
      set({
        error: error.message || 'Failed to update job offer',
        isLoading: false,
      });
      throw error;
    }
  },

  deleteOffer: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const { currentUserId } = get();
      const currentOffers = get().offers;
      const filteredOffers = currentOffers.filter(offer => offer.id !== id);

      // Call backend API to delete offer
      const companyProfile = useCompanyProfileStore.getState().profile;
      const companyId = companyProfile?.id;
      const token = useAuthStore.getState().sessionToken;

      if (companyId && token) {
        try {
          await deleteJob(companyId, id, token);
          console.log('✅ [JOB-OFFERS] Job deleted on backend:', id);
        } catch (apiError) {
          console.warn('⚠️ [JOB-OFFERS] Failed to delete on backend (may already be deleted):', apiError);
          // Continue with local delete even if backend fails
        }
      }

      set({ offers: filteredOffers, isLoading: false });
      await AsyncStorage.setItem(getStorageKey(currentUserId), JSON.stringify(filteredOffers));
    } catch (error: any) {
      set({
        error: error.message || 'Failed to delete job offer',
        isLoading: false,
      });
      throw error;
    }
  },

  getOfferById: (id: string) => {
    return get().offers.find(offer => offer.id === id);
  },

  loadOffers: async (userId?: string) => {
    set({ isLoading: true, error: null });
    try {
      // 如果传入了 userId，更新 currentUserId
      if (userId) {
        set({ currentUserId: userId });
      }
      const effectiveUserId = userId || get().currentUserId;
      const storageKey = getStorageKey(effectiveUserId);

      console.log(`📥 [JOB-OFFERS] Loading offers for user ${effectiveUserId} from key: ${storageKey}`);

      // Try to load from backend first
      let companyProfile = useCompanyProfileStore.getState().profile;
      const token = useAuthStore.getState().sessionToken;

      // 🔥 If companyProfile is null, try to load it first
      if (!companyProfile && token) {
        console.log(`🔄 [JOB-OFFERS] companyProfile is null, loading it first...`);
        await useCompanyProfileStore.getState().loadProfile(token);
        companyProfile = useCompanyProfileStore.getState().profile;
        console.log(`🔄 [JOB-OFFERS] After loading companyProfile:`, companyProfile ? { id: companyProfile.id, name: companyProfile.companyName } : 'still null');
      }

      const companyId = companyProfile?.id;

      console.log(`🔍 [JOB-OFFERS] companyProfile:`, companyProfile ? { id: companyProfile.id, name: companyProfile.companyName } : 'null');
      console.log(`🔍 [JOB-OFFERS] companyId: ${companyId}, token present: ${!!token}`);

      let backendOffers: JobOffer[] = [];
      let apiCallSucceeded = false;
      if (companyId) {
        if (!token) {
          console.warn(`⚠️ [JOB-OFFERS] No session token available! API call will likely fail.`);
        }
        try {
          console.log(`📥 [JOB-OFFERS] Fetching from backend for company: ${companyId}, token: ${token ? token.substring(0, 20) + '...' : 'null'}`);
          const jobs = await getJobsByCompany(companyId, token || undefined);
          apiCallSucceeded = true;

          // 🔥 Debug: Log raw API response
          console.log(`📊 [JOB-OFFERS] Raw API response:`, jobs.map((j: any) => ({
            id: j.id,
            title: j.title,
            applicationsCount: j.applicationsCount,
            videoViews: j.videoViews,
          })));

          backendOffers = jobs.map((job: any) => ({
            id: job.id,
            title: job.title,
            companyName: companyProfile?.companyName || '',
            location: job.location || '',
            jobType: job.jobType || 'Full-time',
            contractType: job.type || 'Permanent',
            workLocationType: 'On-site',
            description: job.description,
            status: job.status === 'published' ? 'published' : job.status === 'closed' ? 'closed' : 'draft',
            applicants: job.applicationsCount || 0,
            videoViews: job.videoViews || 0,
            postedDate: job.createdAt,
            updatedDate: job.updatedAt,
            userId: effectiveUserId || undefined,
            videoId: job.videoId,
            streamUid: job.streamUid,
          }));
          console.log(`✅ [JOB-OFFERS] Loaded ${backendOffers.length} offers from backend, applicants:`,
            backendOffers.map(o => ({ id: o.id, title: o.title, applicants: o.applicants })));
        } catch (apiError) {
          console.warn('⚠️ [JOB-OFFERS] Failed to load from backend:', apiError);
        }
      }

      // Load from local storage as fallback/merge
      const stored = await AsyncStorage.getItem(storageKey);
      let localOffers: JobOffer[] = [];
      if (stored) {
        localOffers = JSON.parse(stored) as JobOffer[];
      }

      // 🔥 Debug: Log local storage data
      console.log(`📦 [JOB-OFFERS] Local storage offers:`, localOffers.map(o => ({ id: o.id, title: o.title, applicants: o.applicants, videoViews: o.videoViews })));
      console.log(`📊 [JOB-OFFERS] API call succeeded: ${apiCallSucceeded}, backendOffers count: ${backendOffers.length}`);

      // Determine final offers list based on API result
      let mergedOffers: JobOffer[];
      if (!companyId) {
        // 🔥 No company exists for this user - return empty list, clear stale data
        mergedOffers = [];
        console.log(`ℹ️ [JOB-OFFERS] No company for this user, returning empty offers list`);
        // Clear stale local storage
        if (localOffers.length > 0) {
          console.log(`🧹 [JOB-OFFERS] Clearing ${localOffers.length} stale local offers`);
          await AsyncStorage.removeItem(storageKey);
        }
      } else if (apiCallSucceeded) {
        // API succeeded (even with 0 results) - use ONLY backend data as source of truth
        // Don't merge stale local offers - drafts are managed separately by post-store
        mergedOffers = [...backendOffers];
        console.log(`✅ [JOB-OFFERS] Using backend data as source of truth (${backendOffers.length} from API)`);
      } else {
        // API failed but company exists - use local data as temporary fallback
        mergedOffers = [...localOffers];
        console.warn(`⚠️ [JOB-OFFERS] API failed, using local storage data as temporary fallback. Data may be stale!`);
      }

      console.log(`🔀 [JOB-OFFERS] Merged offers:`, mergedOffers.map(o => ({ id: o.id, title: o.title, applicants: o.applicants, videoViews: o.videoViews })));

      // Sort by posted date (newest first)
      mergedOffers.sort((a, b) =>
        new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime()
      );

      set({ offers: mergedOffers, isLoading: false });
      console.log(`✅ [JOB-OFFERS] Total ${mergedOffers.length} offers loaded and set to store`);

      // Update local storage with merged data
      await AsyncStorage.setItem(storageKey, JSON.stringify(mergedOffers));
      console.log(`💾 [JOB-OFFERS] Saved to AsyncStorage`);
    } catch (error: any) {
      set({
        error: error.message || 'Failed to load job offers',
        isLoading: false,
      });
    }
  },

  clearOffers: () => {
    // 只清除内存中的状态，不删除 AsyncStorage 中的数据
    // 这样用户重新登录时可以恢复数据
    set({ offers: [], error: null, currentUserId: null });
    console.log('🧹 [JOB-OFFERS] Cleared offers from memory (AsyncStorage preserved)');
  },
}));

