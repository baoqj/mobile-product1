import React from 'react';
import { Stack } from 'expo-router';
import { useThemeColor } from '@/components/Themed';

export default function CoursesLayout() {
  const backgroundColor = useThemeColor({}, 'background');

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen 
        name="[courseId]" 
        options={{
          presentation: 'card',
        }}
      />
      <Stack.Screen 
        name="lesson" 
        options={{
          presentation: 'fullScreenModal',
        }}
      />
    </Stack>
  );
}

