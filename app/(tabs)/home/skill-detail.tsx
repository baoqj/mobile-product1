import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  Image,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeStore } from '@/src/store/theme-store';
import { useVideoStore } from '@/src/store/video-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useChatStore } from '@/src/store/chat-store';
import { useTranslation } from '@/src/i18n';
import Colors from '@/constants/Colors';
import { API_BASE_URL } from '@/src/config/api';
import { VideoComments } from '@/components/VideoComments';
import { ShareToChatModal } from '@/components/ShareToChatModal';
import { LoginPromptModal } from '@/components/LoginPromptModal';
import { getOrCreateDirectChannel } from '@/src/services/stream-chat';
import { formatCount } from '@/src/utils/format';

const { width } = Dimensions.get('window');

interface WorkExperienceItem {
  company: string;
  position: string;
  startDate: string;
  endDate?: string;
  description?: string;
}

interface EducationItem {
  institution: string;
  degree: string;
  field: string;
  graduationYear: number;
}

interface SkillData {
  id: string;
  title: string;
  description: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  videoUrl: string;
  thumbnailUrl: string;
  tags: string[];
  aspectRatio: number;
  duration: number;
  viewsCount: number;
  likesCount: number;
  createdAt: number;
  // 技能相关
  skillCategory?: string;
  skillLevel?: string;
  yearsOfExperience?: number;
  // 工作意向
  workPreference?: string;
  preferredJobTypes?: string[];
  expectedSalaryMin?: number;
  expectedSalaryMax?: number;
  salaryCurrency?: string;
  availableFrom?: string;
  // 工作经历
  workExperience?: WorkExperienceItem[];
  // 教育背景
  education?: EducationItem[];
  // 位置
  location?: string;
  // 兼容旧的 metadata 格式
  metadata?: {
    skillCategory?: string;
    workPreference?: string;
    workExperience?: string;
    location?: string;
  };
}

export default function SkillDetailScreen() {
  const { skillId, autoChat } = useLocalSearchParams<{ skillId: string; autoChat?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;
  const { user, isAuthenticated } = useAuthStore();
  const { setCurrentChannel } = useChatStore();
  const videoRef = useRef<Video>(null);
  const autoChatTriggeredRef = useRef(false);

  const [skill, setSkill] = useState<SkillData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'skill' | 'comments'>('skill');
  const [commentsCount, setCommentsCount] = useState(0);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginModalMessage, setLoginModalMessage] = useState('');
  const { isMuted, toggleMute, toggleFeedLike, isFeedLiked, toggleFeedBookmark, isFeedBookmarked } = useVideoStore();

  // 判断当前用户是否为发布者
  const isOwner = user && skill && user.id === skill.userId;

  // Fetch skill data
  useEffect(() => {
    const fetchSkill = async () => {
      try {
        console.log('📥 [SKILL-DETAIL] Fetching skill:', skillId);
        const url = `${API_BASE_URL}/api/v1/feed/${skillId}`;
        console.log('📥 [SKILL-DETAIL] API URL:', url);
        const response = await fetch(url);
        if (response.ok) {
          const result = await response.json();
          // API returns { success: true, data: {...} } format
          const data = result.data || result;
          console.log('📥 [SKILL-DETAIL] Got skill data:', data?.title);
          setSkill(data);
        } else {
          console.error('📥 [SKILL-DETAIL] Failed to fetch skill:', response.status);
        }
      } catch (error) {
        console.error('Error fetching skill:', error);
      } finally {
        setLoading(false);
      }
    };
    if (skillId) fetchSkill();
  }, [skillId]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        videoRef.current?.pauseAsync();
      };
    }, [])
  );

  // 获取 Stream Chat 连接状态
  const { isConnected: isChatConnected } = useChatStore();

  // 处理 autoChat 参数（从登录页面跳转过来时自动触发聊天）
  useEffect(() => {
    if (autoChat === 'true' && skill && isAuthenticated && isChatConnected && !autoChatTriggeredRef.current) {
      autoChatTriggeredRef.current = true;
      console.log('[SKILL-DETAIL] AutoChat triggered, initiating chat with:', skill.userId);
      // 延迟一点执行，确保一切就绪
      setTimeout(() => {
        handleChatMeInternal();
      }, 100);
    }
  }, [autoChat, skill, isAuthenticated, isChatConnected]);

  // 内部 Chat Me 函数（用于 autoChat 和按钮点击）
  const handleChatMeInternal = async () => {
    if (!skill?.userId || !skill?.userName) return;

    // 等待 Stream Chat 连接完成
    if (!isChatConnected) {
      console.log('[SKILL-DETAIL] Stream Chat not connected, waiting...');
      // 如果还没连接，等待一段时间后重试
      let retries = 0;
      const maxRetries = 10;
      const checkConnection = async (): Promise<boolean> => {
        const { isConnected } = useChatStore.getState();
        if (isConnected) return true;
        if (retries >= maxRetries) return false;
        retries++;
        await new Promise(resolve => setTimeout(resolve, 500));
        return checkConnection();
      };

      const connected = await checkConnection();
      if (!connected) {
        console.error('[SKILL-DETAIL] Stream Chat connection timeout');
        Alert.alert(t('common.error'), 'Chat connection failed. Please try again.');
        return;
      }
    }

    setIsChatLoading(true);
    try {
      console.log('[SKILL-DETAIL] Creating direct channel with:', skill.userId, skill.userName);
      const channel = await getOrCreateDirectChannel(skill.userId, skill.userName);
      setCurrentChannel(channel);
      // 使用 replace 导航到 messages tab，然后 push 到聊天详情
      // 这样返回时会回到 messages 列表而不是 skill-detail
      router.replace('/(tabs)/messages' as any);
      setTimeout(() => {
        router.push(`/(tabs)/messages/${channel.cid}` as any);
      }, 100);
    } catch (error) {
      console.error('[SKILL-DETAIL] Error creating direct channel:', error);
      Alert.alert(t('common.error'), t('messages.failedToCreateChat') || 'Failed to create chat');
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleChatMe = async () => {
    if (!skill?.userId || !skill?.userName) return;

    if (!isAuthenticated) {
      setLoginModalMessage(t('common.loginToChat') || 'Please login to chat');
      setShowLoginModal(true);
      return;
    }

    setIsChatLoading(true);
    try {
      // Create or get direct channel with the skill owner
      const channel = await getOrCreateDirectChannel(skill.userId, skill.userName);
      setCurrentChannel(channel);
      // 使用 replace 导航到 messages tab，然后 push 到聊天详情
      // 这样返回时会回到 messages 列表而不是 skill-detail
      router.replace('/(tabs)/messages' as any);
      setTimeout(() => {
        router.push(`/(tabs)/messages/${channel.cid}` as any);
      }, 100);
    } catch (error) {
      console.error('Error creating direct channel:', error);
      Alert.alert(t('common.error'), t('messages.failedToCreateChat') || 'Failed to create chat');
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleEdit = () => {
    router.push({
      pathname: '/(tabs)/my-jobs/edit-skills',
      params: { skillId: skillId },
    } as any);
  };

  const handleFullscreen = () => {
    // Navigate to fullscreen video with skill context
    router.push({
      pathname: '/(tabs)/home/fullscreen-video',
      params: {
        jobId: skillId,
        videoType: 'my_skill',
      },
    } as any);
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  if (!skill) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Skill not found</Text>
      </View>
    );
  }

  const aspectRatio = skill.aspectRatio || 0.5625;
  const videoHeight = width * (1 / aspectRatio);

  // 渲染视频区域（共用）
  const renderVideoSection = () => (
    <View style={[styles.videoContainer, { height: Math.min(videoHeight, 400) }]}>
        <Video
          ref={videoRef}
          source={{ uri: skill.videoUrl }}
          style={styles.video}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay={isPlaying}
          isMuted={isMuted}
          isLooping
          posterSource={{ uri: skill.thumbnailUrl }}
          usePoster
        />
        <TouchableOpacity
          style={styles.videoTapOverlay}
          activeOpacity={1}
          onPress={() => setIsPlaying(!isPlaying)}
        >
          {!isPlaying && (
            <View style={styles.playButtonLarge}>
              <MaterialIcons name="play-arrow" size={50} color="white" />
            </View>
          )}

          {/* 右上角静音按钮 */}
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

          {/* 右下角功能按钮组 */}
          <View style={styles.videoActionButtons}>
            {/* 喜欢按钮 */}
            <TouchableOpacity
              style={styles.videoActionBtn}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                if (!isAuthenticated) {
                  setIsPlaying(false);
                  setLoginModalMessage(t('common.loginToSave'));
                  setShowLoginModal(true);
                } else {
                  toggleFeedLike(skillId || '').then((result) => {
                    if (result && skill) {
                      setSkill({ ...skill, likesCount: result.likesCount });
                    }
                  });
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isAuthenticated && isFeedLiked(skillId || '') ? "heart" : "heart-outline"}
                size={28}
                color={isAuthenticated && isFeedLiked(skillId || '') ? "#FF3B30" : "#fff"}
              />
              <Text style={styles.actionBtnText}>{formatCount(skill?.likesCount ?? 0)}</Text>
            </TouchableOpacity>

            {/* 评论按钮 */}
            <TouchableOpacity
              style={styles.videoActionBtn}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                if (!isAuthenticated) {
                  setIsPlaying(false);
                  setLoginModalMessage(t('common.loginToComment'));
                  setShowLoginModal(true);
                } else {
                  setActiveTab('comments');
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="chatbubble-outline" size={26} color="#fff" />
              <Text style={styles.actionBtnText}>{formatCount(commentsCount)}</Text>
            </TouchableOpacity>

            {/* 收藏按钮 */}
            <TouchableOpacity
              style={styles.videoActionBtn}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                if (!isAuthenticated) {
                  setIsPlaying(false);
                  setLoginModalMessage(t('common.loginToSave'));
                  setShowLoginModal(true);
                } else {
                  toggleFeedBookmark(skillId || '');
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isAuthenticated && isFeedBookmarked(skillId || '') ? "bookmark" : "bookmark-outline"}
                size={26}
                color={isAuthenticated && isFeedBookmarked(skillId || '') ? "#1A3A5C" : "#fff"}
              />
            </TouchableOpacity>

            {/* 分享按钮 */}
            <TouchableOpacity
              style={styles.videoActionBtn}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                if (!isAuthenticated) {
                  setIsPlaying(false);
                  setLoginModalMessage(t('common.loginToShare'));
                  setShowLoginModal(true);
                } else {
                  setShowShareModal(true);
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="share-outline" size={26} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* 全屏按钮 */}
          <TouchableOpacity
            style={styles.aspectToggleBtn}
            onPress={(e: any) => { e?.stopPropagation?.(); handleFullscreen(); }}
            activeOpacity={0.8}
          >
            <MaterialIcons name="fullscreen" size={24} color="#fff" />
          </TouchableOpacity>
        </TouchableOpacity>
      </View>
  );

  // 渲染 Tab 切换器
  const renderTabSwitcher = () => (
    <View style={[styles.tabContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
      <TouchableOpacity
        style={[
          styles.tabButton,
          activeTab === 'skill' && styles.tabButtonActive,
          activeTab === 'skill' && { borderBottomColor: colors.tint },
        ]}
        onPress={() => setActiveTab('skill')}
      >
        <Text style={[
          styles.tabButtonText,
          { color: activeTab === 'skill' ? colors.tint : colors.textSecondary },
        ]}>
          {t('skill.mySkill')}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.tabButton,
          activeTab === 'comments' && styles.tabButtonActive,
          activeTab === 'comments' && { borderBottomColor: colors.tint },
        ]}
        onPress={() => setActiveTab('comments')}
      >
        <Text style={[
          styles.tabButtonText,
          { color: activeTab === 'comments' ? colors.tint : colors.textSecondary },
        ]}>
          Comments
        </Text>
      </TouchableOpacity>
    </View>
  );

  // Comments Tab 模式：不使用 ScrollView，让 VideoComments 的 FlatList 自己处理滚动
  if (activeTab === 'comments') {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('skill.mySkill')}</Text>
          <View style={{ width: 40 }} />
        </View>
        {renderVideoSection()}
        {renderTabSwitcher()}
        <View style={styles.commentsContainer}>
          <VideoComments
            videoId={skillId || ''}
            onCommentCountChange={(count) => setCommentsCount(count)}
          />
        </View>

        {/* Share Modal */}
        <ShareToChatModal
          visible={showShareModal}
          onClose={() => setShowShareModal(false)}
          jobId={skillId || ''}
          jobTitle={skill?.title}
        />

        {/* Login Prompt Modal */}
        <LoginPromptModal
          visible={showLoginModal}
          onClose={() => setShowLoginModal(false)}
          message={loginModalMessage}
        />
      </View>
    );
  }

  // Skill Tab 模式：使用 ScrollView，视频和内容都在 ScrollView 中
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('skill.mySkill')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {renderVideoSection()}
        {renderTabSwitcher()}

        {/* User Info */}
        <View style={styles.userSection}>
          <Image
            source={{ uri: skill.userAvatar || 'https://via.placeholder.com/50' }}
            style={styles.userAvatar}
          />
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.text }]}>{skill.userName}</Text>
            <Text style={[styles.skillTitle, { color: colors.text }]}>{skill.title}</Text>
          </View>
        </View>

        {/* Skill Category & Level */}
        {(skill.skillCategory || skill.metadata?.skillCategory) && (
          <View style={styles.infoSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('skill.skillType')}</Text>
            <View style={styles.infoRow}>
              <Text style={[styles.infoText, { color: colors.text }]}>
                {skill.skillCategory || skill.metadata?.skillCategory}
                {skill.skillLevel && ` • ${skill.skillLevel}`}
                {skill.yearsOfExperience && ` • ${skill.yearsOfExperience} years`}
              </Text>
            </View>
          </View>
        )}

        {/* Tags - 点击跳转首页搜索 */}
        {skill.tags && skill.tags.length > 0 && (
          <View style={styles.tagsSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Skills</Text>
            <View style={styles.tagsContainer}>
              {skill.tags.map((tag, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.tag, { backgroundColor: colors.tint + '20' }]}
                  onPress={() => {
                    // 跳转到首页并在搜索栏中填入标签文本执行搜索
                    router.push({
                      pathname: '/(tabs)/home',
                      params: { searchQuery: tag }
                    });
                  }}
                >
                  <Text style={[styles.tagText, { color: colors.tint }]}>{tag}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Description */}
        {skill.description && (
          <View style={styles.descriptionSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('skill.skillDescription')}</Text>
            <Text style={[styles.descriptionText, { color: colors.text }]}>{skill.description}</Text>
          </View>
        )}

        {/* Work Preference */}
        {(skill.workPreference || skill.metadata?.workPreference) && (
          <View style={styles.infoSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('skill.workPreference')}</Text>
            <View style={styles.infoRow}>
              <Ionicons name="briefcase-outline" size={18} color={colors.tint} />
              <Text style={[styles.infoText, { color: colors.text }]}>
                {skill.workPreference || skill.metadata?.workPreference}
              </Text>
            </View>
            {skill.preferredJobTypes && skill.preferredJobTypes.length > 0 && (
              <View style={[styles.tagsContainer, { marginTop: 8 }]}>
                {skill.preferredJobTypes.map((jobType, index) => (
                  <View key={index} style={[styles.tag, { backgroundColor: '#E3F2FD' }]}>
                    <Text style={[styles.tagText, { color: '#1976D2' }]}>{jobType}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Expected Salary */}
        {(skill.expectedSalaryMin || skill.expectedSalaryMax) && (
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Ionicons name="cash-outline" size={18} color={colors.tint} />
              <Text style={[styles.infoText, { color: colors.text }]}>
                {skill.salaryCurrency || 'CAD'} {skill.expectedSalaryMin?.toLocaleString()}
                {skill.expectedSalaryMax && ` - ${skill.expectedSalaryMax.toLocaleString()}`}
              </Text>
            </View>
          </View>
        )}

        {/* Work Experience */}
        {skill.workExperience && skill.workExperience.length > 0 && (
          <View style={styles.infoSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('skill.workExperience')}</Text>
            {skill.workExperience.map((exp, index) => (
              <View key={index} style={styles.experienceItem}>
                <Text style={[styles.experienceTitle, { color: colors.text }]}>{exp.position}</Text>
                <Text style={[styles.experienceCompany, { color: colors.textSecondary }]}>{exp.company}</Text>
                <Text style={[styles.experienceDate, { color: colors.textSecondary }]}>
                  {exp.startDate} - {exp.endDate || 'Present'}
                </Text>
                {exp.description && (
                  <Text style={[styles.experienceDesc, { color: colors.text }]}>{exp.description}</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Fallback: Old metadata.workExperience string format */}
        {!skill.workExperience && skill.metadata?.workExperience && (
          <View style={styles.infoSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('skill.workExperience')}</Text>
            <Text style={[styles.descriptionText, { color: colors.text }]}>{skill.metadata.workExperience}</Text>
          </View>
        )}

        {/* Education */}
        {skill.education && skill.education.length > 0 && (
          <View style={styles.infoSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Education</Text>
            {skill.education.map((edu, index) => (
              <View key={index} style={styles.experienceItem}>
                <Text style={[styles.experienceTitle, { color: colors.text }]}>{edu.degree} in {edu.field}</Text>
                <Text style={[styles.experienceCompany, { color: colors.textSecondary }]}>{edu.institution}</Text>
                <Text style={[styles.experienceDate, { color: colors.textSecondary }]}>{edu.graduationYear}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Location */}
        {(skill.location || skill.metadata?.location) && (
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={18} color={colors.tint} />
            <Text style={[styles.infoText, { color: colors.text }]}>{skill.location || skill.metadata?.location}</Text>
          </View>
        )}

        {/* Available From */}
        {skill.availableFrom && (
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={18} color={colors.tint} />
            <Text style={[styles.infoText, { color: colors.text }]}>Available from: {skill.availableFrom}</Text>
          </View>
        )}

        {/* Stats */}
        <View style={styles.statsSection}>
          <View style={styles.statItem}>
            <Ionicons name="eye-outline" size={20} color={colors.text} />
            <Text style={[styles.statText, { color: colors.text }]}>{skill.viewsCount || 0}</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="heart-outline" size={20} color={colors.text} />
            <Text style={[styles.statText, { color: colors.text }]}>{skill.likesCount || 0}</Text>
          </View>
        </View>

        {/* Action Button - placed at bottom of content, not fixed */}
        <View style={[styles.actionButtonContainer, { marginBottom: insets.bottom + 20 }]}>
          {isOwner ? (
            <TouchableOpacity
              style={[styles.chatButton, { backgroundColor: colors.tint }]}
              onPress={handleEdit}
            >
              <Ionicons name="pencil-outline" size={20} color="#fff" />
              <Text style={styles.chatButtonText}>{t('common.edit')}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.chatButton, { backgroundColor: '#4CAF50' }]}
              onPress={handleChatMe}
              disabled={isChatLoading}
            >
              {isChatLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="chatbubble-outline" size={20} color="#fff" />
                  <Text style={styles.chatButtonText}>{t('skill.chatMe')}</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Share Modal */}
      <ShareToChatModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        jobId={skillId || ''}
        jobTitle={skill?.title}
      />

      {/* Login Prompt Modal */}
      <LoginPromptModal
        visible={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        message={loginModalMessage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  videoContainer: {
    width: '100%',
    backgroundColor: '#000',
  },
  video: {
    flex: 1,
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userSection: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  userInfo: {
    marginLeft: 12,
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
  },
  skillTitle: {
    fontSize: 14,
    marginTop: 4,
    opacity: 0.7,
  },
  tagsSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tagText: {
    fontSize: 14,
  },
  descriptionSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 22,
    opacity: 0.8,
  },
  infoSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  infoText: {
    fontSize: 14,
  },
  experienceItem: {
    marginBottom: 12,
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftColor: '#E0E0E0',
  },
  experienceTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  experienceCompany: {
    fontSize: 14,
    marginTop: 2,
  },
  experienceDate: {
    fontSize: 12,
    marginTop: 2,
  },
  experienceDesc: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 20,
  },
  statsSection: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 24,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 14,
  },
  actionButtonContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    marginTop: 8,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  chatButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  // Video action styles
  videoTapOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonLarge: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  muteBtn: {
    position: 'absolute',
    top: 4,
    right: 10,
    zIndex: 10,
  },
  muteBtnContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoActionButtons: {
    position: 'absolute',
    bottom: 10,
    right: 16,
    gap: 16,
    alignItems: 'center',
  },
  videoActionBtn: {
    alignItems: 'center',
    gap: 0,
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '500',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  aspectToggleBtn: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Tab styles
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomWidth: 2,
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
  commentsContainer: {
    flex: 1,
  },
});

