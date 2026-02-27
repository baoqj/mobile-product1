/**
 * 全局错误处理工具
 * 捕获和处理系统错误，避免直接显示给用户
 */

import { Alert, Linking } from 'react-native';

// 错误类型
export type ErrorType = 'network' | 'auth' | 'permission' | 'unknown';

// 错误信息
interface ErrorInfo {
  type: ErrorType;
  message: string;
  userMessage: string;
  shouldShowAlert?: boolean;
}

/**
 * 解析错误并返回用户友好的信息
 */
export function parseError(error: unknown): ErrorInfo {
  const errorMessage = error instanceof Error ? error.message : String(error);
  
  // 网络错误
  if (errorMessage.includes('Network') || errorMessage.includes('fetch')) {
    return {
      type: 'network',
      message: errorMessage,
      userMessage: 'Network connection error. Please check your internet.',
      shouldShowAlert: false,
    };
  }
  
  // URL 打开错误 (如 Linking.openURL 失败)
  if (errorMessage.includes('Unable to open URL')) {
    console.warn('[ErrorHandler] Unable to open URL:', errorMessage);
    return {
      type: 'unknown',
      message: errorMessage,
      userMessage: 'Unable to open this link.',
      shouldShowAlert: false, // 不显示 alert，静默处理
    };
  }
  
  // 认证错误
  if (errorMessage.includes('Unauthorized') || errorMessage.includes('401')) {
    return {
      type: 'auth',
      message: errorMessage,
      userMessage: 'Session expired. Please login again.',
      shouldShowAlert: true,
    };
  }
  
  // 权限错误
  if (errorMessage.includes('Permission') || errorMessage.includes('denied')) {
    return {
      type: 'permission',
      message: errorMessage,
      userMessage: 'Permission denied. Please grant the required permissions.',
      shouldShowAlert: true,
    };
  }
  
  // 其他错误
  return {
    type: 'unknown',
    message: errorMessage,
    userMessage: 'Something went wrong. Please try again.',
    shouldShowAlert: false,
  };
}

/**
 * 处理错误 - 记录日志并可选显示 alert
 */
export function handleError(error: unknown, context?: string): ErrorInfo {
  const errorInfo = parseError(error);
  
  // 记录到控制台
  console.error(`[ErrorHandler]${context ? ` [${context}]` : ''} ${errorInfo.type}:`, errorInfo.message);
  
  // 显示 alert (如果需要)
  if (errorInfo.shouldShowAlert) {
    Alert.alert('Error', errorInfo.userMessage);
  }
  
  return errorInfo;
}

/**
 * 安全地打开 URL
 * 先检查是否可以打开，如果不能则静默失败
 */
export async function safeOpenURL(url: string): Promise<boolean> {
  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return true;
    } else {
      console.warn('[ErrorHandler] Cannot open URL:', url);
      return false;
    }
  } catch (error) {
    handleError(error, 'safeOpenURL');
    return false;
  }
}

/**
 * 包装异步函数，自动捕获错误
 */
export function withErrorHandler<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  context?: string
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      handleError(error, context);
      return undefined;
    }
  }) as T;
}

/**
 * 设置全局未捕获 Promise 错误处理
 */
export function setupGlobalErrorHandlers(): void {
  // 处理未捕获的 Promise 错误
  const originalHandler = (global as any).ErrorUtils?.getGlobalHandler?.();
  
  (global as any).ErrorUtils?.setGlobalHandler?.((error: Error, isFatal?: boolean) => {
    // 静默处理 URL 打开错误
    if (error.message?.includes('Unable to open URL')) {
      console.warn('[GlobalErrorHandler] Silently handled URL error:', error.message);
      return;
    }
    
    // 其他错误使用原始处理器
    if (originalHandler) {
      originalHandler(error, isFatal);
    }
  });
}

