import { Stack } from 'expo-router';
import { useTranslation } from '@/src/i18n';

export default function HomeLayout() {
  const { t } = useTranslation();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="[jobId]"
        options={{
          headerShown: true,
          headerTitle: t('job.details'),
          headerBackTitle: t('common.back'),
        }}
      />
      <Stack.Screen
        name="fullscreen-video"
        options={{
          headerShown: false,
          animation: 'none',
          presentation: 'fullScreenModal',
        }}
      />
      <Stack.Screen
        name="skill-detail"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="company-detail"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="recruiter-profile"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="edit-company-video"
        options={{
          headerShown: false,
        }}
      />
    </Stack>
  );
}

