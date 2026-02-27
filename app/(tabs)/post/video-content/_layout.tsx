import { Stack } from 'expo-router';
import { useThemeColor } from '@/components/Themed';

export default function VideoContentLayout() {
  const backgroundColor = useThemeColor({}, 'background');

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="step1-video" />
      <Stack.Screen name="step2-ai-generate" />
      <Stack.Screen name="step3-edit" />
      <Stack.Screen name="step4-publish" />
    </Stack>
  );
}

