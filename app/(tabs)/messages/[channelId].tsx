/**
 * 聊天详情页 - 使用 Stream Chat SDK 组件
 */

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Modal, Platform, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Channel, MessageList, MessageInput, AttachButton, SendButton } from 'stream-chat-expo';
import { Channel as ChannelType } from 'stream-chat';

import { useThemeColor } from '@/components/Themed';
import { useChatStore } from '@/src/store/chat-store';
import { getStreamClient } from '@/src/services/stream-chat';
import { CustomMessage, CustomAttachment, AIMessageAssistant } from '@/components/chat';
import { useAuthStore } from '@/src/store/auth-store';

// 根据名字生成一致的单色背景
const getColorFromName = (name: string): string => {
  const colors = [
    '#3498db', '#9b59b6', '#1abc9c', '#f39c12', '#e74c3c',
    '#2ecc71', '#34495e', '#16a085', '#27ae60', '#8e44ad',
  ];
  if (!name) return colors[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

// 获取名字的首字母
const getInitials = (name: string): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

// 检查是否是 Stream Chat 的默认渐变头像 URL
const isDefaultStreamAvatar = (url: string | undefined): boolean => {
  if (!url) return true;
  return url.includes('getstream.io/random') ||
         url.includes('getstream.imgix.net') ||
         url.includes('random_png') ||
         url.includes('random_svg');
};

export default function ChatScreen() {
  const { channelId } = useLocalSearchParams<{ channelId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentChannel, setCurrentChannel, clearCurrentChannel, markChannelAsRead, isConnected } = useChatStore();
  const chatClient = getStreamClient();
  const { user } = useAuthStore();

  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');

  const [channel, setChannel] = useState<ChannelType | null>(currentChannel);
  const [isLoading, setIsLoading] = useState(!currentChannel);
  const [error, setError] = useState<string | null>(null);
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [showAIAssistant, setShowAIAssistant] = useState(false);

  // Check if current user is a recruiter
  const isRecruiter = user?.role === 'recruiter';

  // 当连接断开时（用户登出），自动返回
  useEffect(() => {
    if (!isConnected && channel) {
      console.log('[ChatScreen] Connection lost, navigating back');
      setChannel(null);
      clearCurrentChannel();
      router.back();
    }
  }, [isConnected, channel, router, clearCurrentChannel]);

  useEffect(() => {
    const loadChannel = async () => {
      if (channel) return;

      // 检查客户端是否已断开连接
      if (!isConnected || !channelId || !chatClient.userID) {
        if (!isConnected) {
          console.log('[ChatScreen] Client disconnected, cannot load channel');
          router.back();
          return;
        }
        setError('Invalid channel or user');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const [type, id] = channelId.includes(':')
          ? channelId.split(':')
          : ['messaging', channelId];

        const ch = chatClient.channel(type, id);
        await ch.watch();
        setChannel(ch as ChannelType);
        setCurrentChannel(ch as any);

        // 标记 channel 为已读
        await ch.markRead();
        markChannelAsRead(channelId);
        console.log('[ChatScreen] Channel marked as read:', channelId);
      } catch (err: any) {
        console.error('[ChatScreen] Error loading channel:', err);
        // 如果错误是因为客户端已断开连接，返回上一页
        if (err?.message?.includes('disconnect')) {
          console.log('[ChatScreen] Client was disconnected, navigating back');
          router.back();
          return;
        }
        setError('Failed to load conversation');
      } finally {
        setIsLoading(false);
      }
    };

    loadChannel();
  }, [channelId, chatClient, channel, setCurrentChannel, markChannelAsRead, isConnected, router]);

  useEffect(() => {
    return () => { clearCurrentChannel(); };
  }, [clearCurrentChannel]);

  const handleBack = () => {
    clearCurrentChannel();
    router.back();
  };

  // Get other member info
  const getOtherMember = () => {
    if (!channel) return null;
    const members = Object.values(channel.state.members);
    return members.find(m => m.user_id !== chatClient.userID);
  };

  const getChannelName = () => {
    if (!channel) return '';
    const channelData = channel.data as any;
    if (channelData?.name) return channelData.name as string;
    const otherMember = getOtherMember();
    return otherMember?.user?.name || 'Chat';
  };

  const getChannelAvatar = () => {
    const otherMember = getOtherMember();
    return otherMember?.user?.image || null;
  };

  // Navigate to other user's profile
  const handleAvatarPress = () => {
    const otherMember = getOtherMember();
    if (otherMember?.user_id) {
      router.push({
        pathname: '/(tabs)/messages/user-profile',
        params: { userId: otherMember.user_id }
      });
    }
  };

  // Chat options menu handlers
  const chatOptions = [
    { id: 'search', icon: 'search-outline', label: 'Search Chat', onPress: () => console.log('Search') },
    { id: 'mute', icon: 'notifications-off-outline', label: 'Mute Notifications', onPress: () => console.log('Mute') },
    { id: 'pin', icon: 'pin-outline', label: 'Pin Chat', onPress: () => console.log('Pin') },
    { id: 'clear', icon: 'trash-outline', label: 'Clear Chat History', onPress: () => console.log('Clear'), danger: true },
    { id: 'report', icon: 'flag-outline', label: 'Report', onPress: () => console.log('Report'), danger: true },
  ];

  const handleOptionPress = (option: typeof chatOptions[0]) => {
    setShowOptionsModal(false);
    option.onPress();
  };

  // AI Assistant handlers
  const handleOpenAIAssistant = useCallback(() => {
    setShowAIAssistant(true);
  }, []);

  const handleCloseAIAssistant = useCallback(() => {
    setShowAIAssistant(false);
  }, []);

  const handleInsertAIMessage = useCallback(async (message: string) => {
    setShowAIAssistant(false);
    // Send the AI-generated message directly to the channel
    if (channel) {
      try {
        await channel.sendMessage({ text: message });
      } catch (err) {
        console.error('Failed to send AI message:', err);
      }
    }
  }, [channel]);

  // Get context for AI assistant
  const getAIContext = useCallback(() => {
    const otherMember = getOtherMember();
    const channelData = channel?.data as any;

    // Try to extract job info from channel name or ID
    let jobTitle = 'the position';
    let companyName = 'our company';

    if (channelData?.name) {
      const name = channelData.name as string;
      if (name.startsWith('Job: ')) {
        jobTitle = name.replace('Job: ', '');
      }
    }

    // Check if this is a job channel (ID starts with job-)
    const channelIdStr = channel?.id || '';
    if (channelIdStr.startsWith('job-')) {
      // Could fetch job details from API here if needed
    }

    return {
      job: {
        title: jobTitle,
        department: undefined,
        location: undefined,
        salary: undefined,
      },
      company: {
        name: companyName,
      },
      candidate: {
        name: otherMember?.user?.name || 'Candidate',
        experienceSummary: undefined,
      },
    };
  }, [channel, getOtherMember]);

  const aiContext = useMemo(() => getAIContext(), [getAIContext]);

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <View style={[styles.header, { paddingTop: insets.top + 10, backgroundColor: cardColor }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: textColor }]}>Loading...</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={primaryColor} />
        </View>
      </View>
    );
  }

  if (error || !channel) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <View style={[styles.header, { paddingTop: insets.top + 10, backgroundColor: cardColor }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: textColor }]}>Error</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: mutedColor }]}>{error || 'Not found'}</Text>
          <TouchableOpacity style={[styles.retryButton, { backgroundColor: primaryColor }]} onPress={handleBack}>
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Tab bar height for keyboard offset calculation
  const tabBarHeight = 72 + insets.bottom;

  // 计算头像背景色和头像 URL
  const channelName = getChannelName();
  const avatarUrl = getChannelAvatar();
  const avatarBgColor = useMemo(() => getColorFromName(channelName), [channelName]);
  const showCustomAvatar = avatarUrl && !isDefaultStreamAvatar(avatarUrl);

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top, backgroundColor: cardColor, borderBottomColor: borderColor }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={textColor} />
        </TouchableOpacity>
        {/* Clickable Avatar - Navigate to user profile */}
        <TouchableOpacity onPress={handleAvatarPress} style={[styles.headerAvatar, { backgroundColor: avatarBgColor }]}>
          {showCustomAvatar ? (
            <Image source={{ uri: avatarUrl }} style={styles.headerAvatarImage} />
          ) : (
            <Text style={styles.headerAvatarText}>{getInitials(channelName)}</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={handleAvatarPress} style={styles.headerInfo}>
          <Text style={[styles.headerTitle, { color: textColor }]} numberOfLines={1}>{channelName}</Text>
        </TouchableOpacity>
        {/* AI Assist Button (Recruiters only) */}
        {isRecruiter && (
          <TouchableOpacity
            style={styles.aiAssistButton}
            onPress={handleOpenAIAssistant}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="sparkles" size={20} color="#6366f1" />
          </TouchableOpacity>
        )}
        {/* More Options Button */}
        <TouchableOpacity style={styles.moreButton} onPress={() => setShowOptionsModal(true)}>
          <Ionicons name="ellipsis-vertical" size={20} color={textColor} />
        </TouchableOpacity>
      </View>

      {/* Chat Content */}
      <View style={styles.chatWrapper}>
        <Channel
          channel={channel}
          MessageSimple={CustomMessage}
          Attachment={CustomAttachment}
          AttachButton={AttachButton}
          SendButton={SendButton}
          keyboardVerticalOffset={tabBarHeight}
          hasCommands={false}
        >
          <MessageList />
          <View style={{ marginBottom: tabBarHeight - 112 }}>
            <MessageInput />
          </View>
        </Channel>
      </View>

      {/* Options Modal */}
      <Modal
        visible={showOptionsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowOptionsModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowOptionsModal(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <View style={[styles.modalHandle, { backgroundColor: mutedColor }]} />
            {chatOptions.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={styles.optionItem}
                onPress={() => handleOptionPress(option)}
              >
                <Ionicons
                  name={option.icon as any}
                  size={22}
                  color={option.danger ? '#FF3B30' : textColor}
                />
                <Text style={[
                  styles.optionText,
                  { color: option.danger ? '#FF3B30' : textColor }
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.cancelButton, { borderTopColor: borderColor }]}
              onPress={() => setShowOptionsModal(false)}
            >
              <Text style={[styles.cancelText, { color: primaryColor }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* AI Message Assistant Modal (Recruiters only) */}
      {isRecruiter && (
        <AIMessageAssistant
          visible={showAIAssistant}
          onClose={handleCloseAIAssistant}
          onInsertMessage={handleInsertAIMessage}
          jobContext={aiContext.job}
          companyContext={aiContext.company}
          candidateContext={aiContext.candidate}
          language="en"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backButton: { marginRight: 12, padding: 4 },
  aiAssistButton: { padding: 8, marginRight: 4 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 12, overflow: 'hidden' },
  headerAvatarImage: { width: 40, height: 40, borderRadius: 20 },
  headerAvatarText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: '600' },
  moreButton: { padding: 8 },
  chatWrapper: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  errorText: { fontSize: 15, textAlign: 'center', marginBottom: 20 },
  retryButton: { paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8 },
  retryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 16,
  },
  optionText: {
    fontSize: 16,
  },
  cancelButton: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    alignItems: 'center',
    paddingBottom: 8,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
