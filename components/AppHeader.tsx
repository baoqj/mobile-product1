import React, { ReactNode } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Platform,
  LayoutChangeEvent,
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { useAuthStore } from '@/src/store/auth-store';
import { useUserProfileStore } from '@/src/store/user-profile-store';
import { useThemeColor } from '@/components/Themed';
import { NotificationBell } from '@/components/common/NotificationBell';
import { useTranslation } from '@/src/i18n';

interface AppHeaderProps {
  /** 额外内容（如搜索栏、筛选栏）渲染在 Logo 栏下方 */
  children?: ReactNode;
  /** 布局变化回调 */
  onLayout?: (event: LayoutChangeEvent) => void;
  /** 是否显示底部内边距（有 children 时默认 true） */
  showBottomPadding?: boolean;
}

export function AppHeader({ children, onLayout, showBottomPadding }: AppHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuthStore();
  const { profile } = useUserProfileStore();
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const { t } = useTranslation();

  // 如果有 children，默认显示底部内边距
  const hasBottomPadding = showBottomPadding ?? !!children;

  // 检查是否已在 Profile 页面（避免重复导航）
  // 注意：/profile 是用户个人设置页面，/profiles 是视频列表页面
  // 只有在 /profile 页面时才禁用头像点击
  const isOnProfilePage = pathname === '/(tabs)/profile' || pathname === '/profile';

  // 检查是否已在 Home 页面（避免重复导航）
  const isOnHomePage = pathname === '/' || pathname === '/home' || pathname?.startsWith('/home/');

  // 获取用户头像（优先使用 profile store 中的头像）
  const userAvatar = profile?.profilePhoto || user?.image;

  // 处理头像点击
  const handleAvatarPress = () => {
    if (!isOnProfilePage) {
      router.push('/(tabs)/profile');
    }
  };

  // 处理 Logo 点击 - 导航到首页
  const handleLogoPress = () => {
    if (!isOnHomePage) {
      router.push('/(tabs)/home');
    }
  };

  return (
    <View
      style={[
        styles.headerWrapper,
        { backgroundColor },
        hasBottomPadding && styles.headerWithChildren
      ]}
      onLayout={onLayout}
    >
      <SafeAreaView>
        <View style={{ paddingTop: Platform.OS === 'android' ? 30 : 10 }}>
          <View style={styles.topBar}>
            <TouchableOpacity onPress={handleLogoPress} disabled={isOnHomePage}>
              <Image
                source={require('@/assets/images/logo.png')}
                style={styles.logo}
              />
            </TouchableOpacity>
            <View style={{ flex: 1 }} />

            {user ? (
              <View style={styles.userSection}>
                {/* 通知铃铛 - 在用户头像左边 */}
                <View style={styles.notificationBell}>
                  <NotificationBell size={22} color={textColor} />
                </View>

                {/* 用户头像 */}
                <TouchableOpacity onPress={handleAvatarPress} disabled={isOnProfilePage}>
                  {userAvatar ? (
                    <Image source={{ uri: userAvatar }} style={styles.userAvatarImage} />
                  ) : (
                    <View style={styles.userAvatar}>
                      <Text style={styles.userAvatarText}>
                        {user.email.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.authButtons}>
                <TouchableOpacity onPress={() => router.push('/(tabs)/login')}>
                  <Text style={[styles.loginText, { color: textColor }]}>{t('auth.loginButton')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.signUpButton, { borderColor: textColor }]}
                  onPress={() => router.push('/(tabs)/register')}
                >
                  <Text style={[styles.signUpText, { color: textColor }]}>{t('auth.signUpButton')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* 额外内容区域（搜索栏、筛选栏等） */}
          {children}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrapper: {
    paddingBottom: 0,
    paddingLeft: 8,
    paddingRight: 16,
  },
  headerWithChildren: {
    paddingBottom: 10,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    height: 40,
  },
  logo: {
    width: 100,
    height: 30,
    resizeMode: 'contain',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14, 
  },
  notificationBell: {
    marginRight: 0, // 额外向左移动
  },
  authButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  loginText: {
    fontSize: 15,
    fontWeight: '600',
  },
  signUpButton: {
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  signUpText: {
    fontSize: 14,
    fontWeight: '700',
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0047AB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  userAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});

