import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { useThemeStore } from '@/src/store/theme-store';
import { useTranslation } from '@/src/i18n';
import { useVideoStore } from '@/src/store/video-store';
import { useAuthStore } from '@/src/store/auth-store';
import { getCandidateProfiles, getUserById } from '@/src/services/api';

const { width } = Dimensions.get('window');

export default function ApplicantProfileScreen() {
  const params = useLocalSearchParams<{ userId: string }>();
  const { userId } = params;
  const router = useRouter();
  const { t } = useTranslation();
  const { isDark } = useThemeStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const videoRef = useRef<Video>(null);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const cardColor = useThemeColor({}, 'card');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = isDark ? '#333' : '#E5E5E5';

  const { isMuted, toggleMute } = useVideoStore();
  const { sessionToken } = useAuthStore();

  useEffect(() => {
    loadProfile();
  }, [userId]);

  const loadProfile = async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      console.log('🌐 [PROFILE] Fetching profiles for user:', userId);

      // Fetch both user info and candidate profiles in parallel
      const [userData, profiles] = await Promise.all([
        getUserById(userId, sessionToken || undefined).catch(() => null),
        getCandidateProfiles(userId, sessionToken || undefined),
      ]);

      if (profiles && profiles.length > 0) {
        // Get the default profile or first one
        const defaultProfile = profiles.find((p: any) => p.isDefault) || profiles[0];
        console.log('✅ [PROFILE] Loaded:', defaultProfile.title);

        // Merge user avatar into profile data
        // Priority: profile.imageUrl > user.image > user.avatar
        const avatarUrl = defaultProfile.imageUrl || userData?.image || userData?.avatar;
        setProfile({
          ...defaultProfile,
          avatarUrl,
          userName: userData?.name || defaultProfile.title,
        });
      }
    } catch (error) {
      console.error('❌ [PROFILE] Failed to load:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayVideo = () => {
    if (isPlaying) {
      videoRef.current?.pauseAsync();
    } else {
      videoRef.current?.playAsync();
    }
    setIsPlaying(!isPlaying);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.centerContainer, { backgroundColor }]} edges={['top']}>
        <ActivityIndicator size="large" color={primaryColor} />
        <Text style={[styles.loadingText, { color: mutedColor }]}>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={[styles.container, styles.centerContainer, { backgroundColor }]} edges={['top']}>
        <Ionicons name="person-outline" size={64} color={mutedColor} />
        <Text style={[styles.errorText, { color: textColor }]}>Profile not found</Text>
        <TouchableOpacity
          style={[styles.backButtonStyle, { backgroundColor: primaryColor }]}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonLabel}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.subHeader, { backgroundColor, borderBottomColor: borderColor }]}>
        <TouchableOpacity style={styles.backButtonRow} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={textColor} />
          <Text style={[styles.backButtonText, { color: textColor }]}>{t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]} numberOfLines={1}>
          {profile.title || 'Candidate Profile'}
        </Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Video */}
        {profile.videoUrl && (
          <View style={styles.videoSection}>
            <Video
              ref={videoRef}
              source={{ uri: profile.videoUrl }}
              style={styles.video}
              resizeMode={ResizeMode.CONTAIN}
              isLooping
              shouldPlay={isPlaying}
              isMuted={isMuted}
              useNativeControls={false}
            />
            <TouchableOpacity style={styles.videoTapOverlay} activeOpacity={1} onPress={handlePlayVideo}>
              {!isPlaying && (
                <View style={styles.playButtonLarge}>
                  <Ionicons name="play" size={50} color="white" />
                </View>
              )}
              <TouchableOpacity
                style={styles.muteBtn}
                onPress={(e: any) => { e?.stopPropagation?.(); toggleMute(); }}
                activeOpacity={0.8}
              >
                <View style={styles.muteBtnContainer}>
                  <Ionicons name={isMuted ? "volume-mute" : "volume-high"} size={20} color="#fff" />
                </View>
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        )}

        {/* Profile Header */}
        <View style={[styles.profileHeader, { backgroundColor: cardColor }]}>
          {profile.avatarUrl ? (
            <Image source={{ uri: profile.avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Ionicons name="person" size={40} color={mutedColor} />
            </View>
          )}
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: textColor }]}>{profile.name || profile.title}</Text>
            {profile.preferredLocation && (
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color={mutedColor} />
                <Text style={[styles.locationText, { color: mutedColor }]}>{profile.preferredLocation}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Summary/Bio */}
        {profile.summary && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>About</Text>
            <Text style={[styles.sectionContent, { color: mutedColor }]}>{profile.summary}</Text>
          </View>
        )}

        {/* Skills */}
        {profile.skills && profile.skills.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Skills</Text>
            <View style={styles.skillsContainer}>
              {profile.skills.map((skill: string, index: number) => (
                <View key={index} style={[styles.skillTag, { backgroundColor: primaryColor + '20' }]}>
                  <Text style={[styles.skillText, { color: primaryColor }]}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Experience */}
        {profile.experience && profile.experience.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Experience</Text>
            {profile.experience.map((exp: any, index: number) => (
              <View key={index} style={styles.experienceItem}>
                <View style={styles.expHeader}>
                  <Ionicons name="briefcase-outline" size={18} color={primaryColor} />
                  <Text style={[styles.expTitle, { color: textColor }]}>{exp.position || exp.title}</Text>
                </View>
                <Text style={[styles.expCompany, { color: mutedColor }]}>{exp.company}</Text>
                {exp.duration && <Text style={[styles.expDuration, { color: mutedColor }]}>{exp.duration}</Text>}
                {exp.description && <Text style={[styles.expDesc, { color: mutedColor }]}>{exp.description}</Text>}
              </View>
            ))}
          </View>
        )}

        {/* Education */}
        {profile.education && profile.education.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Education</Text>
            {profile.education.map((edu: any, index: number) => (
              <View key={index} style={styles.educationItem}>
                <View style={styles.eduHeader}>
                  <Ionicons name="school-outline" size={18} color={primaryColor} />
                  <Text style={[styles.eduDegree, { color: textColor }]}>{edu.degree || edu.diploma}</Text>
                </View>
                <Text style={[styles.eduSchool, { color: mutedColor }]}>{edu.school || edu.institution}</Text>
                {edu.field && <Text style={[styles.eduField, { color: mutedColor }]}>{edu.field}</Text>}
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { justifyContent: 'center', alignItems: 'center', gap: 16 },
  loadingText: { fontSize: 16, marginTop: 12 },
  errorText: { fontSize: 18, fontWeight: '600', textAlign: 'center', marginTop: 12 },
  backButtonStyle: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8, marginTop: 16 },
  backButtonLabel: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  subHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  backButtonRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backButtonText: { fontSize: 16, fontWeight: '500' },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '600', textAlign: 'center', marginRight: 60 },
  scrollView: { flex: 1 },
  videoSection: { width, height: 300, backgroundColor: '#000', position: 'relative' },
  video: { width: '100%', height: '100%' },
  videoTapOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  playButtonLarge: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  muteBtn: { position: 'absolute', bottom: 16, right: 16 },
  muteBtnContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  profileHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, marginTop: 8, marginHorizontal: 16, borderRadius: 12 },
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarPlaceholder: { backgroundColor: '#E5E5E5', justifyContent: 'center', alignItems: 'center' },
  profileInfo: { flex: 1, marginLeft: 16 },
  profileName: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationText: { fontSize: 14 },
  section: { marginTop: 8, marginHorizontal: 16, padding: 16, borderRadius: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  sectionContent: { fontSize: 14, lineHeight: 22 },
  skillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillTag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  skillText: { fontSize: 13, fontWeight: '500' },
  experienceItem: { marginBottom: 16 },
  expHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  expTitle: { fontSize: 15, fontWeight: '600' },
  expCompany: { fontSize: 14, marginLeft: 26 },
  expDuration: { fontSize: 13, marginLeft: 26, marginTop: 2 },
  expDesc: { fontSize: 13, marginLeft: 26, marginTop: 4, lineHeight: 20 },
  educationItem: { marginBottom: 12 },
  eduHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  eduDegree: { fontSize: 15, fontWeight: '600' },
  eduSchool: { fontSize: 14, marginLeft: 26 },
  eduField: { fontSize: 13, marginLeft: 26, marginTop: 2 },
});

