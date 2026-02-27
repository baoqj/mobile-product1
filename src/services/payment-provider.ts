/**
 * 支付提供商接口和 Mock 实现
 * Payment Provider Interface and Mock Implementation
 * 
 * 设计用于将来替换为真实支付提供商 (Stripe, Apple IAP, Google Play)
 */

import { SubscriptionTier, PaymentProvider } from '@/src/types/subscription';

// 支付结果
export interface PaymentResult {
  success: boolean;
  transactionId?: string;
  error?: string;
  errorCode?: string;
}

// 订阅支付请求
export interface SubscriptionPaymentRequest {
  tier: SubscriptionTier;
  priceCents: number;
  currency: string;
  userId?: string;
}

// 升级支付请求
export interface UpgradePaymentRequest {
  fromTier: SubscriptionTier;
  toTier: SubscriptionTier;
  upgradeCostCents: number;
  currency: string;
  userId?: string;
}

// 积分购买请求
export interface CreditsPurchaseRequest {
  amount: number;
  priceCents: number;
  currency: string;
  userId?: string;
}

// 支付提供商接口
export interface IPaymentProvider {
  // 提供商标识
  readonly provider: PaymentProvider;
  
  // 处理订阅支付
  processSubscriptionPayment(request: SubscriptionPaymentRequest): Promise<PaymentResult>;
  
  // 处理升级支付
  processUpgradePayment(request: UpgradePaymentRequest): Promise<PaymentResult>;
  
  // 处理积分购买
  processCreditsPurchase(request: CreditsPurchaseRequest): Promise<PaymentResult>;
  
  // 取消订阅
  cancelSubscription(subscriptionId: string): Promise<PaymentResult>;
  
  // 恢复购买 (iOS/Android)
  restorePurchases(userId: string): Promise<PaymentResult>;
}

// 生成交易 ID
function generateTransactionId(): string {
  return `MOCK_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Mock 支付提供商
 * 用于 MVP 阶段模拟支付流程
 */
export class MockPaymentProvider implements IPaymentProvider {
  readonly provider: PaymentProvider = 'MOCK';
  
  // 模拟失败率 (用于测试)
  private failureRate: number = 0.0; // 默认 0%，可设为 0.05 测试 5% 失败率
  
  private shouldFail(): boolean {
    return Math.random() < this.failureRate;
  }
  
  async processSubscriptionPayment(request: SubscriptionPaymentRequest): Promise<PaymentResult> {
    console.log('💳 [MOCK_PAYMENT] Processing subscription payment:', request);
    
    // 模拟网络延迟
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));
    
    if (this.shouldFail()) {
      return {
        success: false,
        error: 'Payment processing failed. Please try again.',
        errorCode: 'PAYMENT_FAILED',
      };
    }
    
    return {
      success: true,
      transactionId: generateTransactionId(),
    };
  }
  
  async processUpgradePayment(request: UpgradePaymentRequest): Promise<PaymentResult> {
    console.log('💳 [MOCK_PAYMENT] Processing upgrade payment:', request);
    
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));
    
    if (this.shouldFail()) {
      return {
        success: false,
        error: 'Upgrade payment failed. Please try again.',
        errorCode: 'UPGRADE_FAILED',
      };
    }
    
    return {
      success: true,
      transactionId: generateTransactionId(),
    };
  }
  
  async processCreditsPurchase(request: CreditsPurchaseRequest): Promise<PaymentResult> {
    console.log('💳 [MOCK_PAYMENT] Processing credits purchase:', request);
    
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));
    
    if (this.shouldFail()) {
      return {
        success: false,
        error: 'Credits purchase failed. Please try again.',
        errorCode: 'PURCHASE_FAILED',
      };
    }
    
    return {
      success: true,
      transactionId: generateTransactionId(),
    };
  }
  
  async cancelSubscription(_subscriptionId: string): Promise<PaymentResult> {
    console.log('💳 [MOCK_PAYMENT] Canceling subscription');
    
    await new Promise(resolve => setTimeout(resolve, 300));
    
    return {
      success: true,
      transactionId: generateTransactionId(),
    };
  }
  
  async restorePurchases(_userId: string): Promise<PaymentResult> {
    console.log('💳 [MOCK_PAYMENT] Restoring purchases');
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // MVP: 无购买记录可恢复
    return {
      success: true,
      transactionId: generateTransactionId(),
    };
  }
}

// 导出默认实例
export const paymentProvider: IPaymentProvider = new MockPaymentProvider();

