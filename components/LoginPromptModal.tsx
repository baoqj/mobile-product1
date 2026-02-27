/**
 * 登录提示模态框组件
 * 在未登录用户点击需要登录的功能时显示
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';

interface LoginPromptModalProps {
  visible: boolean;
  onClose: () => void;
  message?: string;
}

export function LoginPromptModal({ visible, onClose, message }: LoginPromptModalProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const primaryColor = useThemeColor({}, 'tint');
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');

  const handleLogin = () => {
    onClose();
    router.push('/(tabs)/login');
  };

  const handleSignUp = () => {
    onClose();
    router.push('/(tabs)/register');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.content, { backgroundColor }]}>
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Ionicons name="close" size={24} color={textColor} />
              </TouchableOpacity>

              <Ionicons name="lock-closed-outline" size={48} color={primaryColor} style={styles.icon} />
              
              <Text style={[styles.title, { color: textColor }]}>
                {t('common.loginRequired')}
              </Text>
              
              <Text style={[styles.message, { color: textColor, opacity: 0.7 }]}>
                {message || t('common.loginToUseFeature')}
              </Text>

              <TouchableOpacity
                style={[styles.loginButton, { backgroundColor: primaryColor }]}
                onPress={handleLogin}
                activeOpacity={0.8}
              >
                <Text style={styles.loginButtonText}>{t('common.login')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.signUpButton, { borderColor: primaryColor }]}
                onPress={handleSignUp}
                activeOpacity={0.8}
              >
                <Text style={[styles.signUpButtonText, { color: primaryColor }]}>
                  {t('common.signUp')}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  content: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 4,
  },
  icon: {
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  loginButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    marginBottom: 12,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  signUpButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  signUpButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

