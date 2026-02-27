/**
 * Contact 联系人列表组件
 * 显示联系人列表，支持发送消息、删除、拉黑功能
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useThemeColor } from '@/components/Themed';
import { useAuthStore } from '@/src/store/auth-store';
import { useChatStore } from '@/src/store/chat-store';
import { getStreamClient, deleteDirectChannel, isClientConnected } from '@/src/services/stream-chat';
import { handleError } from '@/src/utils/error-handler';
import { API_BASE_URL } from '@/src/config/api';

interface Contact {
  id: string;
  userId: string;
  contactUserId: string;
  nickname: string | null;
  notes: string | null;
  isFavorite: boolean;
  isBlocked: boolean;
  source: string;
  createdAt: string;
  contactUser?: {
    id: string;
    email: string;
    name: string;
    image: string | null;
    role: string;
  };
}

export function ContactList() {
  const router = useRouter();
  const { user, sessionToken } = useAuthStore();
  const { setCurrentChannel } = useChatStore();
  const chatClient = getStreamClient();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [actionModalVisible, setActionModalVisible] = useState(false);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');
  const dangerColor = '#FF3B30';

  // 获取联系人列表
  const fetchContacts = useCallback(async () => {
    if (!sessionToken) return;
    try {
      console.log('[ContactList] Fetching contacts...');
      const response = await fetch(`${API_BASE_URL}/api/v1/contacts`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (response.ok) {
        const result = await response.json();
        console.log('[ContactList] Response:', JSON.stringify(result).slice(0, 200));
        // API 返回 { success: true, data: [...] }
        const contactsList = result.data || result.contacts || [];
        console.log('[ContactList] Contacts count:', contactsList.length);
        setContacts(contactsList);
      } else {
        console.log('[ContactList] Error response:', response.status);
      }
    } catch (error) {
      handleError(error, 'fetchContacts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // 发送消息
  const handleSendMessage = async (contact: Contact) => {
    try {
      setActionModalVisible(false);
      if (!chatClient.userID || !contact.contactUserId) return;

      // 创建或获取 1:1 channel
      const channel = chatClient.channel('messaging', {
        members: [chatClient.userID, contact.contactUserId],
      });
      await channel.watch();
      setCurrentChannel(channel as any);
      router.push(`/(tabs)/messages/${channel.cid}` as any);
    } catch (error) {
      handleError(error, 'handleSendMessage');
      Alert.alert('Error', 'Failed to start conversation');
    }
  };

  // 删除联系人
  const handleDelete = async (contact: Contact) => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to delete ${contact.nickname || contact.contactUser?.name || 'this contact'}? This will also delete the chat history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // 1. 删除联系人记录
              const response = await fetch(`${API_BASE_URL}/api/v1/contacts/${contact.id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${sessionToken}` },
              });

              if (response.ok) {
                // 2. 删除对应的聊天频道
                if (isClientConnected() && contact.contactUserId) {
                  await deleteDirectChannel(contact.contactUserId);
                }

                setContacts(prev => prev.filter(c => c.id !== contact.id));
                setActionModalVisible(false);
              }
            } catch (error) {
              handleError(error, 'handleDelete');
              Alert.alert('Error', 'Failed to delete contact');
            }
          },
        },
      ]
    );
  };

  // 拉黑联系人
  const handleBlock = async (contact: Contact) => {
    Alert.alert(
      'Block Contact',
      `Are you sure you want to block ${contact.nickname || contact.contactUser?.name || 'this contact'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${API_BASE_URL}/api/v1/contacts/${contact.id}/block`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${sessionToken}` },
              });
              if (response.ok) {
                setContacts(prev => prev.filter(c => c.id !== contact.id));
                setActionModalVisible(false);
              }
            } catch (error) {
              handleError(error, 'handleBlock');
              Alert.alert('Error', 'Failed to block contact');
            }
          },
        },
      ]
    );
  };

  // 渲染联系人项
  const renderContactItem = ({ item }: { item: Contact }) => {
    const displayName = item.nickname || item.contactUser?.name || item.contactUser?.email?.split('@')[0] || 'Unknown';
    const avatarUrl = item.contactUser?.image;
    const role = item.contactUser?.role;

    return (
      <TouchableOpacity
        style={[styles.contactItem, { backgroundColor: cardColor, borderBottomColor: borderColor }]}
        onPress={() => {
          setSelectedContact(item);
          setActionModalVisible(true);
        }}
        activeOpacity={0.7}
      >
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: primaryColor }]}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
          )}
        </View>

        {/* Info */}
        <View style={styles.contactInfo}>
          <View style={styles.nameRow}>
            <Text style={[styles.contactName, { color: textColor }]} numberOfLines={1}>
              {displayName}
            </Text>
            {item.isFavorite && (
              <Ionicons name="star" size={14} color="#FFD700" style={{ marginLeft: 4 }} />
            )}
          </View>
          {role && (
            <Text style={[styles.contactRole, { color: mutedColor }]}>
              {role === 'recruiter' ? 'Recruiter' : role === 'candidate' ? 'Candidate' : role}
            </Text>
          )}
        </View>

        {/* Arrow */}
        <Ionicons name="chevron-forward" size={20} color={mutedColor} />
      </TouchableOpacity>
    );
  };

  // 渲染操作弹窗
  const renderActionModal = () => (
    <Modal
      visible={actionModalVisible}
      transparent
      animationType="fade"
      onRequestClose={() => setActionModalVisible(false)}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setActionModalVisible(false)}
      >
        <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
          <Text style={[styles.modalTitle, { color: textColor }]}>
            {selectedContact?.nickname || selectedContact?.contactUser?.name || 'Contact'}
          </Text>

          {/* Send Message */}
          <TouchableOpacity
            style={styles.modalAction}
            onPress={() => selectedContact && handleSendMessage(selectedContact)}
          >
            <Ionicons name="chatbubble-outline" size={22} color={primaryColor} />
            <Text style={[styles.modalActionText, { color: textColor }]}>Send Message</Text>
          </TouchableOpacity>

          {/* Delete */}
          <TouchableOpacity
            style={styles.modalAction}
            onPress={() => selectedContact && handleDelete(selectedContact)}
          >
            <Ionicons name="trash-outline" size={22} color={dangerColor} />
            <Text style={[styles.modalActionText, { color: dangerColor }]}>Delete Contact</Text>
          </TouchableOpacity>

          {/* Block */}
          <TouchableOpacity
            style={styles.modalAction}
            onPress={() => selectedContact && handleBlock(selectedContact)}
          >
            <Ionicons name="ban-outline" size={22} color={dangerColor} />
            <Text style={[styles.modalActionText, { color: dangerColor }]}>Block Contact</Text>
          </TouchableOpacity>

          {/* Cancel */}
          <TouchableOpacity
            style={[styles.modalCancel, { borderTopColor: borderColor }]}
            onPress={() => setActionModalVisible(false)}
          >
            <Text style={[styles.modalCancelText, { color: mutedColor }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  // Loading state
  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor }]}>
        <ActivityIndicator size="large" color={primaryColor} />
      </View>
    );
  }

  // Empty state
  if (contacts.length === 0) {
    return (
      <View style={[styles.centerContainer, { backgroundColor }]}>
        <Ionicons name="people-outline" size={48} color={mutedColor} />
        <Text style={[styles.emptyText, { color: mutedColor }]}>No contacts yet</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <FlatList
        data={contacts}
        keyExtractor={(item) => item.id}
        renderItem={renderContactItem}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchContacts();
        }}
      />
      {renderActionModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { marginTop: 12, fontSize: 15 },
  contactItem: {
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
  avatarImage: { width: 48, height: 48, borderRadius: 24 },
  avatarText: { color: '#FFF', fontSize: 18, fontWeight: '600' },
  contactInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  contactName: { fontSize: 16, fontWeight: '600' },
  contactRole: { fontSize: 13, marginTop: 2 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: { width: '80%', borderRadius: 12, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center', marginBottom: 16 },
  modalAction: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  modalActionText: { fontSize: 16, marginLeft: 12 },
  modalCancel: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, marginTop: 8 },
  modalCancelText: { fontSize: 16, textAlign: 'center' },
});

