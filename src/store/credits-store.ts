/**
 * 积分状态管理 Store
 * Credits State Management Store
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CreditsState,
  CreditTransaction,
  CreditTransactionType,
  FeatureKey,
  DEFAULT_CREDITS_STATE,
  CREDITS_SCHEMA_VERSION,
} from '@/src/types/subscription';

interface CreditsStoreState {
  credits: CreditsState;
  transactions: CreditTransaction[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  grantCredits: (reason: string, amount: number, referenceId?: string) => void;
  consumeCredits: (featureKey: FeatureKey, amount: number, referenceId?: string) => { success: boolean; error?: string };
  refundCredits: (amount: number, referenceId?: string) => void;
  getBalance: () => number;
  hasEnoughCredits: (amount: number) => boolean;
  reset: () => void;
  
  // Transaction helpers
  getRecentTransactions: (limit?: number) => CreditTransaction[];
}

// 生成唯一 ID
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export const useCreditsStore = create<CreditsStoreState>()(
  persist(
    (set, get) => ({
      credits: DEFAULT_CREDITS_STATE,
      transactions: [],
      isLoading: false,
      error: null,

      // 发放积分
      grantCredits: (reason: string, amount: number, referenceId?: string) => {
        if (amount <= 0) {
          console.warn('[CREDITS] Invalid grant amount:', amount);
          return;
        }

        const { credits, transactions } = get();
        const now = new Date().toISOString();

        const transaction: CreditTransaction = {
          id: generateId(),
          type: 'GRANT',
          amount,
          reason,
          referenceId,
          createdAt: now,
        };

        set({
          credits: {
            balance: credits.balance + amount,
            updatedAt: now,
          },
          transactions: [transaction, ...transactions].slice(0, 100), // 保留最近 100 条
        });

        console.log('💰 [CREDITS] Granted:', amount, 'Reason:', reason, 'New balance:', credits.balance + amount);
      },

      // 消耗积分
      consumeCredits: (featureKey: FeatureKey, amount: number, referenceId?: string) => {
        if (amount <= 0) {
          return { success: true }; // 无需消耗
        }

        const { credits, transactions } = get();

        if (credits.balance < amount) {
          console.warn('[CREDITS] Insufficient balance:', credits.balance, 'Required:', amount);
          return { success: false, error: 'INSUFFICIENT_CREDITS' };
        }

        const now = new Date().toISOString();

        const transaction: CreditTransaction = {
          id: generateId(),
          type: 'CONSUME',
          amount: -amount,
          reason: `Used for ${featureKey}`,
          referenceId,
          featureKey,
          createdAt: now,
        };

        set({
          credits: {
            balance: credits.balance - amount,
            updatedAt: now,
          },
          transactions: [transaction, ...transactions].slice(0, 100),
        });

        console.log('💰 [CREDITS] Consumed:', amount, 'Feature:', featureKey, 'New balance:', credits.balance - amount);
        return { success: true };
      },

      // 退还积分
      refundCredits: (amount: number, referenceId?: string) => {
        if (amount <= 0) return;

        const { credits, transactions } = get();
        const now = new Date().toISOString();

        const transaction: CreditTransaction = {
          id: generateId(),
          type: 'REFUND',
          amount,
          reason: 'Refund',
          referenceId,
          createdAt: now,
        };

        set({
          credits: {
            balance: credits.balance + amount,
            updatedAt: now,
          },
          transactions: [transaction, ...transactions].slice(0, 100),
        });

        console.log('💰 [CREDITS] Refunded:', amount, 'New balance:', credits.balance + amount);
      },

      // 获取当前余额
      getBalance: () => get().credits.balance,

      // 检查是否有足够积分
      hasEnoughCredits: (amount: number) => get().credits.balance >= amount,

      // 重置积分状态
      reset: () => {
        set({
          credits: DEFAULT_CREDITS_STATE,
          transactions: [],
          isLoading: false,
          error: null,
        });
      },

      // 获取最近交易记录
      getRecentTransactions: (limit = 10) => get().transactions.slice(0, limit),
    }),
    {
      name: 'credits-storage',
      version: CREDITS_SCHEMA_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ 
        credits: state.credits, 
        transactions: state.transactions 
      }),
    }
  )
);

