import { Stack } from 'expo-router';
import { Image, StyleSheet } from 'react-native';
import { useTranslation } from '@/src/i18n';

export default function ProfileTabStackLayout() {
  const { t } = useTranslation();

  // 自定义 headerLeft 显示 App logo
  const renderHeaderLeft = () => (
    <Image
      source={require('@/assets/images/logo.png')}
      style={styles.logo}
    />
  );

  return (
    <Stack
      screenOptions={{
        headerLeft: renderHeaderLeft,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      <Stack.Screen
        name="dashboard"
        options={{
          title: t('profile.dashboard'),
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="my-account"
        options={{
          title: t('profile.myAccount'),
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="change-password"
        options={{
          title: t('changePassword.title'),
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="notifications"
        options={{
          title: t('profile.notifications'),
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="theme-mode"
        options={{
          title: t('profile.themeMode'),
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="plans"
        options={{
          title: t('profile.plans'),
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="terms-of-use"
        options={{
          title: t('profile.termsOfUse'),
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="confidentiality"
        options={{
          title: t('profile.confidentiality'),
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="language"
        options={{
          title: t('profile.language'),
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="company-profile"
        options={{
          title: 'Company Profile',
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="candidate-profile"
        options={{
          title: 'Candidate Profile',
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="notification-inbox"
        options={{
          title: 'Notifications',
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="candidate-video-recording"
        options={{
          headerShown: false,
          animation: 'none',
          presentation: 'fullScreenModal',
        }}
      />
      <Stack.Screen
        name="company-video-recording"
        options={{
          headerShown: false,
          animation: 'none',
          presentation: 'fullScreenModal',
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          title: 'Settings',
          headerBackTitle: 'Back',
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 100,
    height: 30,
    resizeMode: 'contain',
    marginLeft: -8, // 向左移动，与 Profile 主页面的 AppHeader Logo 位置对齐
  },
});
