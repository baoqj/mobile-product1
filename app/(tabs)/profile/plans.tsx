import React, { useState } from 'react';
import { StyleSheet, ScrollView, TouchableOpacity, View, Text, Modal, ActivityIndicator, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from '@/src/i18n';
import { useThemeColor } from '@/components/Themed';
import { useSubscriptionStore } from '@/src/store/subscription-store';
import { useCreditsStore } from '@/src/store/credits-store';
import { SubscriptionTier, PLAN_PRICING, PLAN_CREDITS } from '@/src/types/subscription';

interface PlanCardProps {
  name: string;
  price: string;
  description: string;
  features: string[];
  isCurrentPlan: boolean;
  isUpgrade: boolean;
  isLowerTier: boolean; // 低于当前档位（不可选择）
  onSelect: () => void;
  cardColor: string;
  textColor: string;
  mutedColor: string;
  primaryColor: string;
  currentPlanText: string;
  subscribeText: string;
}

function PlanCard({
  name,
  price,
  description,
  features,
  isCurrentPlan,
  isUpgrade,
  isLowerTier,
  onSelect,
  cardColor,
  textColor,
  mutedColor,
  primaryColor,
  currentPlanText,
  subscribeText,
}: PlanCardProps) {
  // 禁用条件：当前计划 或 低于当前档位
  const isDisabled = isCurrentPlan || isLowerTier;

  return (
    <TouchableOpacity
      style={[
        styles.planCard,
        { backgroundColor: cardColor },
        isCurrentPlan && { borderColor: primaryColor, borderWidth: 2 },
        isLowerTier && { opacity: 0.6 },
      ]}
      onPress={onSelect}
      activeOpacity={0.7}
      disabled={isDisabled}
    >
      {/* Plan Header */}
      <View style={styles.planHeader}>
        <Text style={[styles.planName, { color: textColor }]}>{name}</Text>
        <Text style={[styles.planPrice, { color: primaryColor }]}>{price}</Text>
      </View>

      {/* Plan Description */}
      <Text style={[styles.planDescription, { color: mutedColor }]}>{description}</Text>

      {/* Features List */}
      <View style={styles.featuresList}>
        {features.map((feature, index) => (
          <View key={index} style={styles.featureItem}>
            <MaterialIcons name="check-circle" size={20} color={primaryColor} />
            <Text style={[styles.featureText, { color: textColor }]}>{feature}</Text>
          </View>
        ))}
      </View>

      {/* Status Badge */}
      {isCurrentPlan && (
        <View style={[styles.selectedBadge, { backgroundColor: primaryColor }]}>
          <MaterialIcons name="check" size={16} color="#fff" />
          <Text style={styles.selectedText}>{currentPlanText}</Text>
        </View>
      )}
      {/* 订阅按钮 - 高于当前档位 */}
      {!isCurrentPlan && isUpgrade && (
        <View style={[styles.upgradeBadge, { backgroundColor: '#4CAF50' }]}>
          <Text style={styles.selectedText}>{subscribeText}</Text>
        </View>
      )}
      {/* 低档位 - 灰色禁用订阅按钮 */}
      {!isCurrentPlan && isLowerTier && (
        <View style={[styles.upgradeBadge, { backgroundColor: '#9E9E9E' }]}>
          <Text style={styles.selectedText}>{subscribeText}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// Tier hierarchy for comparison
const TIER_HIERARCHY: Record<SubscriptionTier, number> = {
  FREE: 0,
  PLUS: 1,
  PREMIUM: 2,
};

export default function PlansScreen() {
  const { t } = useTranslation();
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const primaryColor = useThemeColor({}, 'primary');

  // 使用新的订阅 Store
  const { subscription, subscribe, upgrade, cancel, resume, isLoading } = useSubscriptionStore();
  const credits = useCreditsStore((state) => state.credits);

  const currentTier = subscription.tier;
  const isActive = subscription.status === 'ACTIVE';
  const isCanceled = subscription.status === 'CANCELED';

  // 确认弹窗状态
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTier | null>(null);
  const [actionType, setActionType] = useState<'subscribe' | 'upgrade' | 'cancel'>('subscribe');

  const plans = [
    {
      id: 'FREE' as SubscriptionTier,
      name: t('plans.free.name'),
      price: t('plans.free.price'),
      description: t('plans.free.description'),
      features: [
        t('plans.free.feature1'),
        t('plans.free.feature2'),
        t('plans.free.feature3'),
        t('plans.free.feature4'),
        t('plans.free.feature5'),
      ],
    },
    {
      id: 'PLUS' as SubscriptionTier,
      name: t('plans.plus.name'),
      price: t('plans.plus.price'),
      description: t('plans.plus.description'),
      features: [
        t('plans.plus.feature1'),
        t('plans.plus.feature2'),
        t('plans.plus.feature3'),
        t('plans.plus.feature4'),
      ],
    },
    {
      id: 'PREMIUM' as SubscriptionTier,
      name: t('plans.premium.name'),
      price: t('plans.premium.price'),
      description: t('plans.premium.description'),
      features: [
        t('plans.premium.feature1'),
        t('plans.premium.feature2'),
        t('plans.premium.feature3'),
        t('plans.premium.feature4'),
      ],
    },
  ];

  // 处理计划选择
  const handlePlanSelect = (planId: SubscriptionTier) => {
    if (planId === currentTier && isActive) {
      Alert.alert(
        t('plans.alreadySubscribed') || 'Already Subscribed',
        t('plans.alreadySubscribedMessage') || 'You are already on this plan.'
      );
      return;
    }

    setSelectedPlan(planId);

    // 低于当前档位的计划不可选择（已在 UI 层禁用）
    if (TIER_HIERARCHY[planId] < TIER_HIERARCHY[currentTier]) {
      return;
    }

    if (TIER_HIERARCHY[planId] > TIER_HIERARCHY[currentTier]) {
      setActionType('upgrade');
    } else {
      setActionType('subscribe');
    }

    setShowConfirmModal(true);
  };

  // 处理确认操作
  const handleConfirm = async () => {
    if (!selectedPlan) return;

    setShowConfirmModal(false);

    let result;
    if (actionType === 'upgrade') {
      result = await upgrade(selectedPlan);
      if (result.success) {
        Alert.alert(
          t('plans.upgradeSuccess') || 'Upgrade Successful',
          `${t('plans.upgradedTo') || 'You have been upgraded to'} ${selectedPlan}. ${t('plans.upgradeCost') || 'Upgrade cost'}: $${(result.upgradeCost / 100).toFixed(2)}`
        );
      }
    } else {
      // subscribe
      result = await subscribe(selectedPlan);
      if (result.success) {
        Alert.alert(
          t('plans.subscribeSuccess') || 'Subscription Successful',
          `${t('plans.subscribedTo') || 'You are now subscribed to'} ${selectedPlan}!`
        );
      }
    }

    if (result && !result.success && result.error) {
      Alert.alert(t('common.error') || 'Error', result.error);
    }
  };

  // 处理取消订阅
  const handleCancelSubscription = () => {
    Alert.alert(
      t('plans.cancelTitle') || 'Cancel Subscription',
      t('plans.cancelMessage') || 'Are you sure you want to cancel? You will still have access until your subscription expires.',
      [
        { text: t('common.cancel') || 'No', style: 'cancel' },
        {
          text: t('plans.confirmCancel') || 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            const result = await cancel();
            if (result.success) {
              Alert.alert(
                t('plans.cancelSuccess') || 'Subscription Canceled',
                t('plans.cancelSuccessMessage') || 'Your subscription has been canceled. You can still use it until the expiration date.'
              );
            }
          }
        },
      ]
    );
  };

  // 处理恢复订阅
  const handleResumeSubscription = () => {
    Alert.alert(
      t('plans.resumeTitle') || 'Resume Subscription',
      t('plans.resumeMessage') || 'Would you like to resume your subscription? Your plan will auto-renew on the expiration date.',
      [
        { text: t('common.cancel') || 'No', style: 'cancel' },
        {
          text: t('plans.confirmResume') || 'Yes, Resume',
          onPress: async () => {
            const result = await resume();
            if (result.success) {
              Alert.alert(
                t('plans.resumeSuccess') || 'Subscription Resumed',
                t('plans.resumeSuccessMessage') || 'Your subscription has been resumed and will auto-renew.'
              );
            }
          }
        },
      ]
    );
  };

  // 格式化日期
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString();
  };

  // 获取升级差价
  const getUpgradeCost = (toTier: SubscriptionTier) => {
    const fromPrice = PLAN_PRICING[currentTier];
    const toPrice = PLAN_PRICING[toTier];
    return Math.max(0, toPrice - fromPrice);
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: textColor }]}>{t('plans.title')}</Text>
        <Text style={[styles.subtitle, { color: mutedColor }]}>
          {t('plans.subtitle')}
        </Text>

        {/* 当前订阅状态卡片 */}
        <View style={[styles.statusCard, { backgroundColor: cardColor }]}>
          <View style={styles.statusHeader}>
            <MaterialIcons name="card-membership" size={24} color={primaryColor} />
            <Text style={[styles.statusTitle, { color: textColor }]}>
              {currentTier} {t('plans.plan') || 'Plan'}
            </Text>
          </View>
          {(isActive || isCanceled) && currentTier !== 'FREE' && (
            <Text style={[styles.statusText, { color: mutedColor }]}>
              {isActive && subscription.autoRenew && (
                `${t('plans.renewsOn') || 'Renews on'} ${formatDate(subscription.expiresAt)}`
              )}
              {isCanceled && (
                `${t('plans.expiresOn') || 'Expires on'} ${formatDate(subscription.expiresAt)}`
              )}
            </Text>
          )}
          {/* 积分余额 - 始终显示 */}
          <View style={styles.creditsRow}>
            <MaterialIcons name="stars" size={20} color="#FFD700" />
            <Text style={[styles.creditsLabel, { color: mutedColor }]}>
              {t('credits.balance') || 'Credits'}:
            </Text>
            <Text style={[styles.creditsValue, { color: primaryColor }]}>
              {credits.balance.toLocaleString()}
            </Text>
          </View>
          <Text style={[styles.creditsHint, { color: mutedColor }]}>
            {t('credits.useForAI') || 'Use for AI features'}
          </Text>
          {/* 取消订阅按钮 - 仅对活跃订阅显示 */}
          {isActive && currentTier !== 'FREE' && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelSubscription}
            >
              <Text style={styles.cancelButtonText}>
                {t('plans.cancelSubscription') || 'Cancel Subscription'}
              </Text>
            </TouchableOpacity>
          )}
          {/* 恢复订阅按钮 - 仅对已取消的订阅显示 */}
          {isCanceled && currentTier !== 'FREE' && (
            <TouchableOpacity
              style={[styles.cancelButton, styles.resumeButton, { borderColor: primaryColor }]}
              onPress={handleResumeSubscription}
            >
              <Text style={[styles.cancelButtonText, { color: primaryColor }]}>
                {t('plans.resumeSubscription') || 'Resume Subscription'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            name={plan.name}
            price={plan.price}
            description={plan.description}
            features={plan.features}
            isCurrentPlan={currentTier === plan.id}
            isUpgrade={TIER_HIERARCHY[plan.id] > TIER_HIERARCHY[currentTier]}
            isLowerTier={TIER_HIERARCHY[plan.id] < TIER_HIERARCHY[currentTier] && currentTier !== 'FREE'}
            onSelect={() => handlePlanSelect(plan.id)}
            cardColor={cardColor}
            textColor={textColor}
            mutedColor={mutedColor}
            primaryColor={primaryColor}
            currentPlanText={t('plans.currentPlan')}
            subscribeText={t('plans.subscribe') || 'Subscribe'}
          />
        ))}
      </ScrollView>

      {/* 确认弹窗 */}
      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>
              {actionType === 'upgrade' && (t('plans.confirmUpgrade') || 'Confirm Upgrade')}
              {actionType === 'subscribe' && (t('plans.confirmSubscribe') || 'Confirm Subscription')}
            </Text>

            <Text style={[styles.modalText, { color: mutedColor }]}>
              {selectedPlan && (
                <>
                  {actionType === 'upgrade' && (
                    `${t('plans.upgradeMessage') || 'You will be charged'} $${(getUpgradeCost(selectedPlan) / 100).toFixed(2)} ${t('plans.forUpgrade') || 'for this upgrade'}.`
                  )}
                  {actionType === 'subscribe' && selectedPlan !== 'FREE' && (
                    `${t('plans.subscribeMessage') || 'You will be charged'} $${(PLAN_PRICING[selectedPlan] / 100).toFixed(2)}/month.`
                  )}
                </>
              )}
            </Text>

            {selectedPlan && selectedPlan !== 'FREE' && (
              <Text style={[styles.modalBonus, { color: primaryColor }]}>
                {t('plans.bonusCredits') || 'Bonus credits'}: +{PLAN_CREDITS[selectedPlan].entryBonus}
              </Text>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => setShowConfirmModal(false)}
              >
                <Text style={styles.modalButtonCancelText}>{t('common.cancel') || 'Cancel'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonConfirm, { backgroundColor: primaryColor }]}
                onPress={handleConfirm}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalButtonConfirmText}>{t('common.confirm') || 'Confirm'}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 24,
  },
  planCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  planHeader: {
    marginBottom: 12,
  },
  planName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  planPrice: {
    fontSize: 18,
    fontWeight: '600',
  },
  planDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  featuresList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  upgradeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  selectedText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  // 状态卡片样式
  statusCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statusText: {
    fontSize: 14,
    marginBottom: 4,
  },
  creditsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  creditsLabel: {
    fontSize: 14,
  },
  creditsValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  creditsHint: {
    fontSize: 12,
    marginTop: 4,
  },
  cancelButton: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#FF5252',
    alignSelf: 'flex-start',
  },
  resumeButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  // 弹窗样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  modalBonus: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#E0E0E0',
  },
  modalButtonCancelText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonConfirm: {
    minHeight: 44,
  },
  modalButtonConfirmText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

