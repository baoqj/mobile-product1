import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from '@/src/i18n';
import { useAuthStore } from '@/src/store/auth-store';
import { useChatStore } from '@/src/store/chat-store';
import { useThemeStore } from '@/src/store/theme-store';
import Colors from '@/constants/Colors';

export default function TabLayout() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  // 从 chat store 获取未读消息数（连接由 app/_layout.tsx 管理）
  const totalUnreadCount = useChatStore((state) => state.totalUnreadCount);

  // 主题状态
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;

  // 深色模式下的渐变 Tab Bar 背景
  const tabBarBackground = useMemo(() => {
    if (isDark) {
      return () => (
        <LinearGradient
          colors={[colors.gradientTop, colors.gradientMiddle]}
          locations={[0, 1]}
          style={StyleSheet.absoluteFill}
        />
      );
    }
    return undefined;
  }, [isDark, colors.gradientTop, colors.gradientMiddle]);

  // Tab bar 样式 - 使用 useMemo 确保响应主题变化
  const tabBarStyle = useMemo(() => ({
    height: 72,
    paddingBottom: 6,
    paddingTop: 6,
    backgroundColor: isDark ? 'transparent' : '#FFFFFF',
    borderTopColor: isDark ? colors.border : '#E0E0E0',
    borderTopWidth: 1,
  }), [isDark, colors.border]);

  return (
    <Tabs
      key={`tabs-${isDark ? 'dark' : 'light'}`} // 强制在主题切换时重新挂载 Tabs
      initialRouteName="home" // default selected tab
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: isDark ? colors.tint : '#0047AB',
        tabBarInactiveTintColor: isDark ? colors.mutedText : '#9E9E9E',
        tabBarLabelStyle: { fontSize: 11 },
        tabBarStyle,
        tabBarBackground,
      }}
    >
      {/* Hidden index route (kept for routing, not shown in tab bar) */}
      <Tabs.Screen
        name="index"
        options={{
          tabBarItemStyle: { display: 'none' },
          tabBarButton: () => null,
        }}
      />

      {/* Hidden auth routes (kept for routing, not shown in tab bar) */}
      <Tabs.Screen
        name="login"
        options={{
          tabBarItemStyle: { display: 'none' },
          tabBarButton: () => null,
        }}
      />
      <Tabs.Screen
        name="register"
        options={{
          tabBarItemStyle: { display: 'none' },
          tabBarButton: () => null,
        }}
      />

      {/* Home */}
      <Tabs.Screen
        name="home"
        options={{
          tabBarLabel: t('tab.home'),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="home-variant" size={size} color={color} />
          ),
        }}
      />

      {/* My Jobs / My Offers (depends on role) */}
      <Tabs.Screen
        name="my-jobs"
        options={{
          tabBarLabel: user?.role === 'recruiter' ? t('tab.myOffers') : t('tab.myJobs'),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="bookmark-outline" size={size} color={color} />
          ),
        }}
      />

      {/* Center Post button */}
      <Tabs.Screen
        name="post"
        options={{
          tabBarLabel: '',
          tabBarIcon: () => (
            <View
              style={{
                width: 40,
                height: 36,
                borderRadius: 12,
                backgroundColor: '#0047AB',
                justifyContent: 'center',
                alignItems: 'center',
                marginTop: 4,
              }}
            >
              <MaterialIcons name="add" size={28} color="#FFFFFF" />
            </View>
          ),
        }}
      />

      {/* Messages with unread badge */}
      <Tabs.Screen
        name="messages"
        options={{
          tabBarLabel: t('tab.messages'),
          tabBarIcon: ({ color, size }) => (
            <View style={styles.iconContainer}>
              <MaterialCommunityIcons name="message-outline" size={size} color={color} />
              {totalUnreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />

      {/* Profiles - 显示用户发布的视频列表 (原 Courses 位置) */}
      <Tabs.Screen
        name="profiles/index"
        options={{
          title: t('tab.profiles'),
          tabBarLabel: t('tab.profiles'),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-outline" size={size} color={color} />
          ),
        }}
      />

      {/* Courses - 隐藏但保留功能 */}
      <Tabs.Screen
        name="courses"
        options={{
          tabBarItemStyle: { display: 'none' },
          tabBarButton: () => null,
        }}
      />

      {/* Profile - hidden from tab bar, accessed via header avatar */}
      <Tabs.Screen
        name="profile"
        options={{
          tabBarItemStyle: { display: 'none' },
          tabBarButton: () => null,
        }}
      />

    </Tabs>

  );
}

const styles = StyleSheet.create({
  iconContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
});
