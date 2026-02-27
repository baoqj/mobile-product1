/**
 * 通知铃铛组件
 * 显示未读消息和通知数量徽章
 */

import React, { useEffect } from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useChatStore } from '@/src/store/chat-store';
import { useNotificationStore } from '@/src/store/notification-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useThemeColor } from '@/components/Themed';

interface NotificationBellProps {
  size?: number;
  color?: string;
  onPress?: () => void;
}

export function NotificationBell({
  size = 24,
  color,
  onPress,
}: NotificationBellProps) {
  const router = useRouter();
  const chatUnreadCount = useChatStore((state) => state.totalUnreadCount);
  const notificationUnreadCount = useNotificationStore((state) => state.unreadCount);
  const { user } = useAuthStore();
  const { loadNotifications } = useNotificationStore();

  // Load notifications on mount
  useEffect(() => {
    if (user) {
      loadNotifications(user.id);
    }
  }, [user, loadNotifications]);

  // Total unread count (chat + notifications)
  const totalUnreadCount = chatUnreadCount + notificationUnreadCount;

  // 使用主题颜色
  const textColor = useThemeColor({}, 'text');
  const backgroundColor = useThemeColor({}, 'background');

  // 如果没有传入 color，使用主题的 text 颜色（dark 模式下自动为白色）
  const iconColor = color || textColor;

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      // Navigate to root-level notifications page for proper back navigation
      router.push('/notifications' as any);
    }
  };

  // 格式化未读数：超过 99 显示 99+
  const displayCount = totalUnreadCount > 99 ? '99+' : String(totalUnreadCount);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Ionicons name="notifications-outline" size={size} color={iconColor} />

      {totalUnreadCount > 0 && (
        <View style={[styles.badge, { borderColor: backgroundColor }]}>
          <Text style={styles.badgeText}>{displayCount}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    padding: 4,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});

