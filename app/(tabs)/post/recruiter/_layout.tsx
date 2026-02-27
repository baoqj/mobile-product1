import React, { useEffect } from 'react';
import { Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { usePostStore } from '@/src/store/post-store';
import { useAuthStore } from '@/src/store/auth-store';

export default function RecruiterPostLayout() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { hasUnsavedChanges, setHasUnsavedChanges, saveDraft } = usePostStore();

  // 检查登录状态，未登录或非 recruiter 则返回 Post 主页
  useEffect(() => {
    if (!isAuthenticated || !user || user.role !== 'recruiter') {
      router.replace('/(tabs)/post' as any);
    }
  }, [isAuthenticated, user, router]);

  // 拦截返回操作
  const handleBeforeRemove = (e: any) => {
    if (!hasUnsavedChanges) {
      // 如果没有未保存的更改，允许导航
      return;
    }

    // 阻止默认的导航行为
    e.preventDefault();

    // 显示确认对话框
    Alert.alert(
      'Unsaved Changes',
      'You have unsaved changes. Do you want to save your progress?',
      [
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            setHasUnsavedChanges(false);
            router.back();
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Save',
          onPress: async () => {
            try {
              // 保存草稿
              await saveDraft();
              setHasUnsavedChanges(false);
              router.back();
            } catch (error) {
              console.error('Error saving draft:', error);
              Alert.alert('Error', 'Failed to save draft');
            }
          },
        },
      ]
    );
  };

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen
        name="step1-video"
        options={{
          headerTitle: 'Record Video Offer',
          // 禁用左滑返回手势，防止用户滑回 Post 主页面
          gestureEnabled: false,
          // 隐藏返回按钮
          headerBackVisible: false,
        }}
        listeners={{
          beforeRemove: handleBeforeRemove,
        }}
      />
      <Stack.Screen
        name="fullscreen-recording"
        options={{
          headerShown: false,
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen
        name="step2-general"
        options={{
          headerTitle: 'General Information',
        }}
        listeners={{
          beforeRemove: handleBeforeRemove,
        }}
      />
      <Stack.Screen
        name="step3-specific"
        options={{
          headerTitle: 'Specific Information',
        }}
        listeners={{
          beforeRemove: handleBeforeRemove,
        }}
      />
      <Stack.Screen
        name="step4-salary"
        options={{
          headerTitle: 'Salary Details',
        }}
        listeners={{
          beforeRemove: handleBeforeRemove,
        }}
      />
      <Stack.Screen
        name="step5-questions"
        options={{
          headerTitle: 'Questions',
        }}
        listeners={{
          beforeRemove: handleBeforeRemove,
        }}
      />
      <Stack.Screen
        name="step6-verification"
        options={{
          headerTitle: 'Verification',
        }}
        listeners={{
          beforeRemove: handleBeforeRemove,
        }}
      />
      <Stack.Screen
        name="step7-finish"
        options={{
          headerTitle: 'Finish',
        }}
        listeners={{
          beforeRemove: handleBeforeRemove,
        }}
      />
      <Stack.Screen
        name="edit-job"
        options={{
          headerShown: false,
          gestureEnabled: true,
        }}
      />
    </Stack>
  );
}

