import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from '@/src/i18n';
import { useAuthStore } from '@/src/store/auth-store';
import { useThemeColor } from '@/components/Themed';
import { AppHeader } from '@/components/AppHeader';
import { LoginPrompt } from '@/components/LoginPrompt';

export default function ProfileIndexScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuthStore();
  const logout = useAuthStore((state) => state.logout);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'cardAlt');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');

  // 如果未登录，显示登录提示
  if (!isAuthenticated || !user) {
    return (
      <View style={[styles.outerContainer, { backgroundColor }]}>
        <AppHeader />
        <LoginPrompt
          title={t('profile.loginRequired')}
          subtitle={t('profile.loginSubtitle')}
        />
      </View>
    );
  }

  // 根据用户角色定义菜单项
  const isRecruiter = user.role === 'recruiter';

  // Recruiter 菜单项
  const recruiterItems = [
    { key: 'companyProfile', label: t('profile.companyProfile'), route: '/(tabs)/profile/company-profile', icon: 'business' },
    { key: 'myAccount', label: t('profile.myAccount'), route: '/(tabs)/profile/my-account', icon: 'person' },
    { key: 'settings', label: t('profile.settings'), route: '/(tabs)/profile/settings', icon: 'settings' },
    { key: 'plans', label: t('profile.plans'), route: '/(tabs)/profile/plans', icon: 'card-membership' },
    { key: 'themeMode', label: t('profile.themeMode'), route: '/(tabs)/profile/theme-mode', icon: 'brightness-6' },
    { key: 'language', label: t('profile.language'), route: '/(tabs)/profile/language', icon: 'language' },
    { key: 'termsOfUse', label: t('profile.termsOfUse'), route: '/(tabs)/profile/terms-of-use', icon: 'description' },
    { key: 'confidentiality', label: t('profile.confidentiality'), route: '/(tabs)/profile/confidentiality', icon: 'privacy-tip' },
  ];

  // Candidate 菜单项
  const candidateItems = [
    { key: 'candidateProfile', label: t('profile.candidateProfile'), route: '/(tabs)/profile/candidate-profile', icon: 'account-circle' },
    { key: 'myAccount', label: t('profile.myAccount'), route: '/(tabs)/profile/my-account', icon: 'person' },
    { key: 'settings', label: t('profile.settings'), route: '/(tabs)/profile/settings', icon: 'settings' },
    { key: 'plans', label: t('profile.plans'), route: '/(tabs)/profile/plans', icon: 'card-membership' },
    { key: 'themeMode', label: t('profile.themeMode'), route: '/(tabs)/profile/theme-mode', icon: 'brightness-6' },
    { key: 'language', label: t('profile.language'), route: '/(tabs)/profile/language', icon: 'language' },
    { key: 'termsOfUse', label: t('profile.termsOfUse'), route: '/(tabs)/profile/terms-of-use', icon: 'description' },
    { key: 'confidentiality', label: t('profile.confidentiality'), route: '/(tabs)/profile/confidentiality', icon: 'privacy-tip' },
  ];

  // 根据角色选择菜单项
  const items = isRecruiter ? recruiterItems : candidateItems;

  return (
    <View style={[styles.outerContainer, { backgroundColor }]}>
      <AppHeader />

      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {items.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[styles.item, { backgroundColor: cardColor }]}
              activeOpacity={0.7}
              onPress={() => router.push(item.route as any)}
            >
              <View style={styles.itemLeft}>
                <MaterialIcons name={item.icon as any} size={24} color={mutedColor} />
                <Text style={[styles.itemLabel, { color: textColor }]}>{item.label}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={mutedColor} />
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity
          style={styles.logoutButton}
          activeOpacity={0.7}
          onPress={() => {
            logout();
            router.replace('/(tabs)/home');
          }}
        >
          <Text style={styles.logoutText}>{t('profile.logout')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 32,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemLabel: {
    fontSize: 16,
  },
  logoutButton: {
    marginTop: 8,
    backgroundColor: '#FF3B30',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

