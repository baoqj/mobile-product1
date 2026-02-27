import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '@/src/i18n';
import { useAuthStore } from '@/src/store/auth-store';
import { usePostStore } from '@/src/store/post-store';
import { useResumeStore } from '@/src/store/resume-store';
import { useCompanyProfileStore } from '@/src/store/company-profile-store';
import { AppHeader } from '@/components/AppHeader';
import { useThemeColor } from '@/components/Themed';
import { LoginPrompt } from '@/components/LoginPrompt';

export default function PostScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, isAuthenticated, sessionToken } = useAuthStore();
  const { resetSteps, clearRecruiterFormData, clearCandidateFormData, recruiterFormData, candidateFormData, resetVideoContentFormData } = usePostStore();
  const { setCurrentResume, currentResume } = useResumeStore();
  const { loadProfile, hasValidCompanyProfile } = useCompanyProfileStore();
  const backgroundColor = useThemeColor({}, 'background');

  // 每次进入 Post 页面时，重置步骤状态
  useFocusEffect(
    React.useCallback(() => {
      // 重置步骤到第一步
      resetSteps();

      // 如果表单数据存在，清空它
      if (Object.keys(recruiterFormData).length > 0) {
        clearRecruiterFormData();
        console.log('🔄 [POST] Cleared recruiter form data for new offer');
      }
      if (Object.keys(candidateFormData).length > 0) {
        clearCandidateFormData();
        console.log('🔄 [POST] Cleared candidate form data for new resume');
      }

      // 清除当前正在编辑的简历状态
      if (currentResume) {
        setCurrentResume(null);
        console.log('🔄 [POST] Cleared current resume for new upload');
      }

      // Recruiter: 预加载公司资料
      if (isAuthenticated && user && user.role === 'recruiter' && sessionToken) {
        console.log('📥 [POST] Pre-loading company profile for recruiter...');
        loadProfile(sessionToken);
      }
    }, [resetSteps, clearRecruiterFormData, clearCandidateFormData, setCurrentResume, currentResume, isAuthenticated, user, sessionToken, loadProfile])
  );

  // 如果未登录，显示登录提示
  if (!isAuthenticated || !user) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <AppHeader />
        <LoginPrompt
          title={t('post.loginRequired')}
          subtitle={t('post.loginSubtitle')}
        />
      </View>
    );
  }

  const isRecruiter = user.role === 'recruiter';

  // 显示公司资料未填写的提示
  const showCompanyProfileRequiredAlert = () => {
    Alert.alert(
      t('companyProfile.requiredTitle'),
      t('companyProfile.requiredMessage'),
      [
        {
          text: t('companyProfile.later'),
          style: 'cancel'
        },
        {
          text: t('companyProfile.fillNow'),
          onPress: () => router.push('/(tabs)/profile/company-profile' as any)
        },
      ]
    );
  };

  // 处理卡片点击
  const handlePostJobOffer = () => {
    // 检查是否已填写公司资料
    if (!hasValidCompanyProfile()) {
      console.log('🚫 [POST] Company profile not filled, showing alert...');
      showCompanyProfileRequiredAlert();
      return;
    }
    router.push('/(tabs)/post/recruiter/step1-video' as any);
  };

  const handleAddCV = () => {
    router.push('/(tabs)/post/candidate/upload-cv' as any);
  };

  const handlePostVideoContent = () => {
    // Recruiter: 检查是否已填写公司资料
    if (isRecruiter && !hasValidCompanyProfile()) {
      console.log('🚫 [POST] Company profile not filled, showing alert...');
      showCompanyProfileRequiredAlert();
      return;
    }
    // Reset form data before starting new video content creation
    resetVideoContentFormData();
    router.push('/(tabs)/post/video-content/step1-video' as any);
  };

  // 根据用户角色显示不同的选择卡片
  return (
    <View style={[styles.container, { backgroundColor }]}>
      <AppHeader />

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.title}>{t('post.whatToCreate')}</Text>
        <Text style={styles.subtitle}>{t('post.selectOption')}</Text>

        <View style={styles.cardsContainer}>
          {isRecruiter ? (
            <>
              {/* Recruiter: Post Job Offer */}
              <TouchableOpacity
                style={styles.card}
                onPress={handlePostJobOffer}
                activeOpacity={0.8}
              >
                <View style={[styles.iconContainer, { backgroundColor: '#E3F2FD' }]}>
                  <Ionicons name="briefcase" size={32} color="#1976D2" />
                </View>
                <Text style={styles.cardTitle}>{t('post.postJobOffer')}</Text>
                <Text style={styles.cardDescription}>{t('post.postJobOfferDesc')}</Text>
                <View style={styles.cardArrow}>
                  <Ionicons name="chevron-forward" size={24} color="#999" />
                </View>
              </TouchableOpacity>

              {/* Recruiter: My Company */}
              <TouchableOpacity
                style={styles.card}
                onPress={handlePostVideoContent}
                activeOpacity={0.8}
              >
                <View style={[styles.iconContainer, { backgroundColor: '#F3E5F5' }]}>
                  <Ionicons name="business" size={32} color="#7B1FA2" />
                </View>
                <Text style={styles.cardTitle}>{t('post.postVideoContentRecruiter')}</Text>
                <Text style={styles.cardDescription}>{t('post.postVideoContentRecruiterDesc')}</Text>
                <View style={styles.cardArrow}>
                  <Ionicons name="chevron-forward" size={24} color="#999" />
                </View>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Candidate: Add CV */}
              <TouchableOpacity
                style={styles.card}
                onPress={handleAddCV}
                activeOpacity={0.8}
              >
                <View style={[styles.iconContainer, { backgroundColor: '#E8F5E9' }]}>
                  <Ionicons name="document-text" size={32} color="#388E3C" />
                </View>
                <Text style={styles.cardTitle}>{t('post.addCV')}</Text>
                <Text style={styles.cardDescription}>{t('post.addCVDesc')}</Text>
                <View style={styles.cardArrow}>
                  <Ionicons name="chevron-forward" size={24} color="#999" />
                </View>
              </TouchableOpacity>

              {/* Candidate: My Skills */}
              <TouchableOpacity
                style={styles.card}
                onPress={handlePostVideoContent}
                activeOpacity={0.8}
              >
                <View style={[styles.iconContainer, { backgroundColor: '#FFF3E0' }]}>
                  <Ionicons name="star" size={32} color="#F57C00" />
                </View>
                <Text style={styles.cardTitle}>{t('post.postVideoContentCandidate')}</Text>
                <Text style={styles.cardDescription}>{t('post.postVideoContentCandidateDesc')}</Text>
                <View style={styles.cardArrow}>
                  <Ionicons name="chevron-forward" size={24} color="#999" />
                </View>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingTop: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
  },
  cardsContainer: {
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    position: 'relative',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    paddingRight: 32,
  },
  cardArrow: {
    position: 'absolute',
    right: 16,
    top: '50%',
    marginTop: -12,
  },
});
