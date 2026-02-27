/**
 * 订阅系统类型定义
 * Subscription System Type Definitions
 */

// 订阅等级 - 使用大写以匹配 PRD 规范
export type SubscriptionTier = 'FREE' | 'PLUS' | 'PREMIUM';

// 订阅状态
export type SubscriptionStatus = 'NONE' | 'ACTIVE' | 'CANCELED' | 'EXPIRED';

// 订阅变更原因
export type SubscriptionChangeReason = 'NEW' | 'UPGRADE' | 'DOWNGRADE' | 'CANCEL' | 'RESUME' | 'RENEW' | 'EXPIRE';

// 支付提供商类型
export type PaymentProvider = 'MOCK' | 'STRIPE' | 'APPLE_IAP' | 'GOOGLE_PLAY';

// 订阅状态
export interface SubscriptionState {
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  startedAt: string; // ISO date string
  expiresAt: string; // ISO date string
  autoRenew: boolean;
  provider: PaymentProvider;
  lastChangeReason?: SubscriptionChangeReason;
  priceCents?: number;
  nextRenewalAt?: string; // ISO date string
}

// 积分状态
export interface CreditsState {
  balance: number;
  updatedAt: string; // ISO date string
}

// 积分交易类型
export type CreditTransactionType = 'GRANT' | 'CONSUME' | 'REFUND' | 'EXPIRE';

// 积分交易记录
export interface CreditTransaction {
  id: string;
  type: CreditTransactionType;
  amount: number;
  reason: string;
  referenceId?: string;
  featureKey?: FeatureKey;
  createdAt: string;
}

// 功能键 - 受订阅影响或消耗积分的功能
export type FeatureKey =
  | 'AI_MESSAGE_ASSISTANT'      // AI 消息助手
  | 'AI_RESUME_REVIEW'          // AI 简历分析
  | 'AI_JOB_OPTIMIZATION'       // AI 职位优化
  | 'AI_VIDEO_SCRIPT'           // AI 视频脚本生成
  | 'AI_VIDEO_ANALYSIS'         // AI 视频分析
  | 'MOCK_INTERVIEW'            // 模拟面试
  | 'VIDEO_COURSES'             // 视频课程
  | 'EXPOSURE_BOOST'            // 曝光提升
  | 'JOB_SEARCH_REPORT'         // 求职数据报告
  | 'UNLOCK_CONTACT'            // 解锁联系方式
  | 'VIDEO_UPLOAD_EXTENDED';    // 扩展视频上传

// 权限规则
export interface EntitlementRule {
  enabled: boolean;           // 是否启用该功能
  quota?: number;             // 配额限制 (可选，MVP 暂不实现)
  creditCost?: number;        // 消耗积分数量 (消耗积分的功能必须配置)
}

// 计划权限映射
export type PlanEntitlementsMap = Record<SubscriptionTier, Record<FeatureKey, EntitlementRule>>;

// 计划定价信息 (单位: 分)
export interface PlanPricing {
  tier: SubscriptionTier;
  monthlyPriceCents: number;
  yearlyPriceCents?: number;
  currency: string;
}

// Schema 版本用于数据迁移
export const SUBSCRIPTION_SCHEMA_VERSION = 1;
export const CREDITS_SCHEMA_VERSION = 1;

// 存储数据结构
export interface SubscriptionStorageData {
  schemaVersion: number;
  subscription: SubscriptionState;
}

export interface CreditsStorageData {
  schemaVersion: number;
  credits: CreditsState;
  transactions: CreditTransaction[];
}

// 默认订阅状态
export const DEFAULT_SUBSCRIPTION_STATE: SubscriptionState = {
  tier: 'FREE',
  status: 'NONE',
  startedAt: '',
  expiresAt: '',
  autoRenew: false,
  provider: 'MOCK',
};

// 默认积分状态 - 新用户赠送 1000 积分
export const DEFAULT_CREDITS_STATE: CreditsState = {
  balance: 1000,
  updatedAt: new Date().toISOString(),
};

// 计划价格 (单位: 分)
export const PLAN_PRICING: Record<SubscriptionTier, number> = {
  FREE: 0,
  PLUS: 999,      // $9.99 CAD
  PREMIUM: 1499,  // $14.99 CAD
};

// 计划积分配置
export const PLAN_CREDITS: Record<SubscriptionTier, { entryBonus: number; monthlyCredits: number }> = {
  FREE: { entryBonus: 1000, monthlyCredits: 300 },
  PLUS: { entryBonus: 5000, monthlyCredits: 4000 },
  PREMIUM: { entryBonus: 10000, monthlyCredits: 10000 },
};

// 订阅积分折扣系数
export const PLAN_CREDIT_DISCOUNT: Record<SubscriptionTier, number> = {
  FREE: 1.0,      // 100%
  PLUS: 0.8,      // 80%
  PREMIUM: 0.6,   // 60%
};

