import React, { useEffect } from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { usePostStore } from '@/src/store/post-store';
import { useResumeStore } from '@/src/store/resume-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useTranslation } from '@/src/i18n';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';

export default function CandidatePostLayout() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuthStore();
  const { setHasUnsavedChanges, clearCandidateFormData } = usePostStore();
  const { currentResume, updateResume, setCurrentResume } = useResumeStore();
  const textColor = useThemeColor({}, 'text');

  // 检查登录状态，未登录或非 candidate 则返回 Post 主页
  useEffect(() => {
    if (!isAuthenticated || !user || user.role !== 'candidate') {
      router.replace('/(tabs)/post' as any);
    }
  }, [isAuthenticated, user, router]);

  // 保存当前简历为草稿并返回 upload-cv 页面（保持已上传状态）
  const saveAndGoToUploadCV = () => {
    if (currentResume) {
      updateResume(currentResume.id, {
        status: 'draft',
        updatedAt: new Date().toISOString(),
      });
    }
    setHasUnsavedChanges(false);
    // 不清空 currentResume，保持已上传的 CV 状态
    // 返回到 upload-cv 页面
    router.replace('/(tabs)/post/candidate/upload-cv' as any);
  };

  // 自定义 header 左侧按钮
  const HeaderBackButton = () => (
    <TouchableOpacity
      style={styles.headerBackButton}
      onPress={saveAndGoToUploadCV}
    >
      <Ionicons name="chevron-back" size={24} color={textColor} />
      <Text style={[styles.headerBackText, { color: textColor }]}>Back</Text>
    </TouchableOpacity>
  );

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackVisible: false,
        headerLeft: () => <HeaderBackButton />,
      }}
    >
      <Stack.Screen
        name="upload-cv"
        options={{
          headerTitle: t('cv.uploadTitle'),
          headerLeft: () => null, // 取消 Back 按钮，因为这是多步骤的第一页
        }}
      />
      <Stack.Screen
        name="step1-personal-info"
        options={{
          headerTitle: 'Personal Info',
        }}
      />
      <Stack.Screen
        name="step2-experience"
        options={{
          headerTitle: t('cvSteps.experience'),
        }}
      />
      <Stack.Screen
        name="step3-education"
        options={{
          headerTitle: t('cvSteps.education'),
        }}
      />
      <Stack.Screen
        name="step4-languages"
        options={{
          headerTitle: t('cvSteps.languages'),
        }}
      />
      <Stack.Screen
        name="step5-bio"
        options={{
          headerTitle: t('cvSteps.bio'),
        }}
      />
      <Stack.Screen
        name="step6-video"
        options={{
          headerTitle: t('cvSteps.video'),
        }}
      />
      <Stack.Screen
        name="step7-questions"
        options={{
          headerTitle: t('cvSteps.questions'),
        }}
      />
      <Stack.Screen
        name="step8-verification"
        options={{
          headerTitle: t('cvSteps.verification'),
        }}
      />
      <Stack.Screen
        name="step9-finish"
        options={{
          headerTitle: t('cvSteps.finish'),
          headerLeft: () => null,
        }}
      />
      <Stack.Screen
        name="edit-resume"
        options={{
          headerTitle: 'Resume Details',
          headerLeft: () => null, // 使用页面内部自定义的返回逻辑（带保存提示）
        }}
      />
      <Stack.Screen
        name="edit-experience"
        options={{
          headerTitle: 'Experience',
        }}
      />
      <Stack.Screen
        name="edit-education"
        options={{
          headerTitle: 'Education',
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  headerBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -8,
  },
  headerBackText: {
    fontSize: 17,
  },
});

