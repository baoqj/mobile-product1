import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  Alert,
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
import { getApplicationById } from '@/src/services/application-api';
import { useAuthStore } from '@/src/store/auth-store';
import { useApplicationStore } from '@/src/store/application-store';
import { APPLICATION_STATUS_CONFIG, getStatusLabel, type ApplicationStatus } from '@/src/types/application';
import { getOrCreateDirectChannel, getStreamClient, isClientConnected } from '@/src/services/stream-chat';
import { useChatStore } from '@/src/store/chat-store';
import { API_BASE_URL } from '@/src/config/api';

const { width } = Dimensions.get('window');

/** Extract real full name from bio text, falls back to null */
function extractNameFromBio(bio?: string | null): string | null {
  if (!bio) return null;
  let cleaned = bio.trim().replace(/^\*\*(.+?)\*\*/, '$1');
  const match = cleaned.match(/^([A-Z][a-zA-ZÀ-ÿ'-]+(?:\s+[A-Z][a-zA-ZÀ-ÿ'-]+)+)\s+is\s+a\s+/);
  return match ? match[1].trim() : null;
}

/** Get best display name: bio-extracted > real name (with space) > title > fallback */
function getBestCandidateName(name?: string | null, title?: string | null, bio?: string | null): string {
  const bioName = extractNameFromBio(bio);
  if (bioName) return bioName;
  if (name && name.includes(' ')) return name;
  return title || name || 'Unknown';
}

export default function ApplicantDetailScreen() {
  const params = useLocalSearchParams<{ applicantId: string; offerId: string }>();
  const { applicantId, offerId } = params;
  const router = useRouter();
  const { t, language } = useTranslation();
  const { isDark } = useThemeStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const [applicant, setApplicant] = useState<any>(null);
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
  const { updateApplicationStatus, loadJobApplications } = useApplicationStore();
  const { setCurrentChannel } = useChatStore();
  const [isMessageLoading, setIsMessageLoading] = useState(false);
  const [isAddingFriend, setIsAddingFriend] = useState(false);

  // Load applicant data from API
  useEffect(() => {
    loadApplicantData();
  }, [applicantId]);

  const loadApplicantData = async () => {
    setIsLoading(true);
    try {
      console.log('🌐 [APPLICANT] Fetching from API:', applicantId);
      const application = await getApplicationById(applicantId, sessionToken || undefined);

      if (application) {
        // Extract profile data from profileSnapshot if available
        const profile = application.profileSnapshot || {};

        // Transform API response to display format
        // Format date and time
        const createdAt = new Date(application.createdAt);
        const appliedDate = createdAt.toLocaleDateString();
        const appliedTime = createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const applicantData = {
          id: application.id,
          userId: application.userId, // 保存用户ID用于跳转到Profile
          profileId: application.profileId,
          name: getBestCandidateName(profile.name, profile.title, profile.bio || application.coverLetter),
          avatar: profile.avatar || profile.avatarUrl || null,
          appliedDate,
          appliedTime,
          matchScore: profile.matchScore || Math.floor(Math.random() * 20) + 80,
          resumeVideoUrl: profile.videoUrl || profile.streamUid,
          thumbnailUrl: profile.thumbnailUrl,
          resumeText: profile.bio || application.coverLetter || 'No resume text available',
          viewCount: profile.viewCount || 0,
          viewDuration: profile.viewDuration || '0m 0s',
          skills: profile.skills || [],
          status: application.status,
          // 完整的 profile snapshot 用于详细展示
          experience: profile.experience || [],
          education: profile.education || [],
          languages: profile.languages || [],
          preferredLocation: profile.preferredLocation,
          preferredSalaryMin: profile.preferredSalaryMin,
          preferredSalaryMax: profile.preferredSalaryMax,
          preferredEmploymentType: profile.preferredEmploymentType,
        };
        console.log('✅ [APPLICANT] Loaded from API:', applicantData.name, 'userId:', applicantData.userId);
        setApplicant(applicantData);
      }
    } catch (error) {
      console.error('❌ [APPLICANT] Failed to load:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Get status config for display
  const statusConfig = applicant ? APPLICATION_STATUS_CONFIG[applicant.status as ApplicationStatus] : null;
  const statusColor = statusConfig?.color || '#999';
  const statusBgColor = statusConfig?.backgroundColor || '#F5F5F5';

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.centerContainer, { backgroundColor }]} edges={['top']}>
        <ActivityIndicator size="large" color={primaryColor} />
        <Text style={[styles.loadingText, { color: mutedColor }]}>Loading...</Text>
      </SafeAreaView>
    );
  }

  if (!applicant) {
    return (
      <SafeAreaView style={[styles.container, styles.centerContainer, { backgroundColor }]} edges={['top']}>
        <Ionicons name="person-outline" size={64} color={mutedColor} />
        <Text style={[styles.errorText, { color: textColor }]}>Applicant not found</Text>
        <TouchableOpacity
          style={[styles.backButtonStyle, { backgroundColor: primaryColor }]}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonLabel}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const handlePlayVideo = () => {
    if (isPlaying) {
      videoRef.current?.pauseAsync();
    } else {
      videoRef.current?.playAsync();
    }
    setIsPlaying(!isPlaying);
  };

  const handleStatusUpdate = (newStatus: ApplicationStatus) => {
    if (!applicantId) return;

    // Optimistic update - immediately change UI
    const previousStatus = applicant?.status;
    setApplicant((prev: any) => ({ ...prev, status: newStatus }));

    // Fire-and-forget: sync to backend in background
    (async () => {
      try {
        await updateApplicationStatus(applicantId, newStatus);
        // Silently refresh the job applications list
        if (offerId) {
          loadJobApplications(offerId);
        }
        console.log(`✅ [APPLICANT] Status updated to ${newStatus}`);
      } catch (error) {
        console.error('❌ [APPLICANT] Failed to update status:', error);
        // Rollback on failure
        setApplicant((prev: any) => ({ ...prev, status: previousStatus }));
      }
    })();
  };

  // Status button config: label, active color — colors match APPLICATION_STATUS_CONFIG
  const STATUS_BUTTONS: { status: ApplicationStatus; label: string; activeColor: string }[] = [
    { status: 'shortlisted', label: getStatusLabel('shortlisted', language), activeColor: '#FF9800' },   // orange-yellow
    { status: 'interviewed', label: getStatusLabel('interviewed', language), activeColor: '#00BCD4' },    // cyan
    { status: 'hired', label: getStatusLabel('hired', language), activeColor: '#4CAF50' },                // green
    { status: 'rejected', label: getStatusLabel('rejected', language), activeColor: '#F44336' },          // red
  ];

  const handleMessage = async () => {
    if (!applicant?.userId) {
      Alert.alert(t('common.error'), t('messages.userNotAvailable') || 'User not available');
      return;
    }

    // Check if Stream Chat client is connected
    if (!isClientConnected()) {
      Alert.alert(t('common.error'), t('messages.chatNotConnected') || 'Chat not connected');
      return;
    }

    setIsMessageLoading(true);
    try {
      // Create or get direct channel with the applicant
      const channel = await getOrCreateDirectChannel(
        applicant.userId,
        applicant.name || applicant.userName
      );

      // Set current channel and navigate to chat
      setCurrentChannel(channel);
      router.push(`/(tabs)/messages/${channel.cid}` as any);
    } catch (error) {
      console.error('Error creating direct channel:', error);
      Alert.alert(t('common.error'), t('messages.failedToCreateChat') || 'Failed to create chat');
    } finally {
      setIsMessageLoading(false);
    }
  };

  const handleAddFriend = async () => {
    if (!applicant?.userId) {
      Alert.alert(t('common.error'), t('contacts.userNotAvailable') || 'User not available');
      return;
    }

    setIsAddingFriend(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/contacts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          contactUserId: applicant.userId,
          nickname: applicant.name || applicant.userName,
          source: 'application',
        }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert(t('common.success'), t('contacts.addedSuccessfully') || 'Contact added successfully');
      } else if (response.status === 409) {
        Alert.alert(t('common.info'), t('contacts.alreadyExists') || 'Contact already exists');
      } else {
        throw new Error(data.error || 'Failed to add contact');
      }
    } catch (error) {
      console.error('Error adding friend:', error);
      Alert.alert(t('common.error'), t('contacts.failedToAdd') || 'Failed to add contact');
    } finally {
      setIsAddingFriend(false);
    }
  };

  const handleViewProfile = () => {
    // Navigate to applicant's profile page with userId from application
    if (applicant?.userId) {
      router.push(`/(tabs)/my-jobs/applicant-profile?userId=${applicant.userId}` as any);
    } else {
      Alert.alert('Info', 'Applicant profile is not available');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      {/* Back Button Header */}
      <View style={[styles.subHeader, { backgroundColor, borderBottomColor: borderColor }]}>
        <TouchableOpacity
          style={styles.backButtonRow}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={textColor} />
          <Text style={[styles.backButtonText, { color: textColor }]}>{t('common.back')}</Text>
        </TouchableOpacity>
        {/* Status Badge in Header */}
        <View style={[styles.headerStatusBadge, { backgroundColor: statusBgColor }]}>
          <Ionicons name={statusConfig?.icon as any || 'ellipse'} size={14} color={statusColor} />
          <Text style={[styles.headerStatusText, { color: statusColor }]}>
            {getStatusLabel(applicant.status, language)}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Resume Video Section */}
        {applicant.resumeVideoUrl && (
          <View style={styles.videoSection}>
            <Video
              ref={videoRef}
              source={{ uri: applicant.resumeVideoUrl }}
              style={styles.video}
              resizeMode={ResizeMode.CONTAIN}
              isLooping
              shouldPlay={isPlaying}
              isMuted={isMuted}
              useNativeControls={false}
            />

            {/* Video Controls Overlay */}
            <TouchableOpacity
              style={styles.videoTapOverlay}
              activeOpacity={1}
              onPress={handlePlayVideo}
            >
              {!isPlaying && (
                <View style={styles.playButtonLarge}>
                  <Ionicons name="play" size={50} color="white" />
                </View>
              )}

              {/* Mute Button */}
              <TouchableOpacity
                style={styles.muteBtn}
                onPress={(e: any) => { e?.stopPropagation?.(); toggleMute(); }}
                activeOpacity={0.8}
              >
                <View style={styles.muteBtnContainer}>
                  <Ionicons
                    name={isMuted ? "volume-mute" : "volume-high"}
                    size={20}
                    color="#fff"
                  />
                </View>
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        )}

        {/* Applicant Header */}
        <View style={[styles.header, { backgroundColor: cardColor }]}>
          {/* Avatar - Click to view profile */}
          <TouchableOpacity onPress={handleViewProfile} activeOpacity={0.7}>
            {applicant.avatar ? (
              <Image source={{ uri: applicant.avatar }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Ionicons name="person" size={28} color={mutedColor} />
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={[styles.name, { color: textColor }]}>{applicant.name}</Text>
            <Text style={[styles.appliedDate, { color: mutedColor }]}>
              {t('applicants.appliedDate')}: {applicant.appliedDate} {applicant.appliedTime}
            </Text>
          </View>
          <View style={styles.matchScoreContainer}>
            <Text style={[styles.matchScore, { color: primaryColor }]}>{applicant.matchScore}%</Text>
            <Text style={[styles.matchLabel, { color: mutedColor }]}>
              {t('applicants.matchScore')}
            </Text>
          </View>
        </View>

        {/* About / Bio */}
        {applicant.resumeText && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>About</Text>
            <Text style={[styles.sectionContent, { color: textColor }]}>{applicant.resumeText}</Text>
          </View>
        )}

        {/* Skills */}
        {applicant.skills && applicant.skills.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Skills</Text>
            <View style={styles.skillsContainer}>
              {applicant.skills.map((skill: string, index: number) => (
                <View key={index} style={[styles.skillTag, { backgroundColor: isDark ? '#333' : '#E8F4FD' }]}>
                  <Text style={[styles.skillText, { color: primaryColor }]}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Experience */}
        {applicant.experience && applicant.experience.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Experience</Text>
            {applicant.experience.map((exp: any, index: number) => (
              <View key={index} style={styles.experienceItem}>
                <Text style={[styles.experienceTitle, { color: textColor }]}>{exp.position}</Text>
                <Text style={[styles.experienceCompany, { color: mutedColor }]}>{exp.company}</Text>
                <Text style={[styles.experienceDate, { color: mutedColor }]}>
                  {exp.startDate} - {exp.endDate || 'Present'}
                </Text>
                {exp.description && (
                  <Text style={[styles.experienceDescription, { color: textColor }]}>{exp.description}</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Education */}
        {applicant.education && applicant.education.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Education</Text>
            {applicant.education.map((edu: any, index: number) => (
              <View key={index} style={styles.educationItem}>
                <Text style={[styles.educationDegree, { color: textColor }]}>{edu.degree} in {edu.field}</Text>
                <Text style={[styles.educationSchool, { color: mutedColor }]}>{edu.institution}</Text>
                <Text style={[styles.educationDate, { color: mutedColor }]}>
                  {edu.startDate} - {edu.endDate || 'Present'}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Languages */}
        {applicant.languages && applicant.languages.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Languages</Text>
            <View style={styles.languagesContainer}>
              {applicant.languages.map((lang: any, index: number) => (
                <View key={index} style={styles.languageItem}>
                  <Text style={[styles.languageName, { color: textColor }]}>{lang.language}</Text>
                  <Text style={[styles.languageLevel, { color: mutedColor }]}>{lang.proficiency}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Preferences */}
        {(applicant.preferredLocation || applicant.preferredEmploymentType) && (
          <View style={[styles.section, { backgroundColor: cardColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Preferences</Text>
            {applicant.preferredLocation && (
              <View style={styles.preferenceRow}>
                <Ionicons name="location-outline" size={16} color={mutedColor} />
                <Text style={[styles.preferenceText, { color: textColor }]}>{applicant.preferredLocation}</Text>
              </View>
            )}
            {applicant.preferredEmploymentType && (
              <View style={styles.preferenceRow}>
                <Ionicons name="briefcase-outline" size={16} color={mutedColor} />
                <Text style={[styles.preferenceText, { color: textColor }]}>{applicant.preferredEmploymentType}</Text>
              </View>
            )}
            {(applicant.preferredSalaryMin || applicant.preferredSalaryMax) && (
              <View style={styles.preferenceRow}>
                <Ionicons name="cash-outline" size={16} color={mutedColor} />
                <Text style={[styles.preferenceText, { color: textColor }]}>
                  ${applicant.preferredSalaryMin?.toLocaleString() || '0'} - ${applicant.preferredSalaryMax?.toLocaleString() || 'N/A'}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Bottom Spacing for Action Buttons */}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Action Buttons */}
      <View style={[styles.actionButtonsContainer, { backgroundColor }]}>
        {/* 4 Status Toggle Buttons - always visible */}
        {applicant.status !== 'withdrawn' && (
          <View style={styles.statusButtonsRow}>
            {STATUS_BUTTONS.map(({ status, label, activeColor }) => {
              const isActive = applicant.status === status;
              return (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.statusToggleButton,
                    isActive
                      ? { backgroundColor: activeColor, borderColor: activeColor }
                      : { backgroundColor: '#FFFFFF', borderColor: '#D0D0D0' },
                  ]}
                  onPress={() => !isActive && handleStatusUpdate(status)}
                  disabled={isActive}
                  activeOpacity={isActive ? 1 : 0.7}
                >
                  <Text
                    style={[
                      styles.statusToggleText,
                      { color: isActive ? '#FFFFFF' : '#666666' },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Communication Buttons - always show */}
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.messageButton, isMessageLoading && styles.buttonDisabled]}
            onPress={handleMessage}
            disabled={isMessageLoading}
          >
            {isMessageLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="chatbubble-outline" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>{t('applicants.message')}</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.addFriendButton, isAddingFriend && styles.buttonDisabled]}
            onPress={handleAddFriend}
            disabled={isAddingFriend}
          >
            {isAddingFriend ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="person-add-outline" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>{t('applicants.addFriend')}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  headerStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  headerStatusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 12,
  },
  scrollView: {
    flex: 1,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
  },
  backButtonStyle: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  backButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  videoSection: {
    width: width,
    height: 300,
    backgroundColor: '#000',
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  videoTapOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  muteBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  muteBtnContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  avatarPlaceholder: {
    backgroundColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  appliedDate: {
    fontSize: 13,
  },
  viewProfileHint: {
    fontSize: 12,
    marginTop: 4,
  },
  matchScoreContainer: {
    alignItems: 'center',
  },
  matchScore: {
    fontSize: 28,
    fontWeight: '700',
  },
  matchLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  statsSection: {
    flexDirection: 'row',
    padding: 16,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E5E5E5',
    marginHorizontal: 16,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    padding: 16,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionContent: {
    fontSize: 15,
    lineHeight: 24,
  },
  resumeText: {
    fontSize: 15,
    lineHeight: 24,
  },
  // Skills styles
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  skillText: {
    fontSize: 13,
    fontWeight: '500',
  },
  // Experience styles
  experienceItem: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  experienceTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  experienceCompany: {
    fontSize: 14,
    marginBottom: 2,
  },
  experienceDate: {
    fontSize: 13,
    marginBottom: 4,
  },
  experienceDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  // Education styles
  educationItem: {
    marginBottom: 12,
  },
  educationDegree: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  educationSchool: {
    fontSize: 14,
    marginBottom: 2,
  },
  educationDate: {
    fontSize: 13,
  },
  // Languages styles
  languagesContainer: {
    gap: 8,
  },
  languageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  languageName: {
    fontSize: 15,
    fontWeight: '500',
  },
  languageLevel: {
    fontSize: 14,
  },
  // Preferences styles
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  preferenceText: {
    fontSize: 15,
  },
  actionButtonsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  statusButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statusToggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    gap: 4,
  },
  statusToggleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  messageButton: {
    backgroundColor: '#2196F3',
  },
  addFriendButton: {
    backgroundColor: '#FF9800',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

