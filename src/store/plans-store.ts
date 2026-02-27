import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type PlanType = 'free' | 'plus' | 'premium';

export interface PlanFeature {
  text: string;
  included: boolean;
}

export interface Plan {
  id: PlanType;
  name: string;
  price: string;
  description: string;
  features: PlanFeature[];
}

export interface PlansState {
  currentPlan: PlanType;
  setCurrentPlan: (plan: PlanType) => void;
  canUseFeature: (feature: string) => boolean;
  reset: () => void;
}

export const usePlansStore = create<PlansState>()(
  persist(
    (set, get) => ({
      currentPlan: 'free',

      setCurrentPlan: (plan: PlanType) => {
        console.log('💳 [PLANS_STORE] Setting plan to:', plan);
        set({ currentPlan: plan });
        // TODO: Save to backend API
      },

      canUseFeature: (feature: string): boolean => {
        const { currentPlan } = get();

        // Define feature access by plan
        const featureAccess: Record<string, PlanType[]> = {
          'basic_video_upload': ['free', 'plus', 'premium'],
          'basic_job_browsing': ['free', 'plus', 'premium'],
          'basic_profile': ['free', 'plus', 'premium'],
          'unlimited_ai_script': ['plus', 'premium'],
          'job_search_report': ['plus', 'premium'],
          'exposure_boost': ['plus', 'premium'],
          'ai_video_analysis': ['premium'],
          'mock_interviews': ['premium'],
          'video_courses': ['premium'],
        };

        const allowedPlans = featureAccess[feature] || [];
        return allowedPlans.includes(currentPlan);
      },

      reset: () => {
        set({ currentPlan: 'free' });
      },
    }),
    {
      name: 'plans-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

