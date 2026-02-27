/**
 * 功能权限配置
 * Entitlements Configuration
 * 
 * 定义每个订阅等级对各功能的访问权限和积分消耗
 */

import { 
  FeatureKey, 
  EntitlementRule, 
  PlanEntitlementsMap,
  SubscriptionTier,
  PLAN_CREDIT_DISCOUNT
} from '@/src/types/subscription';

// AI 功能积分消耗基础值
export const AI_FEATURE_CREDIT_COSTS: Record<string, number> = {
  AI_MESSAGE_SHORT: 100,        // AI 短消息
  AI_MESSAGE_CUSTOMIZED: 300,   // AI 自定义消息
  AI_RESUME_REVIEW: 500,        // 简历分析
  AI_JOB_OPTIMIZATION: 800,     // 职位优化
  AI_VIDEO_SCRIPT: 800,         // 视频脚本生成
  AI_VIDEO_ANALYSIS: 1200,      // 视频内容分析
  ADVANCED_MATCHING: 2000,      // 高级匹配分析
};

// 每个等级的功能权限配置
export const PLAN_ENTITLEMENTS: PlanEntitlementsMap = {
  FREE: {
    AI_MESSAGE_ASSISTANT: { enabled: true, creditCost: 100 },
    AI_RESUME_REVIEW: { enabled: true, creditCost: 500 },
    AI_JOB_OPTIMIZATION: { enabled: false },
    AI_VIDEO_SCRIPT: { enabled: false },
    AI_VIDEO_ANALYSIS: { enabled: false },
    MOCK_INTERVIEW: { enabled: false },
    VIDEO_COURSES: { enabled: false },
    EXPOSURE_BOOST: { enabled: false },
    JOB_SEARCH_REPORT: { enabled: false },
    UNLOCK_CONTACT: { enabled: true, creditCost: 200 },
    VIDEO_UPLOAD_EXTENDED: { enabled: false },
  },
  PLUS: {
    AI_MESSAGE_ASSISTANT: { enabled: true, creditCost: 80 },  // 80% 折扣
    AI_RESUME_REVIEW: { enabled: true, creditCost: 400 },
    AI_JOB_OPTIMIZATION: { enabled: true, creditCost: 640 },
    AI_VIDEO_SCRIPT: { enabled: true, creditCost: 640 },
    AI_VIDEO_ANALYSIS: { enabled: false },
    MOCK_INTERVIEW: { enabled: false },
    VIDEO_COURSES: { enabled: false },
    EXPOSURE_BOOST: { enabled: true, quota: 3 },  // 每月 3 次
    JOB_SEARCH_REPORT: { enabled: true },
    UNLOCK_CONTACT: { enabled: true, creditCost: 160 },
    VIDEO_UPLOAD_EXTENDED: { enabled: true },
  },
  PREMIUM: {
    AI_MESSAGE_ASSISTANT: { enabled: true, creditCost: 60 },  // 60% 折扣
    AI_RESUME_REVIEW: { enabled: true, creditCost: 300 },
    AI_JOB_OPTIMIZATION: { enabled: true, creditCost: 480 },
    AI_VIDEO_SCRIPT: { enabled: true, creditCost: 480 },
    AI_VIDEO_ANALYSIS: { enabled: true, creditCost: 720 },
    MOCK_INTERVIEW: { enabled: true, quota: 3 },  // 每月 3 次
    VIDEO_COURSES: { enabled: true },
    EXPOSURE_BOOST: { enabled: true, quota: 10 },  // 每月 10 次
    JOB_SEARCH_REPORT: { enabled: true },
    UNLOCK_CONTACT: { enabled: true, creditCost: 120 },
    VIDEO_UPLOAD_EXTENDED: { enabled: true },
  },
};

/**
 * 获取功能的权限规则
 * @param tier 订阅等级
 * @param featureKey 功能键
 * @returns 权限规则，如果不存在则返回默认禁用规则
 */
export function getEntitlementRule(
  tier: SubscriptionTier, 
  featureKey: FeatureKey
): EntitlementRule {
  const tierEntitlements = PLAN_ENTITLEMENTS[tier];
  if (!tierEntitlements) {
    console.warn(`[Entitlements] Unknown tier: ${tier}, defaulting to disabled`);
    return { enabled: false };
  }
  
  const rule = tierEntitlements[featureKey];
  if (!rule) {
    console.warn(`[Entitlements] Unknown featureKey: ${featureKey} for tier: ${tier}, defaulting to disabled`);
    return { enabled: false };
  }
  
  return rule;
}

/**
 * 检查功能是否可用
 * @param tier 订阅等级
 * @param featureKey 功能键
 * @returns 是否可用
 */
export function isFeatureEnabled(
  tier: SubscriptionTier, 
  featureKey: FeatureKey
): boolean {
  return getEntitlementRule(tier, featureKey).enabled;
}

/**
 * 获取功能的积分消耗
 * @param tier 订阅等级
 * @param featureKey 功能键
 * @returns 积分消耗，如果功能禁用或无积分消耗返回 0
 */
export function getFeatureCreditCost(
  tier: SubscriptionTier, 
  featureKey: FeatureKey
): number {
  const rule = getEntitlementRule(tier, featureKey);
  if (!rule.enabled) return 0;
  return rule.creditCost ?? 0;
}

/**
 * 获取计划的功能列表（用于 UI 显示）
 * @param tier 订阅等级
 * @returns 功能列表
 */
export function getPlanFeatureList(tier: SubscriptionTier): { key: FeatureKey; enabled: boolean }[] {
  const entitlements = PLAN_ENTITLEMENTS[tier];
  return Object.entries(entitlements).map(([key, rule]) => ({
    key: key as FeatureKey,
    enabled: rule.enabled,
  }));
}

// 功能显示名称映射
export const FEATURE_DISPLAY_NAMES: Record<FeatureKey, { en: string; fr: string; zh: string }> = {
  AI_MESSAGE_ASSISTANT: { en: 'AI Message Assistant', fr: 'Assistant de messagerie IA', zh: 'AI 消息助手' },
  AI_RESUME_REVIEW: { en: 'AI Resume Review', fr: 'Révision de CV par IA', zh: 'AI 简历分析' },
  AI_JOB_OPTIMIZATION: { en: 'AI Job Optimization', fr: 'Optimisation d\'emploi IA', zh: 'AI 职位优化' },
  AI_VIDEO_SCRIPT: { en: 'AI Video Script', fr: 'Script vidéo IA', zh: 'AI 视频脚本' },
  AI_VIDEO_ANALYSIS: { en: 'AI Video Analysis', fr: 'Analyse vidéo IA', zh: 'AI 视频分析' },
  MOCK_INTERVIEW: { en: 'Mock Interviews', fr: 'Entretiens simulés', zh: '模拟面试' },
  VIDEO_COURSES: { en: 'Video Courses', fr: 'Cours vidéo', zh: '视频课程' },
  EXPOSURE_BOOST: { en: 'Exposure Boost', fr: 'Boost d\'exposition', zh: '曝光提升' },
  JOB_SEARCH_REPORT: { en: 'Job Search Report', fr: 'Rapport de recherche d\'emploi', zh: '求职报告' },
  UNLOCK_CONTACT: { en: 'Unlock Contact', fr: 'Débloquer contact', zh: '解锁联系方式' },
  VIDEO_UPLOAD_EXTENDED: { en: 'Extended Video Upload', fr: 'Téléchargement vidéo étendu', zh: '扩展视频上传' },
};

