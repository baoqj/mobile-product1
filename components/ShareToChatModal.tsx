/**
 * 分享到聊天模态框
 * - 显示用户的聊天列表
 * - 选择聊天后发送 Job Offer 卡片
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Channel as ChannelType } from 'stream-chat';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeStore } from '@/src/store/theme-store';
import { useChatStore } from '@/src/store/chat-store';
import { useJobStore } from '@/src/store/job-store';
import { getStreamClient } from '@/src/services/stream-chat';
import { incrementJobShare } from '@/src/services/api';
import Colors from '@/constants/Colors';

interface ShareToChatModalProps {
  visible: boolean;
  onClose: () => void;
  jobId: string;
  jobTitle?: string;
}

interface ChannelItem {
  id: string;
  name: string;
  image?: string;
  lastMessage?: string;
  channel: ChannelType;
}

export function ShareToChatModal({ visible, onClose, jobId, jobTitle }: ShareToChatModalProps) {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  const { isDark } = useThemeStore();
  const { isConnected } = useChatStore();
  const colors = isDark ? Colors.dark : Colors.light;

  // 获取聊天列表
  const fetchChannels = useCallback(async () => {
    if (!isConnected) return;

    setLoading(true);
    try {
      const client = getStreamClient();
      if (!client.userID) return;

      const filter = {
        type: 'messaging',
        members: { $in: [client.userID] },
      };
      const sort = [{ last_message_at: -1 as const }];

      const response = await client.queryChannels(filter, sort, { limit: 30 });

      const channelItems: ChannelItem[] = response.map((channel) => {
        const data = channel.data as any;
        const members = Object.values(channel.state.members || {}) as any[];
        const otherMember = members.find((m: any) => m.user_id !== client.userID);
        
        return {
          id: channel.id || channel.cid,
          name: data?.name || otherMember?.user?.name || 'Chat',
          image: data?.image || otherMember?.user?.image,
          lastMessage: channel.state.messages?.[channel.state.messages.length - 1]?.text,
          channel,
        };
      });

      setChannels(channelItems);
    } catch (error) {
      console.error('Failed to fetch channels:', error);
    } finally {
      setLoading(false);
    }
  }, [isConnected]);

  useEffect(() => {
    if (visible) {
      fetchChannels();
    }
  }, [visible, fetchChannels]);

  // 发送 Job Offer 卡片到选中的聊天
  const handleSelectChannel = async (item: ChannelItem) => {
    setSending(item.id);
    try {
      // 直接发送消息，不调用 createChatLink API
      const messageText = jobTitle
        ? `📋 Check out this job: ${jobTitle}`
        : '📋 Check out this job opportunity!';

      await item.channel.sendMessage({
        text: messageText,
        extraData: {
          type: 'job_offer',
          jobId,
          title: jobTitle || 'Job Offer',
        },
      } as any);

      // 调用 API 增加分享计数
      try {
        const result = await incrementJobShare(jobId);
        // 更新 job store 中的计数
        useJobStore.getState().updateJobCounts(jobId, { sharesCount: result.sharesCount });
      } catch (shareError) {
        console.error('Failed to increment share count:', shareError);
        // 分享消息已发送成功，即使计数更新失败也不影响用户体验
      }

      Alert.alert('Shared!', `Job offer shared to ${item.name}`);
      onClose();
    } catch (error) {
      console.error('Failed to share:', error);
      Alert.alert('Error', 'Failed to share. Please try again.');
    } finally {
      setSending(null);
    }
  };

  // 渲染单个聊天项
  const renderChannelItem = ({ item }: { item: ChannelItem }) => (
    <TouchableOpacity
      style={[styles.channelItem, { borderBottomColor: colors.border }]}
      onPress={() => handleSelectChannel(item)}
      disabled={sending !== null}
    >
      <View style={[styles.avatar, { backgroundColor: colors.tint }]}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={styles.avatarImage} />
        ) : (
          <Text style={styles.avatarText}>{item.name[0]?.toUpperCase() || 'C'}</Text>
        )}
      </View>
      <View style={styles.channelInfo}>
        <Text style={[styles.channelName, { color: colors.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        {item.lastMessage && (
          <Text style={[styles.lastMessage, { color: colors.textSecondary }]} numberOfLines={1}>
            {item.lastMessage}
          </Text>
        )}
      </View>
      {sending === item.id ? (
        <ActivityIndicator size="small" color={colors.tint} />
      ) : (
        <Ionicons name="send" size={20} color={colors.tint} />
      )}
    </TouchableOpacity>
  );

  // 渲染空状态
  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="chatbubbles-outline" size={48} color={colors.textSecondary} />
      <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
        No conversations yet
      </Text>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: colors.background, paddingBottom: insets.bottom }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>Share to Chat</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.tint} />
            </View>
          ) : (
            <FlatList
              data={channels}
              keyExtractor={(item) => item.id}
              renderItem={renderChannelItem}
              ListEmptyComponent={renderEmpty}
              contentContainerStyle={channels.length === 0 ? styles.emptyList : undefined}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    maxHeight: '70%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
  },
  emptyList: {
    flexGrow: 1,
  },
  channelItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  channelInfo: {
    flex: 1,
    marginRight: 12,
  },
  channelName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  lastMessage: {
    fontSize: 13,
  },
});

