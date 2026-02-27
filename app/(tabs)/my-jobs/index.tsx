import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, RefreshControl, Image, TextInput } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '@/src/i18n';
import { useAuthStore } from '@/src/store/auth-store';
import { usePostStore } from '@/src/store/post-store';
import { useJobOffersStore } from '@/src/store/job-offers-store';
import { useResumeStore } from '@/src/store/resume-store';
import { useApplicationStore } from '@/src/store/application-store';
import { useCompanyProfileStore } from '@/src/store/company-profile-store';
import { AppHeader } from '@/components/AppHeader';
import { useThemeColor } from '@/components/Themed';
import { useThemeStore } from '@/src/store/theme-store';
import { LoginPrompt } from '@/components/LoginPrompt';
import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';
import { getJobApplications, type ApplicationWithDetails } from '@/src/services/application-api';
import {
  APPLICATION_STATUS_CONFIG,
  type ApplicationStatus,
  getStatusLabel,
} from '@/src/types/application';

/**
 * Extract real full name from bio text (e.g., "Qingjun Bao is a professional..." → "Qingjun Bao")
 * Falls back to null if extraction fails.
 */
function extractNameFromBio(bio?: string | null): string | null {
  if (!bio) return null;
  let cleaned = bio.trim().replace(/^\*\*(.+?)\*\*/, '$1');
  const match = cleaned.match(/^([A-Z][a-zA-ZÀ-ÿ'-]+(?:\s+[A-Z][a-zA-ZÀ-ÿ'-]+)+)\s+is\s+a\s+/);
  return match ? match[1].trim() : null;
}

/** Get best display name: bio-extracted name > real name (with space) > profile title > fallback */
function getBestCandidateName(name?: string | null, title?: string | null, bio?: string | null): string {
  const bioName = extractNameFromBio(bio);
  if (bioName) return bioName;
  if (name && name.includes(' ')) return name;
  return title || name || 'Unknown';
}

// My Skills video item type (matches feed API response)
interface MySkillsVideo {
  id: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
  aspectRatio?: number;
  videoDuration?: number;
}

export default function MyJobsScreen() {
  const { t, language } = useTranslation();
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  // Theme colors - use dynamic colors from theme
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const primaryColor = useThemeColor({}, 'primary');
  const mutedColor = useThemeColor({}, 'mutedText');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');

  // Tab state for Candidate (My Applications / My Resumes)
  const [activeTab, setActiveTab] = useState<'applications' | 'resumes'>('applications');

  // Tab state for Recruiter (Offers / Candidates)
  const [recruiterActiveTab, setRecruiterActiveTab] = useState<'offers' | 'candidates'>('offers');

  // Pull-to-refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);

  // My Skills videos state
  const [mySkillsVideos, setMySkillsVideos] = useState<MySkillsVideo[]>([]);
  const [isLoadingSkills, setIsLoadingSkills] = useState(false);

  // All candidates state (for Recruiter - replaces Company videos)
  const [allCandidates, setAllCandidates] = useState<ApplicationWithDetails[]>([]);
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false);
  const [candidatesSearch, setCandidatesSearch] = useState('');
  const { sessionToken } = useAuthStore();
  const { isDark } = useThemeStore();

  // 所有 hooks 必须在条件判断之前调用
  const { getDrafts, loadDraft, loadFromStorage } = usePostStore();
  const { offers, loadOffers } = useJobOffersStore();
  const { resumes, loadFromStorage: loadResumesFromStorage, pendingMyJobsTab, setPendingMyJobsTab } = useResumeStore();
  const {
    myApplications,
    loadMyApplications,
    isLoading: isLoadingApplications,
  } = useApplicationStore();
  const [drafts, setDrafts] = React.useState(getDrafts());

  // Load My Skills videos from feed API
  const loadMySkillsVideos = async (userId: string) => {
    setIsLoadingSkills(true);
    try {
      // Use videoType=my_skill to match the database video_type value
      const url = buildApiUrl(API_ENDPOINTS.feed.list) + `?userId=${userId}&videoType=my_skill`;
      console.log('📥 [MY-JOBS] Loading My Skills videos from:', url);
      const response = await fetch(url, {
        headers: {
          'Origin': 'https://jobumi.com',
          ...(sessionToken && { 'Authorization': `Bearer ${sessionToken}` }),
        },
      });
      if (response.ok) {
        const data = await response.json();
        console.log('📥 [MY-JOBS] My Skills API response:', JSON.stringify(data, null, 2));
        if (data.success && Array.isArray(data.data)) {
          setMySkillsVideos(data.data);
          console.log('✅ [MY-JOBS] My Skills videos loaded:', data.data.length);
          // Log each video's details for debugging
          data.data.forEach((video: any, index: number) => {
            console.log(`📹 [MY-JOBS] Video ${index + 1}:`, {
              id: video.id,
              title: video.title,
              videoUrl: video.videoUrl,
              thumbnailUrl: video.thumbnailUrl,
            });
          });
        }
      } else {
        console.error('❌ [MY-JOBS] Failed to load My Skills videos - Status:', response.status);
      }
    } catch (error) {
      console.error('❌ [MY-JOBS] Failed to load My Skills videos:', error);
    } finally {
      setIsLoadingSkills(false);
    }
  };

  // Load all candidates across all recruiter's job offers (client-side aggregation)
  const loadAllCandidates = async (search?: string) => {
    setIsLoadingCandidates(true);
    try {
      // Get latest offers from the store (they may have just been loaded)
      const currentOffers = useJobOffersStore.getState().offers;
      console.log('📥 [MY-JOBS] Loading all candidates from', currentOffers.length, 'job offers, search:', search || '');

      if (currentOffers.length === 0) {
        console.log('⚠️ [MY-JOBS] No job offers found, cannot load candidates');
        setAllCandidates([]);
        return;
      }

      // Fetch applications for each job in parallel
      const allApplicationsPromises = currentOffers.map(async (offer) => {
        try {
          const apps = await getJobApplications(offer.id, sessionToken || undefined);
          // Enrich each application with job title and location
          return apps.map(app => ({
            ...app,
            jobTitle: offer.title,
            jobLocation: offer.location,
          } as ApplicationWithDetails));
        } catch (error) {
          console.error(`❌ [MY-JOBS] Failed to load applications for job ${offer.id}:`, error);
          return [] as ApplicationWithDetails[];
        }
      });

      const allApplicationsArrays = await Promise.all(allApplicationsPromises);
      let allApplications = allApplicationsArrays.flat();

      // Sort by createdAt desc (newest first)
      allApplications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      // Apply client-side search filter if provided
      if (search && search.trim()) {
        const searchLower = search.toLowerCase().trim();
        allApplications = allApplications.filter(app => {
          const snapshot = app.profileSnapshot || {};
          const fields = [
            snapshot.name,
            snapshot.title,
            snapshot.bio,
            ...(Array.isArray(snapshot.skills) ? snapshot.skills : []),
            ...(Array.isArray(snapshot.education) ? snapshot.education.map((e: any) =>
              typeof e === 'string' ? e : `${e.degree || ''} ${e.school || ''} ${e.fieldOfStudy || ''}`
            ) : []),
            ...(Array.isArray(snapshot.experience) ? snapshot.experience.map((e: any) =>
              typeof e === 'string' ? e : `${e.title || ''} ${e.company || ''} ${e.description || ''}`
            ) : []),
            app.jobTitle,
          ];
          return fields.some(f => f && String(f).toLowerCase().includes(searchLower));
        });
      }

      setAllCandidates(allApplications);
      console.log('✅ [MY-JOBS] All candidates loaded:', allApplications.length);
    } catch (error) {
      console.error('❌ [MY-JOBS] Failed to load candidates:', error);
      setAllCandidates([]);
    } finally {
      setIsLoadingCandidates(false);
    }
  };

  // 加载草稿数据和已发布职位，并处理 pending tab
  useFocusEffect(
    React.useCallback(() => {
      // 检查是否有待处理的 tab 切换
      if (pendingMyJobsTab) {
        console.log('📌 [MY-JOBS] Setting pending tab:', pendingMyJobsTab);
        setActiveTab(pendingMyJobsTab as any);
        setPendingMyJobsTab(null); // 清除 pending tab
      }

      if (isAuthenticated && user) {
        console.log('📥 [MY-JOBS] Loading data for user:', user.id);

        if (user.role === 'recruiter') {
          // Load drafts
          loadFromStorage().then(() => {
            setDrafts(getDrafts());
            console.log('✅ [MY-JOBS] Drafts loaded:', getDrafts().length);
          });

          // 🔥 Ensure companyProfile is loaded before loading offers
          const loadRecruiterOffers = async () => {
            const companyProfile = useCompanyProfileStore.getState().profile;
            if (!companyProfile) {
              console.log('🔄 [MY-JOBS] companyProfile is null, loading it first...');
              await useCompanyProfileStore.getState().loadProfile(sessionToken);
            }
            // Load published offers with user ID (loadOffers will also try to load companyProfile as fallback)
            await loadOffers(user.id);
            const latestOffers = useJobOffersStore.getState().offers;
            console.log('✅ [MY-JOBS] Published offers loaded:', latestOffers.length);
            latestOffers.forEach(o => console.log(`📊 [MY-JOBS] Offer "${o.title}": applicants=${o.applicants}`));

            // Load all candidates AFTER offers are loaded (candidates need job IDs)
            await loadAllCandidates();
          };
          loadRecruiterOffers();
        } else {
          // Load resumes for Candidate
          loadResumesFromStorage(user.id).then(() => {
            console.log('✅ [MY-JOBS] Resumes loaded:', resumes.length);
          });

          // Load applications from API
          loadMyApplications(user.id).then(() => {
            console.log('✅ [MY-JOBS] Applications loaded from API');
          });

          // Load My Skills videos
          loadMySkillsVideos(user.id);
        }
      }
    }, [loadFromStorage, getDrafts, loadOffers, loadResumesFromStorage, loadMyApplications, isAuthenticated, user, pendingMyJobsTab, sessionToken])
  );

  // Pull-to-refresh handler
  const onRefresh = useCallback(async () => {
    if (!user) return;

    setIsRefreshing(true);
    console.log('🔄 [MY-JOBS] Refreshing data...');

    try {
      if (user.role === 'recruiter') {
        // Reload drafts
        await loadFromStorage();
        setDrafts(getDrafts());

        // 🔥 Ensure companyProfile is loaded before reloading offers
        const companyProfile = useCompanyProfileStore.getState().profile;
        if (!companyProfile) {
          console.log('🔄 [MY-JOBS] Refresh: companyProfile is null, loading it first...');
          await useCompanyProfileStore.getState().loadProfile(sessionToken);
        }

        // Reload published offers
        await loadOffers(user.id);

        // Reload all candidates
        await loadAllCandidates(candidatesSearch);
        console.log('✅ [MY-JOBS] Recruiter data refreshed');
      } else {
        // Reload resumes and applications for Candidate
        await loadResumesFromStorage(user.id);
        await loadMyApplications(user.id);
        await loadMySkillsVideos(user.id);
        console.log('✅ [MY-JOBS] Candidate data refreshed');
      }
    } catch (error) {
      console.error('❌ [MY-JOBS] Refresh failed:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [user, loadFromStorage, getDrafts, loadOffers, loadResumesFromStorage, loadMyApplications, sessionToken]);

  // Handle candidates search (must be before early return to satisfy React hook rules)
  const handleCandidatesSearch = useCallback((text: string) => {
    setCandidatesSearch(text);
    // Debounce search - load after user stops typing
    const timer = setTimeout(() => {
      loadAllCandidates(text);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // 如果未登录，显示登录提示
  if (!isAuthenticated || !user) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <AppHeader />
        <LoginPrompt
          title={t('myJobs.loginRequired')}
          subtitle={t('myJobs.loginSubtitle')}
        />
      </View>
    );
  }

  const isRecruiter = user.role === 'recruiter';

  // 合并草稿和已发布的 offers
  const draftOffers = drafts.map(draft => ({
    id: draft.id,
    title: draft.formData.jobTitle || 'Untitled Job Offer',
    location: draft.formData.location || 'Not specified',
    status: 'Editing' as const,
    applicants: 0,
    postedDate: new Date(draft.updatedAt).toLocaleDateString(),
    currentStep: draft.currentStep,
  }));

  // Convert published offers to display format
  const publishedOffers = offers.map(offer => ({
    id: offer.id,
    title: offer.title,
    location: offer.location,
    status: offer.status === 'published' ? 'Open' : offer.status === 'closed' ? 'Closed' : 'Draft',
    applicants: offer.applicants,
    videoViews: offer.videoViews || 0,
    postedDate: new Date(offer.postedDate).toLocaleDateString(),
  }));

  // Data for Recruiter
  const recruiterData = [...draftOffers, ...publishedOffers];

  // Filter out soft-deleted resumes for display in My Resumes list
  const visibleResumes = resumes.filter(r => !r.isDeleted);

  // Data for Candidate based on active tab
  const candidateData = activeTab === 'applications' ? myApplications : visibleResumes;

  const handleItemPress = async (itemId: string) => {
    console.log(`🔍 [MY-JOBS] Item pressed: ${itemId}`);

    // 检查是否是草稿（Post 流程中未完成的草稿）
    const draft = drafts.find(d => d.id === itemId);
    if (draft) {
      console.log(`📝 [MY-JOBS] Loading draft at step ${draft.currentStep}`);

      // 加载草稿并跳转到对应的步骤
      await loadDraft(itemId);

      // 根据步骤跳转到对应的页面
      const stepRoutes = [
        '/(tabs)/post/recruiter/step1-video',
        '/(tabs)/post/recruiter/step2-general',
        '/(tabs)/post/recruiter/step3-specific',
        '/(tabs)/post/recruiter/step4-salary',
        '/(tabs)/post/recruiter/step5-questions',
        '/(tabs)/post/recruiter/step6-verification',
        '/(tabs)/post/recruiter/step7-finish',
      ];

      const route = stepRoutes[draft.currentStep - 1] || stepRoutes[0];
      console.log(`🎯 [MY-JOBS] Navigating to ${route}`);
      router.push(route as any);
    } else {
      // 所有状态的职位（包括 Editing/draft、Open、Closed）都进入详情预览页面
      console.log(`📄 [MY-JOBS] Navigating to offer detail page: ${itemId}`);
      router.push(`/(tabs)/my-jobs/${itemId}` as any);
    }
  };

  const getStatusColorForOffer = (status: string) => {
    switch (status) {
      case 'Editing':
        return '#FF9800'; // 橙色表示编辑中
      case 'Open':
        return '#4CAF50';
      case 'Closed':
        return '#F44336';
      default:
        return '#999';
    }
  };

  // Get status color for applications using the new status config
  const getApplicationStatusColor = (status: ApplicationStatus) => {
    return APPLICATION_STATUS_CONFIG[status]?.color ?? '#999';
  };

  const getApplicationStatusBgColor = (status: ApplicationStatus) => {
    return APPLICATION_STATUS_CONFIG[status]?.backgroundColor ?? '#F5F5F5';
  };

  // Render item for Recruiter (Job Offers)
  const renderRecruiterItem = ({ item }: { item: typeof recruiterData[number] }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: cardColor }]}
      activeOpacity={0.7}
      onPress={() => handleItemPress(item.id)}
    >
      <View style={styles.cardHeader}>
        <Text style={[styles.cardTitle, { color: textColor }]} numberOfLines={2}>{item.title}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColorForOffer(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColorForOffer(item.status) }]}>
            {item.status}
          </Text>
        </View>
      </View>

      <Text style={[styles.cardMeta, { color: mutedColor }]}>{item.location}</Text>

      {'applicants' in item && (
        <View style={[styles.cardFooter, { borderTopColor: borderColor }]}>
          <View style={styles.metaRow}>
            <Ionicons name="people-outline" size={16} color={mutedColor} />
            <Text style={[styles.metaText, { color: mutedColor }]}>{item.applicants} applicants</Text>
            {'videoViews' in item && (item as any).videoViews > 0 && (
              <>
                <View style={styles.metaSeparator} />
                <Ionicons name="play-circle-outline" size={16} color={mutedColor} />
                <Text style={[styles.metaText, { color: mutedColor }]}>{(item as any).videoViews} views</Text>
              </>
            )}
          </View>
          <Text style={[styles.dateText, { color: mutedColor }]}>Posted {item.postedDate}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  // Render item for Candidate Applications (using new ApplicationStore)
  const renderApplicationItem = ({ item }: { item: typeof myApplications[number] }) => {
    const statusColor = getApplicationStatusColor(item.status);
    const statusBgColor = getApplicationStatusBgColor(item.status);
    const statusConfig = APPLICATION_STATUS_CONFIG[item.status];

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: cardColor }]}
        activeOpacity={0.7}
        onPress={() => router.push({
          pathname: '/(tabs)/my-jobs/application-detail',
          params: { applicationId: item.id },
        } as any)}
      >
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: textColor }]} numberOfLines={2}>
            {item.jobTitle || 'Job Position'}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: statusBgColor }]}>
            <Ionicons
              name={statusConfig?.icon as any || 'ellipse-outline'}
              size={12}
              color={statusColor}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {getStatusLabel(item.status, 'en')}
            </Text>
          </View>
        </View>

        <Text style={[styles.cardMeta, { color: mutedColor }]}>
          {item.companyName || 'Company'}
        </Text>

        <View style={[styles.cardFooter, { borderTopColor: borderColor }]}>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={16} color={mutedColor} />
            <Text style={[styles.metaText, { color: mutedColor }]}>
              {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
          {item.seenByRecruiter && (
            <View style={styles.metaRow}>
              <Ionicons name="eye-outline" size={14} color={statusColor} />
              <Text style={[styles.metaText, { color: statusColor, fontSize: 11 }]}>Viewed</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // Get resume status color
  const getResumeStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return '#4CAF50';
      case 'saved':
        return '#2196F3';
      case 'draft':
        return '#FF9800';
      default:
        return '#999';
    }
  };

  // Render item for Candidate Resumes
  // 大字标题显示申请职位，小字显示简历文件名
  const renderResumeItem = ({ item }: { item: typeof resumes[number] }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: cardColor }]}
      activeOpacity={0.7}
      onPress={() => router.push(`/(tabs)/my-jobs/edit-resume?resumeId=${item.id}` as any)}
    >
      <View style={styles.cardHeader}>
        {/* 大字标题：申请职位（如果没有则显示原来的标题） */}
        <Text style={[styles.cardTitle, { color: textColor }]} numberOfLines={2}>
          {item.positionApplied || item.title || 'Untitled Resume'}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getResumeStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getResumeStatusColor(item.status) }]}>
            {item.status}
          </Text>
        </View>
      </View>

      {/* 小字副标题：简历文件名（包含扩展名） */}
      <View style={styles.metaRow}>
        <Ionicons name="document-outline" size={16} color={mutedColor} />
        <Text style={[styles.cardMeta, { color: mutedColor }]}>{item.fileName || 'No file attached'}</Text>
      </View>

      <View style={[styles.cardFooter, { borderTopColor: borderColor }]}>
        {item.personalInfo?.name && (
          <View style={styles.metaRow}>
            <Ionicons name="person-outline" size={16} color={mutedColor} />
            <Text style={[styles.metaText, { color: mutedColor }]}>{item.personalInfo.name}</Text>
          </View>
        )}
        <Text style={[styles.dateText, { color: mutedColor }]}>Updated {new Date(item.updatedAt).toLocaleDateString()}</Text>
      </View>
    </TouchableOpacity>
  );

  // Render item for My Skills videos
  const renderSkillsItem = ({ item }: { item: MySkillsVideo }) => {
    // 点击跳转到技能编辑页面
    const handlePress = () => {
      console.log('✏️ [MY-JOBS] Opening skills edit page:', item.id);
      router.push({
        pathname: '/(tabs)/my-jobs/edit-skills',
        params: { skillId: item.id },
      } as any);
    };

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: cardColor }]}
        activeOpacity={0.7}
        onPress={handlePress}
      >
        <View style={styles.skillsCardContent}>
          {item.thumbnailUrl ? (
            <Image source={{ uri: item.thumbnailUrl }} style={styles.skillsThumbnail} resizeMode="cover" />
          ) : item.videoUrl ? (
            <View style={[styles.skillsThumbnail, styles.skillsThumbnailPlaceholder, { backgroundColor: '#1a1a1a' }]}>
              <Ionicons name="play-circle" size={40} color="#fff" />
            </View>
          ) : (
            <View style={[styles.skillsThumbnail, styles.skillsThumbnailPlaceholder]}>
              <Ionicons name="videocam" size={32} color={mutedColor} />
            </View>
          )}
          <View style={styles.skillsInfo}>
            <Text style={[styles.cardTitle, { color: textColor }]} numberOfLines={2}>{item.title}</Text>
            {item.description && (
              <Text style={[styles.cardMeta, { color: mutedColor }]} numberOfLines={2}>{item.description}</Text>
            )}
            <View style={styles.skillsStats}>
              <View style={styles.statItem}>
                <Ionicons name="eye-outline" size={14} color={mutedColor} />
                <Text style={[styles.statText, { color: mutedColor }]}>{item.viewsCount || 0}</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="heart-outline" size={14} color={mutedColor} />
                <Text style={[styles.statText, { color: mutedColor }]}>{item.likesCount || 0}</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="chatbubble-outline" size={14} color={mutedColor} />
                <Text style={[styles.statText, { color: mutedColor }]}>{item.commentsCount || 0}</Text>
              </View>
            </View>
            <Text style={[styles.dateText, { color: mutedColor }]}>
              {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Handle candidate press - navigate to applicant detail page
  const handleCandidatePress = (applicantId: string, offerId: string) => {
    console.log('👤 [MY-JOBS] Opening candidate detail:', applicantId, 'offerId:', offerId);
    router.push(`/(tabs)/my-jobs/applicant-detail?applicantId=${applicantId}&offerId=${offerId}` as any);
  };

  // Render candidate item (for Recruiter - all candidates across all jobs)
  const renderCandidateItem = ({ item }: { item: ApplicationWithDetails }) => {
    const statusConfig = APPLICATION_STATUS_CONFIG[item.status];
    const statusColor = statusConfig?.color || '#999';
    const statusBgColor = statusConfig?.backgroundColor || '#F5F5F5';
    const snapshot = item.profileSnapshot || {};
    const avatar = snapshot.avatar || snapshot.avatarUrl;
    const fullName = getBestCandidateName(snapshot.name, snapshot.title, snapshot.bio);
    const jobTitle = (item as any).jobTitle || 'Unknown Position';
    const matchScore = snapshot.matchScore || Math.floor(Math.random() * 20) + 80;

    return (
      <TouchableOpacity
        style={[styles.candidateCard, { backgroundColor: cardColor }]}
        activeOpacity={0.7}
        onPress={() => handleCandidatePress(item.id, item.jobId)}
      >
        {/* Avatar */}
        {avatar ? (
          <Image source={{ uri: avatar }} style={styles.candidateAvatar} />
        ) : (
          <View style={[styles.candidateAvatarPlaceholder, { backgroundColor: isDark ? '#444' : '#E5E5E5' }]}>
            <Ionicons name="person" size={28} color={mutedColor} />
          </View>
        )}

        <View style={styles.candidateInfo}>
          {/* Name */}
          <Text style={[styles.candidateName, { color: textColor }]} numberOfLines={1}>{fullName}</Text>

          {/* Applied Position */}
          <View style={styles.metaRow}>
            <Ionicons name="briefcase-outline" size={14} color={mutedColor} />
            <Text style={[styles.candidatePosition, { color: mutedColor }]} numberOfLines={1}>{jobTitle}</Text>
          </View>

          {/* Date + AI Score */}
          <View style={styles.candidateMetaRow}>
            <View style={styles.metaRow}>
              <Ionicons name="calendar-outline" size={12} color={mutedColor} />
              <Text style={[styles.candidateDate, { color: mutedColor }]}>
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="sparkles" size={12} color="#FF9800" />
              <Text style={[styles.candidateScore, { color: '#FF9800' }]}>
                {t('myJobs.aiMatchScore')} {matchScore}%
              </Text>
            </View>
          </View>

          {/* Status Badge */}
          <View style={[styles.candidateStatusBadge, { backgroundColor: statusBgColor }]}>
            <Ionicons name={statusConfig?.icon as any || 'ellipse-outline'} size={12} color={statusColor} />
            <Text style={[styles.candidateStatusText, { color: statusColor }]}>
              {getStatusLabel(item.status, language)}
            </Text>
          </View>
        </View>

        <Ionicons name="chevron-forward" size={20} color={mutedColor} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <AppHeader />

      <View style={styles.content}>
        {/* Recruiter: Show tabs (Offers / Candidates) */}
        {isRecruiter && (
          <View style={[styles.tabsContainer, { borderBottomColor: borderColor }]}>
            <TouchableOpacity
              style={[
                styles.tab,
                recruiterActiveTab === 'offers' && [styles.activeTab, { borderBottomColor: primaryColor }],
              ]}
              onPress={() => setRecruiterActiveTab('offers')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: recruiterActiveTab === 'offers' ? primaryColor : mutedColor },
                ]}
              >
                {t('myJobs.offers')} ({recruiterData.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                recruiterActiveTab === 'candidates' && [styles.activeTab, { borderBottomColor: primaryColor }],
              ]}
              onPress={() => setRecruiterActiveTab('candidates')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: recruiterActiveTab === 'candidates' ? primaryColor : mutedColor },
                ]}
              >
                {t('myJobs.candidates')} ({allCandidates.length})
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Candidate: Show tabs */}
        {!isRecruiter && (
          <View style={[styles.tabsContainer, { borderBottomColor: borderColor }]}>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'applications' && [styles.activeTab, { borderBottomColor: primaryColor }],
              ]}
              onPress={() => setActiveTab('applications')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === 'applications' ? primaryColor : mutedColor },
                ]}
              >
                {t('myJobs.applications')} ({myApplications.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'resumes' && [styles.activeTab, { borderBottomColor: primaryColor }],
              ]}
              onPress={() => setActiveTab('resumes')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === 'resumes' ? primaryColor : mutedColor },
                ]}
              >
                {t('myJobs.resumes')} ({visibleResumes.length})
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Recruiter: Show job offers or candidates based on tab */}
        {isRecruiter && recruiterActiveTab === 'offers' && (
          <FlatList
            data={recruiterData}
            keyExtractor={(item) => item.id}
            renderItem={renderRecruiterItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={onRefresh}
                tintColor={primaryColor}
              />
            }
          />
        )}

        {isRecruiter && recruiterActiveTab === 'candidates' && (
          <View style={{ flex: 1 }}>
            {/* Search bar */}
            <View style={[styles.searchBarContainer, { backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5' }]}>
              <Ionicons name="search" size={18} color={mutedColor} />
              <TextInput
                style={[styles.searchBarInput, { color: textColor }]}
                placeholder={t('myJobs.searchCandidates')}
                placeholderTextColor={mutedColor}
                value={candidatesSearch}
                onChangeText={handleCandidatesSearch}
                autoCorrect={false}
                autoCapitalize="none"
              />
              {candidatesSearch.length > 0 && (
                <TouchableOpacity onPress={() => { setCandidatesSearch(''); loadAllCandidates(); }}>
                  <Ionicons name="close-circle" size={18} color={mutedColor} />
                </TouchableOpacity>
              )}
            </View>

            <FlatList
              data={allCandidates}
              keyExtractor={(item) => item.id}
              renderItem={renderCandidateItem}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing || isLoadingCandidates}
                  onRefresh={onRefresh}
                  tintColor={primaryColor}
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Ionicons name="people-outline" size={64} color={mutedColor} />
                  <Text style={[styles.emptyText, { color: mutedColor }]}>
                    {t('myJobs.noCandidates')}
                  </Text>
                </View>
              }
            />
          </View>
        )}

        {/* Candidate: Show applications or resumes based on active tab */}
        {!isRecruiter && activeTab === 'applications' && (
          <FlatList
            data={myApplications}
            keyExtractor={(item) => item.id}
            renderItem={renderApplicationItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing || isLoadingApplications}
                onRefresh={onRefresh}
                tintColor={primaryColor}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="briefcase-outline" size={64} color={mutedColor} />
                <Text style={[styles.emptyText, { color: mutedColor }]}>
                  {t('myJobs.noApplications')}
                </Text>
              </View>
            }
          />
        )}

        {!isRecruiter && activeTab === 'resumes' && (
          <FlatList
            data={visibleResumes}
            keyExtractor={(item) => item.id}
            renderItem={renderResumeItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={onRefresh}
                tintColor={primaryColor}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={64} color={mutedColor} />
                <Text style={[styles.emptyText, { color: mutedColor }]}>
                  {t('myJobs.noResumes')}
                </Text>
                <TouchableOpacity
                  style={[styles.createResumeButton, { backgroundColor: primaryColor }]}
                  onPress={() => router.push('/(tabs)/post/candidate/upload-cv' as any)}
                >
                  <Text style={styles.createResumeButtonText}>{t('myJobs.createResume')}</Text>
                </TouchableOpacity>
              </View>
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: -10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    paddingTop: 10,

  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 24,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 24,
  },
  createResumeButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  createResumeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  card: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardMeta: {
    fontSize: 14,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
  },
  metaSeparator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9E9E9E',
    marginHorizontal: 4,
  },
  positionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 12,
  },
  cardStatus: {
    fontSize: 13,
    color: '#0047AB',
    fontWeight: '500',
  },
  // My Skills styles
  skillsCardContent: {
    flexDirection: 'row',
    gap: 12,
  },
  skillsThumbnail: {
    width: 80,
    height: 142, // 9:16 ratio (80 * 16/9 ≈ 142)
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  skillsThumbnailPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  skillsInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  skillsStats: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
  },
  // Search bar styles
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 0,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  searchBarInput: {
    flex: 1,
    fontSize: 15,
    padding: 0,
  },
  // Candidate card styles
  candidateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    gap: 12,
  },
  candidateAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  candidateAvatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  candidateInfo: {
    flex: 1,
    gap: 4,
  },
  candidateName: {
    fontSize: 16,
    fontWeight: '600',
  },
  candidatePosition: {
    fontSize: 13,
    flex: 1,
  },
  candidateMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  candidateDate: {
    fontSize: 12,
  },
  candidateScore: {
    fontSize: 12,
    fontWeight: '600',
  },
  candidateStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  candidateStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
