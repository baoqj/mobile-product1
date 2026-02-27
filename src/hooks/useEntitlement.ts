/**
 * 功能权限 Hook
 * Entitlement Hook for Feature Access Control
 */

import { useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { FeatureKey, SubscriptionTier } from '@/src/types/subscription';
import { useSubscriptionStore } from '@/src/store/subscription-store';
import { useCreditsStore } from '@/src/store/credits-store';
import { getEntitlementRule, isFeatureEnabled, getFeatureCreditCost } from '@/src/config/entitlements';
import { useTranslation } from '@/src/i18n';

interface UseEntitlementResult {
  // 功能是否可用
  isEnabled: boolean;
  // 积分消耗
  creditCost: number;
  // 当前余额
  balance: number;
  // 是否有足够积分
  hasEnoughCredits: boolean;
  // 订阅等级
  tier: SubscriptionTier;
  // 执行需要权限检查的操作
  executeWithCheck: (action: () => void | Promise<void>) => Promise<boolean>;
  // 仅检查权限，不执行操作
  checkAccess: () => { allowed: boolean; reason?: string };
}

/**
 * 使用功能权限
 * @param featureKey 功能键
 * @returns 权限检查结果和辅助方法
 */
export function useEntitlement(featureKey: FeatureKey): UseEntitlementResult {
  const { t } = useTranslation();
  const router = useRouter();
  
  const subscription = useSubscriptionStore((state) => state.subscription);
  const credits = useCreditsStore((state) => state.credits);
  const consumeCredits = useCreditsStore((state) => state.consumeCredits);
  
  const tier = subscription.tier;
  
  // 计算功能状态
  const isEnabled = useMemo(() => isFeatureEnabled(tier, featureKey), [tier, featureKey]);
  const creditCost = useMemo(() => getFeatureCreditCost(tier, featureKey), [tier, featureKey]);
  const balance = credits.balance;
  const hasEnoughCredits = balance >= creditCost;

  // 检查访问权限
  const checkAccess = useCallback((): { allowed: boolean; reason?: string } => {
    if (!isEnabled) {
      return { allowed: false, reason: 'FEATURE_DISABLED' };
    }
    
    if (creditCost > 0 && !hasEnoughCredits) {
      return { allowed: false, reason: 'INSUFFICIENT_CREDITS' };
    }
    
    return { allowed: true };
  }, [isEnabled, creditCost, hasEnoughCredits]);

  // 执行带权限检查的操作
  const executeWithCheck = useCallback(async (action: () => void | Promise<void>): Promise<boolean> => {
    const { allowed, reason } = checkAccess();
    
    if (!allowed) {
      if (reason === 'FEATURE_DISABLED') {
        // 功能未启用 - 提示升级
        Alert.alert(
          t('subscription.featureLockedTitle') || 'Feature Locked',
          t('subscription.featureLockedMessage') || 'Upgrade your plan to access this feature.',
          [
            { text: t('common.cancel') || 'Cancel', style: 'cancel' },
            { 
              text: t('subscription.upgradePlan') || 'Upgrade Plan', 
              onPress: () => router.push('/(tabs)/profile/plans')
            },
          ]
        );
        return false;
      }
      
      if (reason === 'INSUFFICIENT_CREDITS') {
        // 积分不足 - 提示充值
        Alert.alert(
          t('credits.insufficientTitle') || 'Insufficient Credits',
          `${t('credits.insufficientMessage') || 'You need'} ${creditCost} ${t('credits.credits') || 'credits'} ${t('credits.toUseFeature') || 'to use this feature'}. ${t('credits.currentBalance') || 'Current balance'}: ${balance}`,
          [
            { text: t('common.cancel') || 'Cancel', style: 'cancel' },
            { 
              text: t('credits.buyCredits') || 'Buy Credits', 
              onPress: () => {
                // MVP: 显示提示
                Alert.alert(
                  t('credits.demoTitle') || 'Demo Mode',
                  t('credits.demoMessage') || 'Credit purchase will be available soon. Contact support for more credits.'
                );
              }
            },
          ]
        );
        return false;
      }
      
      return false;
    }
    
    // 消耗积分
    if (creditCost > 0) {
      const result = consumeCredits(featureKey, creditCost);
      if (!result.success) {
        Alert.alert(
          t('common.error') || 'Error',
          t('credits.consumeError') || 'Failed to consume credits. Please try again.'
        );
        return false;
      }
    }
    
    // 执行操作
    try {
      await action();
      return true;
    } catch (error) {
      console.error('[Entitlement] Action failed:', error);
      return false;
    }
  }, [checkAccess, creditCost, balance, featureKey, consumeCredits, router, t]);

  return {
    isEnabled,
    creditCost,
    balance,
    hasEnoughCredits,
    tier,
    executeWithCheck,
    checkAccess,
  };
}

/**
 * 快速检查功能是否可用 (不含 UI 提示)
 * @param featureKey 功能键
 * @returns 是否可用
 */
export function useCanUseFeature(featureKey: FeatureKey): boolean {
  const subscription = useSubscriptionStore((state) => state.subscription);
  const credits = useCreditsStore((state) => state.credits);
  
  const isEnabled = isFeatureEnabled(subscription.tier, featureKey);
  const creditCost = getFeatureCreditCost(subscription.tier, featureKey);
  
  if (!isEnabled) return false;
  if (creditCost > 0 && credits.balance < creditCost) return false;
  
  return true;
}

