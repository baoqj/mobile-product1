import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/src/i18n';
import { useThemeColor } from '@/components/Themed';

interface LoginPromptProps {
  /** 标题文字 */
  title: string;
  /** 副标题文字 */
  subtitle: string;
}

/**
 * 统一的登录提示组件
 * 用于未登录状态下的 Post、My Jobs、Messages、Profile 页面
 */
export function LoginPrompt({ title, subtitle }: LoginPromptProps) {
  const router = useRouter();
  const { t } = useTranslation();

  // 使用主题色
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const primaryColor = useThemeColor({}, 'primary');

  return (
    <View style={styles.container}>
      {/* 标题 */}
      <Text style={[styles.title, { color: textColor }]}>{title}</Text>

      {/* 副标题 */}
      <Text style={[styles.subtitle, { color: mutedColor }]}>{subtitle}</Text>

      {/* Log In 按钮 */}
      <TouchableOpacity
        style={[styles.loginButton, { backgroundColor: primaryColor }]}
        onPress={() => router.push('/(tabs)/login')}
        activeOpacity={0.7}
      >
        <Text style={styles.loginButtonText}>{t('common.login')}</Text>
      </TouchableOpacity>

      {/* Sign Up 按钮 */}
      <TouchableOpacity
        style={[styles.signUpButton, { borderColor: primaryColor }]}
        onPress={() => router.push('/(tabs)/register')}
        activeOpacity={0.7}
      >
        <Text style={[styles.signUpButtonText, { color: primaryColor }]}>
          {t('common.signUp')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 22,
  },
  loginButton: {
    width: '100%',
    maxWidth: 280,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  signUpButton: {
    width: '100%',
    maxWidth: 280,
    borderRadius: 999,
    paddingVertical: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  signUpButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default LoginPrompt;

