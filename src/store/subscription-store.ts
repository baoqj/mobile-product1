/**
 * 订阅状态管理 Store
 * Subscription State Management Store
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SubscriptionTier,
  SubscriptionStatus,
  SubscriptionState,
  SubscriptionChangeReason,
  DEFAULT_SUBSCRIPTION_STATE,
  SUBSCRIPTION_SCHEMA_VERSION,
  PLAN_PRICING,
  PLAN_CREDITS,
} from '@/src/types/subscription';
import { useCreditsStore } from './credits-store';

interface SubscriptionStoreState {
  subscription: SubscriptionState;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  subscribe: (tier: SubscriptionTier) => Promise<{ success: boolean; error?: string }>;
  upgrade: (newTier: SubscriptionTier) => Promise<{ success: boolean; upgradeCost: number; error?: string }>;
  downgrade: (newTier: SubscriptionTier) => Promise<{ success: boolean; error?: string }>;
  cancel: () => Promise<{ success: boolean; error?: string }>;
  resume: () => Promise<{ success: boolean; error?: string }>;
  reconcile: () => void;
  reset: () => void;
  
  // Helpers
  getTierPrice: (tier: SubscriptionTier) => number;
  getUpgradeCost: (fromTier: SubscriptionTier, toTier: SubscriptionTier) => number;
  isSubscriptionActive: () => boolean;
}

// Helper function to add days to a date
function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// Tier hierarchy for comparison
const TIER_HIERARCHY: Record<SubscriptionTier, number> = {
  FREE: 0,
  PLUS: 1,
  PREMIUM: 2,
};

export const useSubscriptionStore = create<SubscriptionStoreState>()(
  persist(
    (set, get) => ({
      subscription: DEFAULT_SUBSCRIPTION_STATE,
      isLoading: false,
      error: null,

      // 订阅新计划
      subscribe: async (tier: SubscriptionTier) => {
        const { subscription } = get();
        
        // 检查是否已经是该计划
        if (subscription.tier === tier && subscription.status === 'ACTIVE') {
          return { success: false, error: 'ALREADY_SUBSCRIBED' };
        }

        set({ isLoading: true, error: null });

        try {
          // MVP: Mock payment success
          await new Promise(resolve => setTimeout(resolve, 500));

          const now = new Date();
          const expiresAt = addDays(now, 30);

          // 如果是升级，发放入门奖励积分
          if (tier !== 'FREE') {
            const creditsStore = useCreditsStore.getState();
            const bonus = PLAN_CREDITS[tier].entryBonus;
            creditsStore.grantCredits('SUBSCRIPTION_BONUS', bonus, `${tier}_subscription`);
          }

          const newSubscription: SubscriptionState = {
            tier,
            status: tier === 'FREE' ? 'NONE' : 'ACTIVE',
            startedAt: now.toISOString(),
            expiresAt: tier === 'FREE' ? '' : expiresAt.toISOString(),
            autoRenew: tier !== 'FREE',
            provider: 'MOCK',
            lastChangeReason: 'NEW',
            priceCents: PLAN_PRICING[tier],
            nextRenewalAt: tier === 'FREE' ? undefined : expiresAt.toISOString(),
          };

          set({ subscription: newSubscription, isLoading: false });
          console.log('💳 [SUBSCRIPTION] New subscription:', tier);
          return { success: true };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Subscription failed';
          set({ error: errorMessage, isLoading: false });
          return { success: false, error: errorMessage };
        }
      },

      // 升级计划
      upgrade: async (newTier: SubscriptionTier) => {
        const { subscription, getUpgradeCost } = get();
        const currentTier = subscription.tier;

        if (TIER_HIERARCHY[newTier] <= TIER_HIERARCHY[currentTier]) {
          return { success: false, upgradeCost: 0, error: 'NOT_AN_UPGRADE' };
        }

        const upgradeCost = getUpgradeCost(currentTier, newTier);
        set({ isLoading: true, error: null });

        try {
          // MVP: Mock payment
          await new Promise(resolve => setTimeout(resolve, 500));

          // 发放升级奖励积分差额
          const creditsStore = useCreditsStore.getState();
          const currentBonus = PLAN_CREDITS[currentTier].entryBonus;
          const newBonus = PLAN_CREDITS[newTier].entryBonus;
          const bonusDiff = newBonus - currentBonus;
          if (bonusDiff > 0) {
            creditsStore.grantCredits('UPGRADE_BONUS', bonusDiff, `upgrade_to_${newTier}`);
          }

          const now = new Date();
          const expiresAt = addDays(now, 30);

          set({
            subscription: {
              ...subscription,
              tier: newTier,
              status: 'ACTIVE',
              startedAt: now.toISOString(),
              expiresAt: expiresAt.toISOString(),
              autoRenew: true,
              lastChangeReason: 'UPGRADE',
              priceCents: PLAN_PRICING[newTier],
              nextRenewalAt: expiresAt.toISOString(),
            },
            isLoading: false,
          });

          console.log('💳 [SUBSCRIPTION] Upgraded to:', newTier, 'Cost:', upgradeCost);
          return { success: true, upgradeCost };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Upgrade failed';
          set({ error: errorMessage, isLoading: false });
          return { success: false, upgradeCost: 0, error: errorMessage };
        }
      },

      // 降级计划 (MVP: 立即生效)
      downgrade: async (newTier: SubscriptionTier) => {
        const { subscription } = get();

        if (TIER_HIERARCHY[newTier] >= TIER_HIERARCHY[subscription.tier]) {
          return { success: false, error: 'NOT_A_DOWNGRADE' };
        }

        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 300));

          const now = new Date();
          const expiresAt = newTier === 'FREE' ? '' : addDays(now, 30).toISOString();

          set({
            subscription: {
              ...subscription,
              tier: newTier,
              status: newTier === 'FREE' ? 'NONE' : 'ACTIVE',
              startedAt: now.toISOString(),
              expiresAt,
              autoRenew: newTier !== 'FREE',
              lastChangeReason: 'DOWNGRADE',
              priceCents: PLAN_PRICING[newTier],
              nextRenewalAt: newTier === 'FREE' ? undefined : expiresAt,
            },
            isLoading: false,
          });

          console.log('💳 [SUBSCRIPTION] Downgraded to:', newTier);
          return { success: true };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Downgrade failed';
          set({ error: errorMessage, isLoading: false });
          return { success: false, error: errorMessage };
        }
      },

      // 取消订阅
      cancel: async () => {
        const { subscription } = get();

        if (subscription.status !== 'ACTIVE') {
          return { success: false, error: 'NO_ACTIVE_SUBSCRIPTION' };
        }

        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 300));

          set({
            subscription: {
              ...subscription,
              status: 'CANCELED',
              autoRenew: false,
              lastChangeReason: 'CANCEL',
            },
            isLoading: false,
          });

          console.log('💳 [SUBSCRIPTION] Canceled, expires:', subscription.expiresAt);
          return { success: true };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Cancel failed';
          set({ error: errorMessage, isLoading: false });
          return { success: false, error: errorMessage };
        }
      },

      // 恢复订阅 (重新启用自动续订)
      resume: async () => {
        const { subscription } = get();

        if (subscription.status !== 'CANCELED') {
          return { success: false, error: 'NOT_CANCELED' };
        }

        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 300));

          set({
            subscription: {
              ...subscription,
              status: 'ACTIVE',
              autoRenew: true,
              lastChangeReason: 'RESUME',
              nextRenewalAt: subscription.expiresAt,
            },
            isLoading: false,
          });

          console.log('💳 [SUBSCRIPTION] Resumed, renews:', subscription.expiresAt);
          return { success: true };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Resume failed';
          set({ error: errorMessage, isLoading: false });
          return { success: false, error: errorMessage };
        }
      },

      // Reconcile 订阅状态 (处理过期/续费)
      reconcile: () => {
        const { subscription } = get();

        if (!subscription.expiresAt) return;

        const now = new Date();
        const expiresAt = new Date(subscription.expiresAt);

        // 检查是否已过期
        if (now >= expiresAt) {
          if (subscription.autoRenew && subscription.status === 'ACTIVE') {
            // 自动续费
            const newExpiresAt = addDays(expiresAt, 30);
            set({
              subscription: {
                ...subscription,
                expiresAt: newExpiresAt.toISOString(),
                nextRenewalAt: newExpiresAt.toISOString(),
                lastChangeReason: 'RENEW',
              },
            });
            console.log('💳 [SUBSCRIPTION] Auto-renewed until:', newExpiresAt.toISOString());
          } else {
            // 过期降级到 FREE
            set({
              subscription: {
                tier: 'FREE',
                status: 'EXPIRED',
                startedAt: subscription.startedAt,
                expiresAt: '',
                autoRenew: false,
                provider: 'MOCK',
                lastChangeReason: 'EXPIRE',
              },
            });
            console.log('💳 [SUBSCRIPTION] Expired, downgraded to FREE');
          }
        }
      },

      // 重置订阅状态
      reset: () => {
        set({
          subscription: DEFAULT_SUBSCRIPTION_STATE,
          isLoading: false,
          error: null,
        });
      },

      // 获取计划价格
      getTierPrice: (tier: SubscriptionTier) => PLAN_PRICING[tier],

      // 计算升级费用差价
      getUpgradeCost: (fromTier: SubscriptionTier, toTier: SubscriptionTier) => {
        const fromPrice = PLAN_PRICING[fromTier];
        const toPrice = PLAN_PRICING[toTier];
        return Math.max(0, toPrice - fromPrice);
      },

      // 检查订阅是否有效
      isSubscriptionActive: () => {
        const { subscription } = get();
        return subscription.status === 'ACTIVE' || subscription.status === 'CANCELED';
      },
    }),
    {
      name: 'subscription-storage',
      version: SUBSCRIPTION_SCHEMA_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ subscription: state.subscription }),
    }
  )
);

