import { Stack } from 'expo-router';
import { useThemeColor } from '@/components/Themed';

export default function MyJobsLayout() {
  const textColor = useThemeColor({}, 'text');
  const backgroundColor = useThemeColor({}, 'background');

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="application-detail" options={{ headerShown: false }} />
      <Stack.Screen name="job-detail" options={{ headerShown: false }} />
      <Stack.Screen name="edit-resume" options={{ headerShown: true, headerTitle: 'Edit Resume' }} />
      <Stack.Screen name="edit-experience" options={{ headerShown: true, headerTitle: 'Experience' }} />
      <Stack.Screen name="edit-education" options={{ headerShown: true, headerTitle: 'Education' }} />
      <Stack.Screen name="view-resume" options={{ headerShown: true, headerTitle: 'Resume Details' }} />
    </Stack>
  );
}

