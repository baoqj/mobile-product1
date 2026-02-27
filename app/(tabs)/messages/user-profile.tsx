/**
 * 对方用户 Profile 页面 - 显示聊天对方的详细信息
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemeColor } from '@/components/Themed';
import { getUserById } from '@/src/services/api';

interface ProfileSection {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
}

interface UserData {
  id: string;
  name: string;
  avatar: string | null;
  role: 'recruiter' | 'candidate';
  company?: string;
  title?: string;
  email?: string;
}

export default function UserProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');

  // User data state
  const [user, setUser] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user data from API
  useEffect(() => {
    loadUserData();
  }, [userId]);

  const loadUserData = async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      console.log('🌐 [USER-PROFILE] Fetching user:', userId);
      const userData = await getUserById(userId);

      if (userData) {
        setUser({
          id: userData.id,
          name: userData.name || 'Unknown User',
          avatar: userData.avatar || userData.image || null,
          role: userData.role || 'candidate',
          company: userData.company?.name || userData.companyName,
          title: userData.title || userData.jobTitle,
          email: userData.email,
        });
        console.log('✅ [USER-PROFILE] Loaded:', userData.name);
      }
    } catch (error) {
      console.error('❌ [USER-PROFILE] Failed to load:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => router.back();

  // Profile sections based on user role
  const sections: ProfileSection[] = user ? [
    { id: 'company', icon: 'business-outline' as const, label: 'Company', value: user.company },
    { id: 'title', icon: 'briefcase-outline' as const, label: 'Title', value: user.title },
    ...(user.role === 'recruiter' ? [
      { id: 'jobs', icon: 'document-text-outline' as const, label: 'Posted Jobs', onPress: () => console.log('Go to jobs') },
    ] : [
      { id: 'resume', icon: 'videocam-outline' as const, label: 'Video Resume', onPress: () => console.log('Go to resume') },
      { id: 'positions', icon: 'search-outline' as const, label: 'Looking For', onPress: () => console.log('Go to positions') },
    ]),
    { id: 'feed', icon: 'newspaper-outline' as const, label: 'Moments', onPress: () => console.log('Go to moments') },
  ] : [];

  // Loading state
  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <View style={[styles.header, { paddingTop: insets.top + 10, backgroundColor: cardColor, borderBottomColor: borderColor }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: textColor }]}>Profile</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={primaryColor} />
          <Text style={[styles.loadingText, { color: mutedColor }]}>Loading...</Text>
        </View>
      </View>
    );
  }

  // User not found state
  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <View style={[styles.header, { paddingTop: insets.top + 10, backgroundColor: cardColor, borderBottomColor: borderColor }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: textColor }]}>Profile</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.centerContainer}>
          <Ionicons name="person-outline" size={64} color={mutedColor} />
          <Text style={[styles.errorText, { color: textColor }]}>User not found</Text>
          <TouchableOpacity
            style={[styles.goBackButton, { backgroundColor: primaryColor }]}
            onPress={handleBack}
          >
            <Text style={styles.goBackButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const displayRole = user.role === 'recruiter' ? 'Recruiter' : 'Candidate';

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10, backgroundColor: cardColor, borderBottomColor: borderColor }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Info Card */}
        <View style={[styles.userCard, { backgroundColor: cardColor }]}>
          <View style={[styles.avatar, { backgroundColor: primaryColor }]}>
            {user.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
            )}
          </View>
          <Text style={[styles.userName, { color: textColor }]}>{user.name}</Text>
          <Text style={[styles.userRole, { color: mutedColor }]}>{displayRole}</Text>
          {user.company && (
            <Text style={[styles.userCompany, { color: mutedColor }]}>{user.company}</Text>
          )}
        </View>

        {/* Profile Sections */}
        <View style={[styles.sectionsCard, { backgroundColor: cardColor }]}>
          {sections.map((section, index) => (
            <TouchableOpacity
              key={section.id}
              style={[
                styles.sectionItem,
                index < sections.length - 1 && { borderBottomWidth: 1, borderBottomColor: borderColor }
              ]}
              onPress={section.onPress}
              disabled={!section.onPress}
            >
              <View style={styles.sectionLeft}>
                <Ionicons name={section.icon} size={22} color={primaryColor} />
                <Text style={[styles.sectionLabel, { color: textColor }]}>{section.label}</Text>
              </View>
              {section.value ? (
                <Text style={[styles.sectionValue, { color: mutedColor }]}>{section.value}</Text>
              ) : section.onPress ? (
                <Ionicons name="chevron-forward" size={20} color={mutedColor} />
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 12,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
  },
  goBackButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  goBackButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1,
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 17, fontWeight: '600' },
  headerSpacer: { width: 32 },
  content: { flex: 1, padding: 16 },
  userCard: {
    alignItems: 'center', padding: 24, borderRadius: 16, marginBottom: 16,
  },
  avatar: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarImage: { width: 80, height: 80, borderRadius: 40 },
  avatarText: { fontSize: 32, fontWeight: '600', color: '#FFFFFF' },
  userName: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  userRole: { fontSize: 14, marginBottom: 2 },
  userCompany: { fontSize: 14 },
  sectionsCard: { borderRadius: 16, overflow: 'hidden' },
  sectionItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionLabel: { fontSize: 16 },
  sectionValue: { fontSize: 14 },
});

