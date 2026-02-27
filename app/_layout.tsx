import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState, useMemo } from 'react';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { OverlayProvider, Chat, DeepPartial, Theme } from 'stream-chat-expo';

import { useColorScheme } from '@/components/useColorScheme';
import { useThemeStore } from '@/src/store/theme-store';
import { useLocaleStore } from '@/src/store/locale-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useUserProfileStore } from '@/src/store/user-profile-store';
import { useChatStore } from '@/src/store/chat-store';
import { getStreamClient, initializeStreamClient } from '@/src/services/stream-chat';
import { setupGlobalErrorHandlers } from '@/src/utils/error-handler';

// 设置全局错误处理，防止未捕获错误直接显示给用户
setupGlobalErrorHandlers();

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Load theme and locale settings from AsyncStorage on app start
  useEffect(() => {
    const loadSettings = async () => {
      try {
        await Promise.all([
          useThemeStore.getState().loadTheme(),
          useLocaleStore.getState().loadLanguage(),
          useUserProfileStore.getState().loadFromStorage(), // Load user profile for avatar display
        ]);
        console.log('🚀 [APP] Theme, language, and user profile settings loaded');
      } catch (error) {
        console.error('Failed to load settings:', error);
      } finally {
        setSettingsLoaded(true);
      }
    };
    loadSettings();
  }, []);

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded && settingsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded, settingsLoaded]);

  if (!loaded || !settingsLoaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { isAuthenticated, user, sessionToken } = useAuthStore();
  const { connect, disconnect, isConnected } = useChatStore();
  const [chatClient, setChatClient] = useState(() => getStreamClient());
  const [isChatInitialized, setIsChatInitialized] = useState(false);

  // 自定义 Stream Chat 主题 - 使用单色背景替代渐变
  const streamChatTheme: DeepPartial<Theme> = useMemo(() => ({
    colors: {
      // 将渐变背景改为单色
      bg_gradient_start: '#F5F5F5',
      bg_gradient_end: '#F5F5F5',
    },
    channelListSkeleton: {
      // 骨架屏也使用单色
      gradientStart: {
        stopOpacity: 0,
      },
      gradientStop: {
        stopOpacity: 0,
      },
    },
  }), []);

  // 初始化 Stream Chat 客户端（获取 API Key）
  useEffect(() => {
    const initChat = async () => {
      try {
        const client = await initializeStreamClient();
        setChatClient(client);
        setIsChatInitialized(true);
        console.log('[Layout] Stream Chat client initialized');
      } catch (error) {
        console.error('[Layout] Failed to initialize Stream Chat:', error);
        // 即使初始化失败，也标记为已尝试初始化，避免无限重试
        setIsChatInitialized(true);
      }
    };
    initChat();
  }, []);

  // 用户登录/登出时管理 Stream Chat 连接
  useEffect(() => {
    // 等待 Chat 客户端初始化完成
    if (!isChatInitialized) return;

    if (isAuthenticated && user && sessionToken && !isConnected) {
      // 用户登录后连接 Stream Chat（确保 sessionToken 可用）
      console.log('[Layout] Connecting to Stream Chat for user:', user.id);
      const streamRole = user.role === 'recruiter' || user.role === 'candidate' || user.role === 'admin'
        ? user.role
        : undefined;
      connect({
        id: user.id,
        name: user.name || user.email.split('@')[0],
        image: user.image,
        role: streamRole,
      }).catch(error => {
        console.error('[Layout] Failed to connect to Stream Chat:', error);
      });
    } else if (!isAuthenticated && isConnected) {
      // 用户登出后断开连接
      disconnect();
    }
  }, [isAuthenticated, user, sessionToken, isConnected, isChatInitialized]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <OverlayProvider>
        <Chat client={chatClient} style={streamChatTheme}>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <Stack>
              <Stack.Screen
                name="onboarding"
                options={{
                  headerShown: false,
                }}
              />
              <Stack.Screen
                name="(tabs)"
                options={{
                  headerShown: false,
                  // 禁止从 Home Page 右滑返回 Onboarding 页面
                  gestureEnabled: false,
                }}
              />
              <Stack.Screen
                name="notifications"
                options={{
                  headerShown: false,
                  animation: 'slide_from_right',
                  gestureEnabled: true,
                  gestureDirection: 'horizontal',
                }}
              />
              <Stack.Screen
                name="filters"
                options={{
                  headerShown: false,
                  presentation: 'transparentModal',
                  animation: 'slide_from_right',
                  gestureEnabled: true,
                  gestureDirection: 'horizontal',
                }}
              />
              <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
            </Stack>
          </ThemeProvider>
        </Chat>
      </OverlayProvider>
    </GestureHandlerRootView>
  );
}
