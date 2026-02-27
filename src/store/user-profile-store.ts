import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateUserProfile, uploadUserAvatar } from '@/src/services/api';
import { updateStreamUserInfo } from '@/src/services/stream-chat';
import { useAuthStore } from './auth-store';

export interface UserProfile {
  profilePhoto?: string;
  fullName: string;
  accountType: 'Candidate' | 'Recruiter';
  email: string;
  phone: string;
  address: string;
}

export interface NotificationSettings {
  allowEmail: boolean;
  notifyProfileViews: boolean;
  notifyNewJobs: boolean;
  notifySavedApplied: boolean;
  videoAutoPlay: 'never' | 'wifi' | 'always';
}

interface UserProfileState {
  profile: UserProfile | null;
  notifications: NotificationSettings;
  isLoading: boolean;
  error: string | null;

  // Profile Actions
  setProfile: (profile: UserProfile) => void;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  updateProfilePhoto: (photoUrl: string) => Promise<void>;
  
  // Notification Actions
  updateNotificationSettings: (settings: Partial<NotificationSettings>) => Promise<void>;
  
  // Utility
  loadFromStorage: () => Promise<void>;
  clearError: () => void;
  reset: () => Promise<void>;
}

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  allowEmail: true,
  notifyProfileViews: true,
  notifyNewJobs: true,
  notifySavedApplied: true,
  videoAutoPlay: 'wifi',
};

export const useUserProfileStore = create<UserProfileState>((set, get) => ({
  profile: null,
  notifications: DEFAULT_NOTIFICATIONS,
  isLoading: false,
  error: null,

  setProfile: (profile: UserProfile) => {
    set({ profile });
    AsyncStorage.setItem('userProfile', JSON.stringify(profile));
  },

  updateProfile: async (updates: Partial<UserProfile>) => {
    set({ isLoading: true, error: null });
    try {
      const currentProfile = get().profile;
      if (!currentProfile) {
        throw new Error('No profile to update');
      }

      const updatedProfile = { ...currentProfile, ...updates };

      // 🔥 Call backend API to update profile
      const { sessionToken } = useAuthStore.getState();
      if (sessionToken) {
        // Map local profile fields to backend API fields
        const apiData: { name?: string; image?: string } = {};
        if (updates.fullName) {
          apiData.name = updates.fullName;
        }
        if (updates.profilePhoto) {
          apiData.image = updates.profilePhoto;
        }

        // Only call API if there are fields to update
        if (Object.keys(apiData).length > 0) {
          await updateUserProfile(apiData, sessionToken);
          console.log('✅ [USER-PROFILE] Profile saved to database');
        }
      }

      set({ profile: updatedProfile, isLoading: false });
      await AsyncStorage.setItem('userProfile', JSON.stringify(updatedProfile));
    } catch (error: any) {
      console.error('❌ [USER-PROFILE] Failed to update profile:', error);
      set({
        error: error.message || 'Failed to update profile',
        isLoading: false,
      });
      throw error;
    }
  },

  updateProfilePhoto: async (localPhotoUri: string) => {
    set({ isLoading: true, error: null });
    try {
      const currentProfile = get().profile;
      if (!currentProfile) {
        throw new Error('No profile to update');
      }

      const { sessionToken, user } = useAuthStore.getState();
      let finalPhotoUrl = localPhotoUri;

      // 🔥 Upload to R2 and save URL to database
      if (sessionToken && user?.id) {
        console.log('📤 [USER-PROFILE] Uploading avatar to R2...');
        // Determine user role for storage path (candidate/pics or company/pics)
        const userRole = user.role === 'recruiter' ? 'recruiter' : 'candidate';
        const { url } = await uploadUserAvatar(localPhotoUri, user.id, sessionToken, userRole);
        finalPhotoUrl = url;
        console.log('✅ [USER-PROFILE] Avatar uploaded to R2:', url);

        // Save the R2 URL to database
        await updateUserProfile({ image: url }, sessionToken);
        console.log('✅ [USER-PROFILE] Avatar URL saved to database');

        // Update auth store user.image so Stream Chat can use the new avatar
        const authState = useAuthStore.getState();
        if (authState.user) {
          useAuthStore.setState({
            user: { ...authState.user, image: url },
          });
          console.log('✅ [USER-PROFILE] Auth store user.image updated');
        }

        // Update Stream Chat user info with new avatar
        try {
          await updateStreamUserInfo({ image: url });
          console.log('✅ [USER-PROFILE] Stream Chat user avatar updated');
        } catch (streamError) {
          // Don't fail the whole operation if Stream update fails
          console.warn('⚠️ [USER-PROFILE] Failed to update Stream Chat avatar:', streamError);
        }
      }

      const updatedProfile = { ...currentProfile, profilePhoto: finalPhotoUrl };
      set({ profile: updatedProfile, isLoading: false });
      await AsyncStorage.setItem('userProfile', JSON.stringify(updatedProfile));
    } catch (error: any) {
      console.error('❌ [USER-PROFILE] Failed to update profile photo:', error);
      set({
        error: error.message || 'Failed to update profile photo',
        isLoading: false,
      });
      throw error;
    }
  },

  updateNotificationSettings: async (settings: Partial<NotificationSettings>) => {
    set({ isLoading: true, error: null });
    try {
      const currentSettings = get().notifications;
      const updatedSettings = { ...currentSettings, ...settings };
      
      // TODO: Call backend API to update notification settings
      // await updateNotificationSettingsAPI(updatedSettings);
      
      set({ notifications: updatedSettings, isLoading: false });
      await AsyncStorage.setItem('notificationSettings', JSON.stringify(updatedSettings));
    } catch (error: any) {
      set({
        error: error.message || 'Failed to update notification settings',
        isLoading: false,
      });
      throw error;
    }
  },

  loadFromStorage: async () => {
    try {
      const [profileData, notificationData] = await Promise.all([
        AsyncStorage.getItem('userProfile'),
        AsyncStorage.getItem('notificationSettings'),
      ]);

      if (profileData) {
        set({ profile: JSON.parse(profileData) });
      }
      
      if (notificationData) {
        set({ notifications: JSON.parse(notificationData) });
      }
    } catch (error) {
      console.error('Failed to load user data from storage:', error);
    }
  },

  clearError: () => {
    set({ error: null });
  },

  reset: async () => {
    set({
      profile: null,
      notifications: DEFAULT_NOTIFICATIONS,
      isLoading: false,
      error: null,
    });
    try {
      await Promise.all([
        AsyncStorage.removeItem('userProfile'),
        AsyncStorage.removeItem('notificationSettings'),
      ]);
    } catch (error) {
      console.error('Failed to clear user profile from storage:', error);
    }
  },
}));

