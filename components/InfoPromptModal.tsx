/**
 * 信息提示模态框组件
 * 用于显示友好的提示信息，如 Recruiter 无法申请职位等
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
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';

interface InfoPromptModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  buttonText?: string;
}

export function InfoPromptModal({ 
  visible, 
  onClose, 
  title,
  message,
  icon = 'information-circle-outline',
  iconColor,
  buttonText,
}: InfoPromptModalProps) {
  const { t } = useTranslation();
  const primaryColor = useThemeColor({}, 'tint');
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');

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

              <Ionicons 
                name={icon} 
                size={48} 
                color={iconColor || primaryColor} 
                style={styles.icon} 
              />
              
              {title && (
                <Text style={[styles.title, { color: textColor }]}>
                  {title}
                </Text>
              )}
              
              <Text style={[styles.message, { color: textColor, opacity: 0.7 }]}>
                {message}
              </Text>

              <TouchableOpacity
                style={[styles.okButton, { backgroundColor: primaryColor }]}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={styles.okButtonText}>
                  {buttonText || t('common.ok') || 'OK'}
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
  okButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  okButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

