/**
 * Notifications Page - Root Level
 * 
 * This is a standalone notifications page at the root level,
 * separate from the Profile tab stack to ensure proper back navigation.
 * When users swipe back, they return to whichever page they came from.
 */

import React, { useEffect, useCallback, useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { useAuthStore } from '@/src/store/auth-store';
import { useNotificationStore } from '@/src/store/notification-store';
import { parseNotificationData, type NotificationData } from '@/src/services/notification-api';
import {
  APPLICATION_STATUS_CONFIG,
  type ApplicationStatus,
} from '@/src/types/application';

// Notification categories
type NotificationCategory = 'all' | 'application' | 'message' | 'system';

const NOTIFICATION_CATEGORIES: { key: NotificationCategory; label: string; icon: string }[] = [
  { key: 'all', label: 'All', icon: 'notifications' },
  { key: 'application', label: 'Applications', icon: 'briefcase' },
  { key: 'message', label: 'Messages', icon: 'chatbubble' },
  { key: 'system', label: 'System', icon: 'information-circle' },
];

// Map notification types to categories
function getNotificationCategory(type: string): NotificationCategory {
  if (type === 'system' || type === 'version' || type === 'maintenance') {
    return 'system';
  }
  if (type === 'message' || type === 'comment' || type === 'chat') {
    return 'message';
  }
  if (type === 'application_status_update' || type === 'job' || type === 'application') {
    return 'application';
  }
  return 'system'; // Default
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const insets = useSafeAreaInsets();

  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const borderColor = useThemeColor({}, 'border');

  const {
    notifications,
    isLoading,
    loadNotifications,
    markAsRead,
    markAllAsRead,
    unreadCount,
  } = useNotificationStore();

  const [activeCategory, setActiveCategory] = useState<NotificationCategory>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Count notifications by category
  const categoryCounts = useMemo(() => {
    const counts: Record<NotificationCategory, number> = {
      all: notifications.length,
      application: 0,
      message: 0,
      system: 0,
    };
    notifications.forEach(n => {
      const cat = getNotificationCategory(n.type);
      counts[cat]++;
    });
    return counts;
  }, [notifications]);

  // Filter notifications by category
  const filteredNotifications = useMemo(() => {
    if (activeCategory === 'all') {
      return notifications;
    }
    return notifications.filter(n => getNotificationCategory(n.type) === activeCategory);
  }, [notifications, activeCategory]);

  useEffect(() => {
    if (user) {
      loadNotifications(user.id);
    }
  }, [user, loadNotifications]);

  const onRefresh = useCallback(async () => {
    if (!user) return;
    setIsRefreshing(true);
    await loadNotifications(user.id);
    setIsRefreshing(false);
  }, [user, loadNotifications]);

  const handleNotificationPress = async (notification: NotificationData) => {
    // Mark as read only for stored notifications (not dynamically generated ones)
    const isDynamicNotification = notification.id.startsWith('msg-') || 
                                   notification.id.startsWith('app-new-') || 
                                   notification.id.startsWith('moment-') ||
                                   notification.id.startsWith('system-');
    
    if (!notification.read && !isDynamicNotification) {
      await markAsRead(notification.id);
    }

    // Parse data and navigate based on notification type
    const data = parseNotificationData(notification.data);

    // Application status updates - navigate to My Jobs (My Applications)
    if (notification.type === 'application_status_update' && data?.jobId) {
      router.push('/(tabs)/my-jobs' as any);
      return;
    }

    // New application received (for recruiter) - navigate to My Jobs (My Offers)
    if (notification.type === 'application' && data?.jobId) {
      router.push('/(tabs)/my-jobs' as any);
      return;
    }

    // Job-related notifications
    if (notification.type === 'job' && data?.jobId) {
      router.push(`/(tabs)/home/${data.jobId}` as any);
      return;
    }

    // Message notifications - navigate to messages page
    if (notification.type === 'message' || notification.type === 'chat') {
      router.push('/(tabs)/messages' as any);
      return;
    }

    // Moment/Comment notifications - navigate to messages (Moments tab)
    if (notification.type === 'comment') {
      router.push('/(tabs)/messages' as any);
      return;
    }

    // System notifications - show info or just mark as read
    if (notification.type === 'system' || notification.type === 'version') {
      return;
    }

    // Default: navigate to job if jobId exists
    if (data?.jobId) {
      router.push(`/(tabs)/home/${data.jobId}` as any);
    }
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const primaryColor = '#0047AB';

  const getNotificationIcon = (type: string, data?: string | null) => {
    const parsed = parseNotificationData(data);
    if (type === 'application_status_update' && parsed?.newStatus) {
      const config = APPLICATION_STATUS_CONFIG[parsed.newStatus as ApplicationStatus];
      return {
        name: config?.icon || 'notifications',
        color: config?.color || primaryColor,
        bgColor: config?.backgroundColor || '#E3F2FD',
      };
    }

    switch (type) {
      case 'message':
      case 'chat':
        return { name: 'chatbubble', color: '#2196F3', bgColor: '#E3F2FD' };
      case 'comment':
        return { name: 'people', color: '#9C27B0', bgColor: '#F3E5F5' };
      case 'application':
        return { name: 'document-text', color: '#FF9800', bgColor: '#FFF3E0' };
      case 'job':
        return { name: 'briefcase', color: '#4CAF50', bgColor: '#E8F5E9' };
      case 'system':
      case 'version':
      case 'maintenance':
        return { name: 'information-circle', color: '#607D8B', bgColor: '#ECEFF1' };
      default:
        return { name: 'notifications', color: primaryColor, bgColor: '#E3F2FD' };
    }
  };

  const renderNotification = ({ item }: { item: NotificationData }) => {
    const iconInfo = getNotificationIcon(item.type, item.data);
    const timeAgo = getTimeAgo(new Date(item.createdAt));

    return (
      <TouchableOpacity
        style={[
          styles.notificationCard,
          { backgroundColor: item.read ? cardColor : `${primaryColor}10` },
        ]}
        onPress={() => handleNotificationPress(item)}
        activeOpacity={0.7}
      >
        <View style={[styles.iconContainer, { backgroundColor: iconInfo.bgColor }]}>
          <Ionicons name={iconInfo.name as any} size={20} color={iconInfo.color} />
        </View>
        <View style={styles.contentContainer}>
          <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={[styles.message, { color: mutedColor }]} numberOfLines={2}>
            {item.message}
          </Text>
          <Text style={[styles.time, { color: mutedColor }]}>{timeAgo}</Text>
        </View>
        {!item.read && <View style={[styles.unreadDot, { backgroundColor: primaryColor }]} />}
      </TouchableOpacity>
    );
  };

  // Render category tab
  const renderCategoryTab = (category: typeof NOTIFICATION_CATEGORIES[0]) => {
    const isActive = activeCategory === category.key;
    return (
      <TouchableOpacity
        key={category.key}
        style={[
          styles.categoryTab,
          isActive && { backgroundColor: primaryColor },
        ]}
        onPress={() => setActiveCategory(category.key)}
        activeOpacity={0.7}
      >
        <Ionicons
          name={category.icon as any}
          size={16}
          color={isActive ? '#FFFFFF' : mutedColor}
        />
        <Text
          style={[
            styles.categoryLabel,
            { color: isActive ? '#FFFFFF' : mutedColor },
          ]}
        >
          {category.label}
        </Text>
      </TouchableOpacity>
    );
  };

  if (isLoading && notifications.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
        <View style={[styles.container, styles.centered]}>
          <ActivityIndicator size="large" color={primaryColor} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
      {/* Header - 使用统一的固定高度 */}
      <View style={[styles.headerBar, { borderBottomColor: borderColor }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>
          {t('notifications.title') || 'Notifications'}
        </Text>
        <View style={styles.backButton} />
      </View>

      {/* Category Tabs - 使用统一的固定高度 */}
      <View style={[styles.categoryContainer, { borderBottomColor: borderColor }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryContent}
        >
          {NOTIFICATION_CATEGORIES.map(renderCategoryTab)}
        </ScrollView>
      </View>

      {/* Header with Mark All Read */}
      {unreadCount > 0 && (
        <View style={[styles.markAllHeader, { borderBottomColor: borderColor }]}>
          <Text style={[styles.unreadText, { color: mutedColor }]}>
            {unreadCount} unread
          </Text>
          <TouchableOpacity onPress={handleMarkAllAsRead}>
            <Text style={[styles.markAllText, { color: primaryColor }]}>
              Mark all as read
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={filteredNotifications}
        renderItem={renderNotification}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 16 }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={primaryColor}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-off-outline" size={64} color={mutedColor} />
            <Text style={[styles.emptyText, { color: mutedColor }]}>
              {activeCategory === 'all'
                ? 'No notifications yet'
                : `No ${activeCategory} notifications`}
            </Text>
          </View>
        }
      />
    </View>
  );
}

// Helper function to format time ago
function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

// ============================================
// 统一的布局常量 - 确保所有子页面使用相同的高度
// ============================================
const LAYOUT = {
  // 标题栏高度（固定值，不包含安全区域，安全区域由 insets.top 处理）
  HEADER_HEIGHT: 56,
  // 分类标签栏高度（固定值）
  CATEGORY_TAB_HEIGHT: 52,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 标题栏 - 使用统一的固定高度 LAYOUT.HEADER_HEIGHT
  // 安全区域通过外层 View 的 paddingTop: insets.top 处理
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    height: LAYOUT.HEADER_HEIGHT,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  // 分类标签栏 - 使用统一的固定高度 LAYOUT.CATEGORY_TAB_HEIGHT
  categoryContainer: {
    borderBottomWidth: 1,
    height: LAYOUT.CATEGORY_TAB_HEIGHT,
    justifyContent: 'center',
  },
  categoryContent: {
    paddingHorizontal: 12,
    gap: 8,
    alignItems: 'center',
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    gap: 6,
  },
  categoryLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  markAllHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  unreadText: {
    fontSize: 14,
  },
  markAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
  },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentContainer: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  time: {
    fontSize: 12,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
    marginTop: 6,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
});

