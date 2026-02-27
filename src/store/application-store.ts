/**
 * Application Store
 *
 * Manages job application state for both Candidates and Recruiters
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ApplicationStatus } from '@/src/types/application';
import {
  getUserApplications,
  getJobApplications,
  updateApplicationStatus as updateStatusApi,
  withdrawApplication as withdrawApi,
  type ApplicationData,
  type ApplicationWithDetails,
} from '@/src/services/application-api';
import { useAuthStore } from './auth-store';

const STORAGE_KEY_PREFIX = '@jobumi_applications_';

interface ApplicationState {
  // Candidate's applications
  myApplications: ApplicationWithDetails[];

  // Recruiter's received applications (grouped by job)
  receivedApplications: Record<string, ApplicationWithDetails[]>;

  // Loading states
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;

  // Current user ID for storage isolation
  currentUserId: string | null;

  // Actions for Candidate
  loadMyApplications: (userId: string) => Promise<void>;
  withdrawApplication: (applicationId: string) => Promise<void>;

  // Actions for Recruiter
  loadJobApplications: (jobId: string) => Promise<void>;
  updateApplicationStatus: (applicationId: string, status: ApplicationStatus) => Promise<void>;

  // Common actions
  getApplicationByJobId: (jobId: string) => ApplicationWithDetails | undefined;
  refreshApplications: () => Promise<void>;
  clearError: () => void;
  reset: () => void;

  // Storage
  saveToStorage: () => Promise<void>;
  loadFromStorage: (userId: string) => Promise<void>;
}

export const useApplicationStore = create<ApplicationState>((set, get) => ({
  myApplications: [],
  receivedApplications: {},
  isLoading: false,
  isUpdating: false,
  error: null,
  currentUserId: null,

  loadMyApplications: async (userId: string) => {
    set({ isLoading: true, error: null, currentUserId: userId });

    try {
      const token = useAuthStore.getState().sessionToken;
      const applications = await getUserApplications(userId, token || undefined);

      // Convert to ApplicationWithDetails (job details would be fetched separately if needed)
      const applicationsWithDetails: ApplicationWithDetails[] = applications.map(app => ({
        ...app,
        status: app.status as ApplicationStatus,
      }));

      set({ myApplications: applicationsWithDetails, isLoading: false });
      get().saveToStorage();
    } catch (error) {
      console.error('[ApplicationStore] Failed to load applications:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to load applications',
        isLoading: false,
      });

      // Try to load from local storage as fallback
      await get().loadFromStorage(userId);
    }
  },

  loadJobApplications: async (jobId: string) => {
    console.log('🔄 [ApplicationStore] loadJobApplications called for jobId:', jobId);
    set({ isLoading: true, error: null });

    try {
      const token = useAuthStore.getState().sessionToken;
      console.log('🔑 [ApplicationStore] Token present:', !!token);

      const applications = await getJobApplications(jobId, token || undefined);
      console.log('✅ [ApplicationStore] API returned applications:', applications.length, applications);

      const applicationsWithDetails: ApplicationWithDetails[] = applications.map(app => ({
        ...app,
        status: app.status as ApplicationStatus,
      }));

      set(state => ({
        receivedApplications: {
          ...state.receivedApplications,
          [jobId]: applicationsWithDetails,
        },
        isLoading: false,
      }));

      console.log('📦 [ApplicationStore] Store updated with applications for jobId:', jobId);
    } catch (error) {
      console.error('❌ [ApplicationStore] Failed to load job applications:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to load job applications',
        isLoading: false,
      });
    }
  },

  withdrawApplication: async (applicationId: string) => {
    set({ isUpdating: true, error: null });

    try {
      const token = useAuthStore.getState().sessionToken;
      const updated = await withdrawApi(applicationId, token || undefined);

      set(state => ({
        myApplications: state.myApplications.map(app =>
          app.id === applicationId
            ? { ...app, status: updated.status as ApplicationStatus, updatedAt: updated.updatedAt }
            : app
        ),
        isUpdating: false,
      }));

      get().saveToStorage();
    } catch (error) {
      console.error('[ApplicationStore] Failed to withdraw:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to withdraw application',
        isUpdating: false,
      });
      throw error;
    }
  },

  updateApplicationStatus: async (applicationId: string, status: ApplicationStatus) => {
    set({ isUpdating: true, error: null });

    try {
      const token = useAuthStore.getState().sessionToken;
      const updated = await updateStatusApi(applicationId, status, token || undefined);

      // Update in receivedApplications
      set(state => {
        const newReceived = { ...state.receivedApplications };
        for (const jobId of Object.keys(newReceived)) {
          newReceived[jobId] = newReceived[jobId].map(app =>
            app.id === applicationId
              ? { ...app, status: updated.status as ApplicationStatus, updatedAt: updated.updatedAt }
              : app
          );
        }
        return { receivedApplications: newReceived, isUpdating: false };
      });
    } catch (error) {
      console.error('[ApplicationStore] Failed to update status:', error);
      set({
        error: error instanceof Error ? error.message : 'Failed to update status',
        isUpdating: false,
      });
      throw error;
    }
  },

  getApplicationByJobId: (jobId: string) => {
    return get().myApplications.find(app => app.jobId === jobId);
  },

  refreshApplications: async () => {
    const userId = get().currentUserId;
    if (userId) {
      await get().loadMyApplications(userId);
    }
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set({
      myApplications: [],
      receivedApplications: {},
      isLoading: false,
      isUpdating: false,
      error: null,
      currentUserId: null,
    });
  },

  saveToStorage: async () => {
    try {
      const state = get();
      if (!state.currentUserId) return;

      const storageKey = `${STORAGE_KEY_PREFIX}${state.currentUserId}`;
      const dataToSave = {
        myApplications: state.myApplications,
        receivedApplications: state.receivedApplications,
      };

      await AsyncStorage.setItem(storageKey, JSON.stringify(dataToSave));
      console.log(`[ApplicationStore] Saved ${state.myApplications.length} applications`);
    } catch (error) {
      console.error('[ApplicationStore] Failed to save to storage:', error);
    }
  },

  loadFromStorage: async (userId: string) => {
    try {
      const storageKey = `${STORAGE_KEY_PREFIX}${userId}`;
      const stored = await AsyncStorage.getItem(storageKey);

      if (stored) {
        const data = JSON.parse(stored);
        set({
          myApplications: data.myApplications || [],
          receivedApplications: data.receivedApplications || {},
          currentUserId: userId,
        });
        console.log(`[ApplicationStore] Loaded ${data.myApplications?.length || 0} applications from storage`);
      }
    } catch (error) {
      console.error('[ApplicationStore] Failed to load from storage:', error);
    }
  },
}));

