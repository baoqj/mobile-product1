import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerUser, loginUser, logoutUser, getCurrentUser } from '@/src/services/api';
import { fetchGoogleUserInfo, authenticateWithGoogle, GoogleAuthResult } from '@/src/services/google-auth';
import { useResumeStore } from './resume-store';
import { usePostStore } from './post-store';
import { useJobOffersStore } from './job-offers-store';
import { useCompanyProfileStore } from './company-profile-store';
import { useCandidateProfileStore } from './candidate-profile-store';
import { useUserProfileStore } from './user-profile-store';
import { useVideoStore } from './video-store';
import { usePlansStore } from './plans-store';
import { useJobStore } from './job-store';
import { useJobFilterStore } from './job-filter-store';
import { useChatStore } from './chat-store';
import { useSubscriptionStore } from './subscription-store';
import { useCreditsStore } from './credits-store';

// TEMPORARY: Use dev mode until backend CORS/access control is fixed
// Backend has been fixed and redeployed, so we can now use the real API
const USE_DEV_MODE = false;

// Storage key for session token
const AUTH_TOKEN_KEY = 'jobumi_session_token';

export type UserRole = 'recruiter' | 'candidate' | 'admin' | 'editor';

export interface User {
  id: string;
  email: string;
  name?: string; // User's display name
  image?: string; // User's avatar URL
  role: UserRole; // Primary role (first role in the roles array)
  roles: string[]; // All roles from backend
}

// Pending action type for redirect after login
export type PendingActionType = 'apply' | 'like' | 'bookmark' | 'share' | 'comment' | 'chat_skill';

// Pending job action info for redirect after login
export interface PendingJobApply {
  jobId: string;
  jobTitle: string;
  company: string;
  action?: PendingActionType; // Optional action type, defaults to 'apply' for backward compatibility
  // For chat_skill action
  skillId?: string;
  ownerId?: string;
  ownerName?: string;
}

interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  sessionToken: string | null; // Session token for API authentication
  isLoading: boolean;
  error: string | null;
  pendingJobApply: PendingJobApply | null; // Pending job application for redirect after login
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (accessToken: string, role?: UserRole) => Promise<GoogleAuthResult>;
  register: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  setUserRole: (role: UserRole) => void;
  getSessionToken: () => string | null; // Helper to get current token
  setPendingJobApply: (job: PendingJobApply | null) => void; // Set pending job application
  clearPendingJobApply: () => void; // Clear pending job application
}

/**
 * Auth store that connects to the Cloudflare Workers backend (Payload CMS)
 */
export const useAuthStore = create<AuthState>((set, get) => ({
  isAuthenticated: false,
  user: null,
  sessionToken: null,
  isLoading: false,
  error: null,
  pendingJobApply: null,

  // Helper to get current session token
  getSessionToken: () => get().sessionToken,

  // Set pending job application for redirect after login
  setPendingJobApply: (job: PendingJobApply | null) => set({ pendingJobApply: job }),

  // Clear pending job application
  clearPendingJobApply: () => set({ pendingJobApply: null }),

  loginWithEmail: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      if (USE_DEV_MODE) {
        // DEV MODE: Use in-memory storage
        console.log('[DEV MODE] Logging in user:', email);
        await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay

        // Check if user exists in current state
        const currentUser = get().user;
        if (currentUser && currentUser.email === email) {
          set({
            isAuthenticated: true,
            isLoading: false,
          });
        } else {
          // Create a default candidate user for demo
          set({
            isAuthenticated: true,
            user: {
              id: `dev-${Date.now()}`,
              email,
              role: 'candidate',
              roles: ['candidate'],
            },
            isLoading: false,
          });
        }
      } else {
        // PRODUCTION: Use real API
        const response = await loginUser({ email, password });
        console.log('[Auth] Login response:', {
          hasUser: !!response.user,
          hasToken: !!response.token,
          tokenLength: response.token?.length,
          tokenPreview: response.token ? `${response.token.substring(0, 30)}...` : 'null'
        });

        // Extract primary role from roles array
        const primaryRole = (response.user.roles[0] || 'candidate') as UserRole;

        // Store session token if returned
        const token = response.token;
        if (token) {
          await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
          console.log('[Auth] Session token saved to AsyncStorage, length:', token.length);

          // Verify it was saved correctly
          const savedToken = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
          console.log('[Auth] Verified saved token:', savedToken ? `${savedToken.substring(0, 30)}...` : 'null');
        } else {
          console.warn('[Auth] WARNING: No token received from login response!');
        }

        set({
          isAuthenticated: true,
          user: {
            id: response.user.id,
            email: response.user.email,
            name: response.user.name,
            image: response.user.image,
            role: primaryRole,
            roles: response.user.roles,
          },
          sessionToken: token || null,
          isLoading: false,
        });

        // 🔥 CRITICAL: Sync user profile store with server data to prevent data mixing between users
        // This ensures the local profile cache is updated with the current user's data
        console.log('[Auth] Syncing user profile store with server data...');
        console.log('[Auth] Server user data:', { name: response.user.name, image: response.user.image });

        // Get current local profile to preserve phone/address if they exist
        const currentLocalProfile = useUserProfileStore.getState().profile;

        useUserProfileStore.getState().setProfile({
          fullName: response.user.name || '',
          email: response.user.email,
          profilePhoto: response.user.image || undefined,
          accountType: primaryRole === 'recruiter' ? 'Recruiter' : 'Candidate',
          // 🔥 Preserve local phone/address if server doesn't have them
          phone: currentLocalProfile?.phone || '',
          address: currentLocalProfile?.address || '',
        });
        console.log('[Auth] User profile store synced successfully');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },

  loginWithGoogle: async (accessToken: string, role?: UserRole): Promise<GoogleAuthResult> => {
    set({ isLoading: true, error: null });
    try {
      console.log('[Auth] Starting Google login...');

      // 1. Fetch user info from Google
      const googleUser = await fetchGoogleUserInfo(accessToken);
      console.log('[Auth] Google user info:', { email: googleUser.email, name: googleUser.name });

      // 2. Authenticate with backend
      const result = await authenticateWithGoogle(googleUser, accessToken, role);

      if (!result.success || !result.user || !result.token) {
        throw new Error(result.error || 'Google authentication failed');
      }

      // 3. Store session token
      await AsyncStorage.setItem(AUTH_TOKEN_KEY, result.token);
      console.log('[Auth] Google session token saved');

      // 4. Update auth state
      const primaryRole = (result.user.role || role || 'candidate') as UserRole;
      set({
        isAuthenticated: true,
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name || googleUser.name,
          image: result.user.image || googleUser.picture,
          role: primaryRole,
          roles: result.user.roles || [primaryRole],
        },
        sessionToken: result.token,
        isLoading: false,
      });

      // 🔥 CRITICAL: Sync user profile store with server data to prevent data mixing between users
      console.log('[Auth] Syncing user profile store with Google user data...');
      console.log('[Auth] Server user data:', { name: result.user.name, image: result.user.image });

      // Get current local profile to preserve phone/address if they exist
      const currentLocalProfile = useUserProfileStore.getState().profile;

      useUserProfileStore.getState().setProfile({
        fullName: result.user.name || googleUser.name || '',
        email: result.user.email,
        profilePhoto: result.user.image || googleUser.picture || undefined,
        accountType: primaryRole === 'recruiter' ? 'Recruiter' : 'Candidate',
        // 🔥 Preserve local phone/address if server doesn't have them
        phone: currentLocalProfile?.phone || '',
        address: currentLocalProfile?.address || '',
      });
      console.log('[Auth] User profile store synced successfully');

      console.log('[Auth] Google login successful:', {
        userId: result.user.id,
        isNewUser: result.isNewUser
      });

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Google login failed';
      console.error('[Auth] Google login error:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      return { success: false, error: errorMessage };
    }
  },

  register: async (email, password, role) => {
    set({ isLoading: true, error: null });
    try {
      if (USE_DEV_MODE) {
        // DEV MODE: Use in-memory storage
        console.log('[DEV MODE] Registering user:', { email, role });
        await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay

        set({
          isAuthenticated: true,
          user: {
            id: `dev-${Date.now()}`,
            email,
            role,
            roles: [role],
          },
          isLoading: false,
        });
      } else {
        // PRODUCTION: Use real API
        const response = await registerUser({
          email,
          password,
          roles: [role], // Send role as array
        });

        // Extract primary role from roles array
        const primaryRole = (response.user.roles[0] || role) as UserRole;

        // Store session token if returned
        const token = response.token;
        if (token) {
          await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
          console.log('[Auth] Session token saved after registration');
        }

        set({
          isAuthenticated: true,
          user: {
            id: response.user.id,
            email: response.user.email,
            role: primaryRole,
            roles: response.user.roles,
          },
          sessionToken: token || null,
          isLoading: false,
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      // 🔥 IMPORTANT: Disconnect Stream Chat FIRST before resetting auth state
      // This prevents "You can't use a channel after client.disconnect()" error
      console.log('🔌 [AUTH] Disconnecting Stream Chat before logout...');
      try {
        await useChatStore.getState().disconnect();
        console.log('✅ [AUTH] Stream Chat disconnected');
      } catch (chatError) {
        console.error('[AUTH] Error disconnecting Stream Chat:', chatError);
        // Continue with logout even if chat disconnect fails
      }

      await logoutUser();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear stored session token
      await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
      console.log('[Auth] Session token cleared');

      // Reset auth state
      set({ isAuthenticated: false, user: null, sessionToken: null });

      // Reset all other stores to clear user data
      console.log('🔄 [AUTH] Resetting all stores on logout...');

      // Reset stores with async reset methods (these delete data from AsyncStorage)
      await Promise.all([
        usePostStore.getState().reset(),
        useUserProfileStore.getState().reset(),
        useVideoStore.getState().reset(),
        useCandidateProfileStore.getState().reset(),
      ]);

      // Clear state only (preserve data in AsyncStorage for user-specific stores)
      // These stores use user ID as storage key prefix, so data is isolated per user
      useResumeStore.getState().clearState();  // Preserve resumes/applications in AsyncStorage
      useJobOffersStore.getState().clearOffers();  // Preserve job offers in AsyncStorage
      useCompanyProfileStore.getState().clearProfile();
      usePlansStore.getState().reset();
      useJobStore.getState().reset();
      useJobFilterStore.getState().resetFilters();

      // Reset subscription and credits stores
      useSubscriptionStore.getState().reset();
      useCreditsStore.getState().reset();

      console.log('✅ [AUTH] All stores reset successfully');
    }
  },

  checkAuth: async () => {
    set({ isLoading: true });
    try {
      // Try to restore session token from storage
      const storedToken = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
      console.log('[Auth] checkAuth: Stored token exists:', !!storedToken);

      const user = await getCurrentUser(storedToken || undefined);
      console.log('[Auth] checkAuth: getCurrentUser result:', user ? {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image ? user.image.substring(0, 50) + '...' : null
      } : null);

      if (user) {
        const primaryRole = (user.roles[0] || 'candidate') as UserRole;
        set({
          isAuthenticated: true,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            role: primaryRole,
            roles: user.roles,
          },
          sessionToken: storedToken,
        });

        // 🔥 CRITICAL: Sync user profile store with server data to prevent data mixing between users
        // This is especially important when restoring session - the cached profile might be from a different user
        console.log('[Auth] checkAuth: Syncing user profile store with server data...');
        console.log('[Auth] checkAuth: Server user data:', { name: user.name, image: user.image ? 'exists' : 'null' });

        // Get current local profile to preserve phone/address if they exist
        const currentLocalProfile = useUserProfileStore.getState().profile;

        useUserProfileStore.getState().setProfile({
          fullName: user.name || '',
          email: user.email,
          profilePhoto: user.image || undefined,
          accountType: primaryRole === 'recruiter' ? 'Recruiter' : 'Candidate',
          // 🔥 Preserve local phone/address if server doesn't have them
          phone: currentLocalProfile?.phone || '',
          address: currentLocalProfile?.address || '',
        });
        console.log('[Auth] checkAuth: User profile store synced successfully');

        // Reconcile subscription status (check expiry/renewal)
        useSubscriptionStore.getState().reconcile();
      } else {
        // Clear invalid token
        if (storedToken) {
          await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
        }
      }
    } catch (error) {
      console.error('Check auth error:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  setUserRole: (role: UserRole) => {
    const currentUser = get().user;
    if (currentUser) {
      set({
        user: {
          ...currentUser,
          role,
          roles: [role],
        },
      });
    }
    // DO NOT create a temporary user if not authenticated
    // User must login/register first
  },
}));

