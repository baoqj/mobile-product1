/**
 * Moments 动态列表组件
 * 显示用户的视频动态
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  Dimensions,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import { useThemeColor } from '@/components/Themed';
import { useAuthStore } from '@/src/store/auth-store';
import { handleError } from '@/src/utils/error-handler';
import { API_BASE_URL } from '@/src/config/api';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface MomentItem {
  id: string;
  userId: string;
  type: string;
  title: string | null;
  description: string | null;
  videoId: string | null;
  thumbnailUrl: string | null;
  duration: number | null;
  visibility: string;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
  user?: {
    id: string;
    email: string;
    name: string | null;
    image: string | null;
  };
}

// Keep FeedList as an alias for backward compatibility, but prefer MomentsList
export function MomentsList() {
  const { sessionToken, user } = useAuthStore();
  const [moments, setMoments] = useState<MomentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // 发布相关状态
  const [postText, setPostText] = useState('');
  const [selectedVideo, setSelectedVideo] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const [showComposer, setShowComposer] = useState(false);

  // 菜单相关状态
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedMoment, setSelectedMoment] = useState<MomentItem | null>(null);
  const [hiddenMomentIds, setHiddenMomentIds] = useState<Set<string>>(new Set());
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');

  // 获取 Moments 列表
  const fetchMoments = useCallback(async () => {
    try {
      console.log('[MomentsList] Fetching moments...');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (sessionToken) {
        headers['Authorization'] = `Bearer ${sessionToken}`;
      }

      // API still uses /feed endpoint for now
      const response = await fetch(`${API_BASE_URL}/api/v1/feed`, { headers });
      if (response.ok) {
        const result = await response.json();
        console.log('[MomentsList] Response:', JSON.stringify(result).slice(0, 200));
        const momentsList = result.data || result.feeds || result.moments || [];
        console.log('[MomentsList] Moments count:', momentsList.length);
        setMoments(momentsList);
      } else {
        console.log('[MomentsList] Error response:', response.status);
      }
    } catch (error) {
      handleError(error, 'fetchMoments');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    fetchMoments();
  }, [fetchMoments]);

  // 选择或拍摄视频
  const handlePickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your media library');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      quality: 1,
      videoMaxDuration: 60,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedVideo(result.assets[0]);
      setShowComposer(true);
    }
  };

  const handleRecordVideo = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your camera');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      quality: 1,
      videoMaxDuration: 60,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedVideo(result.assets[0]);
      setShowComposer(true);
    }
  };

  // 发布 Moment
  const handlePost = async () => {
    if (!postText.trim() && !selectedVideo) {
      Alert.alert('Empty post', 'Please add some text or a video');
      return;
    }

    if (!sessionToken) {
      Alert.alert('Login required', 'Please login to post');
      return;
    }

    setIsPosting(true);
    try {
      // API still uses /feed endpoint for now
      const response = await fetch(`${API_BASE_URL}/api/v1/feed`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          type: selectedVideo ? 'video' : 'text',
          title: postText.slice(0, 100), // 标题取前100字
          description: postText,
          thumbnailUrl: selectedVideo?.uri, // 暂时使用本地URI作为缩略图
        }),
      });

      if (response.ok) {
        // 成功发布，刷新列表
        setPostText('');
        setSelectedVideo(null);
        setShowComposer(false);
        fetchMoments();
        Alert.alert('Success', 'Your moment has been published! 🎉');
      } else {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Failed to post');
      }
    } catch (error) {
      console.error('[MomentsList] Post error:', error);
      Alert.alert('Error', 'Failed to publish your moment. Please try again.');
    } finally {
      setIsPosting(false);
    }
  };

  const handleCancelPost = () => {
    setPostText('');
    setSelectedVideo(null);
    setShowComposer(false);
  };

  // 打开菜单（获取按钮位置）
  const handleOpenMenu = (moment: MomentItem, event: any) => {
    // 获取点击按钮的位置
    event.target.measure((_x: number, _y: number, width: number, height: number, pageX: number, pageY: number) => {
      setMenuPosition({
        top: pageY + height - 26,
        right: SCREEN_WIDTH - pageX - width,
      });
      setSelectedMoment(moment);
      setMenuVisible(true);
    });
  };

  // 关闭菜单
  const handleCloseMenu = () => {
    setMenuVisible(false);
    setSelectedMoment(null);
  };

  // 屏蔽/举报 Moment（本地隐藏，数据库保留）
  const handleBlockOrReport = (action: 'block' | 'report') => {
    if (!selectedMoment) return;

    const actionText = action === 'block' ? 'Block' : 'Report';
    const confirmMessage = action === 'block'
      ? 'Are you sure you want to block this content? You will no longer see it in your moments.'
      : 'Are you sure you want to report this content? Our team will review it.';

    Alert.alert(
      `${actionText} Content`,
      confirmMessage,
      [
        { text: 'Cancel', style: 'cancel', onPress: handleCloseMenu },
        {
          text: actionText,
          style: 'destructive',
          onPress: () => {
            // 添加到隐藏列表
            setHiddenMomentIds(prev => new Set([...prev, selectedMoment.id]));
            handleCloseMenu();
            Alert.alert(
              'Done',
              action === 'block'
                ? 'Content has been blocked.'
                : 'Thank you for reporting. We will review this content.'
            );
          },
        },
      ]
    );
  };

  // 删除自己的 Moment（从数据库删除）
  const handleDeleteMoment = async () => {
    if (!selectedMoment || !sessionToken) return;

    Alert.alert(
      'Delete Moment',
      'Are you sure you want to delete this moment? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel', onPress: handleCloseMenu },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // API still uses /feed endpoint for now
              const response = await fetch(`${API_BASE_URL}/api/v1/feed/${selectedMoment.id}`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${sessionToken}`,
                },
              });

              if (response.ok) {
                // 从列表中移除
                setMoments(prev => prev.filter(m => m.id !== selectedMoment.id));
                handleCloseMenu();
                Alert.alert('Done', 'Your moment has been deleted.');
              } else {
                throw new Error('Failed to delete');
              }
            } catch (error) {
              console.error('[MomentsList] Delete error:', error);
              handleCloseMenu();
              Alert.alert('Error', 'Failed to delete moment. Please try again.');
            }
          },
        },
      ]
    );
  };

  // 格式化时间
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  // 渲染 Moment 项
  const renderMomentItem = ({ item }: { item: MomentItem }) => {
    // 如果该 Moment 已被屏蔽，不渲染
    if (hiddenMomentIds.has(item.id)) {
      return null;
    }

    const userName = item.user?.name || item.user?.email?.split('@')[0] || 'Unknown';

    return (
      <View style={[styles.momentCard, { backgroundColor: cardColor }]}>
        {/* Header */}
        <View style={styles.momentHeader}>
          <View style={[styles.avatar, { backgroundColor: primaryColor }]}>
            {item.user?.image ? (
              <Image source={{ uri: item.user.image }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
            )}
          </View>
          <View style={styles.headerInfo}>
            <Text style={[styles.userName, { color: textColor }]}>{userName}</Text>
            <Text style={[styles.timeText, { color: mutedColor }]}>{formatTime(item.createdAt)}</Text>
          </View>

          {/* 三点菜单按钮 */}
          <TouchableOpacity
            style={styles.menuButton}
            onPress={(e) => handleOpenMenu(item, e)}
            activeOpacity={0.7}
          >
            <Ionicons name="ellipsis-vertical" size={20} color={mutedColor} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        {item.title && (
          <Text style={[styles.title, { color: textColor }]}>{item.title}</Text>
        )}
        {item.description && (
          <Text style={[styles.description, { color: mutedColor }]}>{item.description}</Text>
        )}

        {/* Video Thumbnail */}
        {item.thumbnailUrl && (
          <View style={styles.videoContainer}>
            <Image source={{ uri: item.thumbnailUrl }} style={styles.thumbnail} />
            <View style={styles.playButton}>
              <Ionicons name="play" size={32} color="#FFFFFF" />
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="heart-outline" size={22} color={mutedColor} />
            <Text style={[styles.actionText, { color: mutedColor }]}>{item.likesCount}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="chatbubble-outline" size={20} color={mutedColor} />
            <Text style={[styles.actionText, { color: mutedColor }]}>{item.commentsCount}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="share-outline" size={22} color={mutedColor} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // 渲染菜单弹窗
  const renderMenuModal = () => {
    if (!selectedMoment) return null;
    const isOwnPost = user?.id === selectedMoment.userId;

    return (
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseMenu}
      >
        <Pressable style={styles.modalOverlay} onPress={handleCloseMenu}>
          <View style={[styles.menuContainer, { backgroundColor: cardColor, top: menuPosition.top, right: menuPosition.right }]}>
            {isOwnPost ? (
              // 自己的动态：显示删除选项
              <TouchableOpacity
                style={styles.menuItem}
                onPress={handleDeleteMoment}
                activeOpacity={0.7}
              >
                <Ionicons name="trash-outline" size={22} color="#FF3B30" />
                <Text style={[styles.menuItemText, { color: '#FF3B30' }]}>Delete</Text>
              </TouchableOpacity>
            ) : (
              // 别人的帖子：显示屏蔽和举报选项
              <>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => handleBlockOrReport('block')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="eye-off-outline" size={22} color={textColor} />
                  <Text style={[styles.menuItemText, { color: textColor }]}>Block</Text>
                </TouchableOpacity>
                <View style={[styles.menuDivider, { backgroundColor: borderColor }]} />
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => handleBlockOrReport('report')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="flag-outline" size={22} color="#FF9500" />
                  <Text style={[styles.menuItemText, { color: '#FF9500' }]}>Report</Text>
                </TouchableOpacity>
              </>
            )}
            <View style={[styles.menuDivider, { backgroundColor: borderColor }]} />
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleCloseMenu}
              activeOpacity={0.7}
            >
              <Ionicons name="close-outline" size={22} color={mutedColor} />
              <Text style={[styles.menuItemText, { color: mutedColor }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    );
  };

  // 渲染发布输入框
  const renderComposer = () => {
    const userName = user?.email?.split('@')[0] || 'User';

    return (
      <View style={[styles.composerContainer, { backgroundColor: cardColor, borderBottomColor: borderColor }]}>
        {/* 简洁输入行 */}
        {!showComposer ? (
          <TouchableOpacity
            style={styles.composerTrigger}
            onPress={() => setShowComposer(true)}
          >
            <View style={[styles.composerAvatar, { backgroundColor: primaryColor }]}>
              <Text style={styles.composerAvatarText}>{userName.charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={[styles.composerPlaceholder, { color: mutedColor }]}>
              Share what's on your mind... 📹
            </Text>
            <View style={styles.composerQuickActions}>
              <TouchableOpacity onPress={handleRecordVideo} style={styles.quickActionBtn}>
                <Ionicons name="videocam" size={22} color={primaryColor} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handlePickVideo} style={styles.quickActionBtn}>
                <Ionicons name="images" size={22} color={primaryColor} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ) : (
          /* 展开的发布区域 */
          <View style={styles.composerExpanded}>
            {/* 视频预览 */}
            {selectedVideo && (
              <View style={styles.videoPreviewContainer}>
                <Video
                  source={{ uri: selectedVideo.uri }}
                  style={styles.videoPreview}
                  resizeMode={ResizeMode.COVER}
                  shouldPlay={false}
                  isMuted
                />
                <TouchableOpacity
                  style={styles.removeVideoBtn}
                  onPress={() => setSelectedVideo(null)}
                >
                  <Ionicons name="close-circle" size={28} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            )}

            {/* 文字输入 */}
            <TextInput
              style={[styles.composerInput, { color: textColor, borderColor }]}
              placeholder="Add a description... ✨"
              placeholderTextColor={mutedColor}
              value={postText}
              onChangeText={setPostText}
              multiline
              maxLength={500}
            />

            {/* 操作按钮 */}
            <View style={styles.composerActions}>
              <View style={styles.mediaActions}>
                <TouchableOpacity onPress={handleRecordVideo} style={styles.mediaBtn}>
                  <Ionicons name="videocam-outline" size={24} color={primaryColor} />
                </TouchableOpacity>
                <TouchableOpacity onPress={handlePickVideo} style={styles.mediaBtn}>
                  <Ionicons name="images-outline" size={24} color={primaryColor} />
                </TouchableOpacity>
              </View>
              <View style={styles.postActions}>
                <TouchableOpacity onPress={handleCancelPost} style={styles.cancelBtn}>
                  <Text style={[styles.cancelText, { color: mutedColor }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.postBtn, { backgroundColor: primaryColor, opacity: isPosting ? 0.6 : 1 }]}
                  onPress={handlePost}
                  disabled={isPosting}
                >
                  {isPosting ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.postBtnText}>Post</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    );
  };

  // Loading state
  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        {renderComposer()}
        <View style={[styles.centerContainer, { backgroundColor }]}>
          <ActivityIndicator size="large" color={primaryColor} />
        </View>
      </View>
    );
  }

  // Empty state
  if (moments.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        {renderComposer()}
        <View style={[styles.centerContainer, { backgroundColor }]}>
          <Ionicons name="videocam-outline" size={48} color={mutedColor} />
          <Text style={[styles.emptyText, { color: mutedColor }]}>No moments yet</Text>
          <Text style={[styles.emptySubText, { color: mutedColor }]}>Be the first to share! 🚀</Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={100}
    >
      <FlatList
        data={moments}
        keyExtractor={(item) => item.id}
        renderItem={renderMomentItem}
        ListHeaderComponent={renderComposer}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchMoments();
        }}
        contentContainerStyle={styles.listContent}
        stickyHeaderIndices={[0]}
      />
      {renderMenuModal()}
    </KeyboardAvoidingView>
  );
}

// Keep FeedList as an alias for backward compatibility
export const FeedList = MomentsList;

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingBottom: 12 },
  emptyText: { fontSize: 16, marginTop: 12 },
  emptySubText: { fontSize: 14, marginTop: 4 },
  momentCard: { marginHorizontal: 12, marginTop: 12, borderRadius: 12, overflow: 'hidden' },
  momentHeader: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  avatarImage: { width: 40, height: 40, borderRadius: 20 },
  avatarText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  headerInfo: { marginLeft: 12, flex: 1 },
  userName: { fontSize: 15, fontWeight: '600' },
  timeText: { fontSize: 12, marginTop: 2 },
  title: { fontSize: 16, fontWeight: '600', paddingHorizontal: 12, marginBottom: 4 },
  description: { fontSize: 14, paddingHorizontal: 12, marginBottom: 8 },
  videoContainer: { width: SCREEN_WIDTH - 24, height: (SCREEN_WIDTH - 24) * 0.5625, position: 'relative' },
  thumbnail: { width: '100%', height: '100%' },
  playButton: {
    position: 'absolute', top: '50%', left: '50%',
    transform: [{ translateX: -24 }, { translateY: -24 }],
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center'
  },
  actions: { flexDirection: 'row', padding: 12, gap: 24 },
  actionButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: 14 },
  // Composer 样式
  composerContainer: { padding: 12, borderBottomWidth: 1 },
  composerTrigger: { flexDirection: 'row', alignItems: 'center' },
  composerAvatar: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  composerAvatarText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  composerPlaceholder: { flex: 1, marginLeft: 12, fontSize: 15 },
  composerQuickActions: { flexDirection: 'row', gap: 8 },
  quickActionBtn: { padding: 8 },
  composerExpanded: { gap: 12 },
  videoPreviewContainer: { width: '100%', height: 160, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  videoPreview: { width: '100%', height: '100%' },
  removeVideoBtn: { position: 'absolute', top: 8, right: 8 },
  composerInput: {
    minHeight: 60, maxHeight: 120, fontSize: 15,
    borderWidth: 1, borderRadius: 12, padding: 12,
    textAlignVertical: 'top',
  },
  composerActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mediaActions: { flexDirection: 'row', gap: 12 },
  mediaBtn: { padding: 8 },
  postActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  cancelText: { fontSize: 15 },
  postBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, minWidth: 70, alignItems: 'center' },
  postBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  // 菜单按钮样式
  menuButton: { padding: 8 },
  // 菜单弹窗样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  menuContainer: {
    position: 'absolute',
    width: 160,
    borderRadius: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  menuItemText: { fontSize: 16, fontWeight: '500' },
  menuDivider: { height: 1, marginHorizontal: 12 },
});

