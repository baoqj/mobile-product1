/**
 * 视频评论组件
 * - 显示评论列表（按时间倒序，最新评论在上方）
 * - 发布评论（支持表情符号）
 * - 懒加载（每次 20 条）
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/src/store/auth-store';
import { useThemeStore } from '@/src/store/theme-store';
import { useTranslation } from '@/src/i18n';
import Colors from '@/constants/Colors';
import { API_URL } from '@/src/config/api';

interface Comment {
  id: string;
  videoId: string;
  userId: string;
  content: string;
  createdAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string;
  };
}

interface VideoCommentsProps {
  videoId: string;
  onCommentCountChange?: (count: number) => void;
}

// 使用统一的 API URL (已包含 /api/v1 前缀)
const API_BASE_URL = API_URL;
const PAGE_SIZE = 20;

export function VideoComments({ videoId, onCommentCountChange }: VideoCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const router = useRouter();
  const { t } = useTranslation();
  const { sessionToken, isAuthenticated } = useAuthStore();
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;

  // 获取评论列表
  const fetchComments = useCallback(async (reset = false) => {
    if (loading || loadingMore) return;
    
    const currentOffset = reset ? 0 : offset;
    if (reset) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/videos/${videoId}/comments?limit=${PAGE_SIZE}&offset=${currentOffset}`
      );

      if (!response.ok) {
        console.log(`Comments API returned ${response.status}`);
        // 不显示错误提示，静默处理
        return;
      }

      const result = await response.json();

      if (result.success) {
        const newComments = result.data || [];
        if (reset) {
          setComments(newComments);
        } else {
          setComments(prev => [...prev, ...newComments]);
        }
        setHasMore(result.pagination?.hasMore ?? newComments.length === PAGE_SIZE);
        setOffset(currentOffset + newComments.length);
      }
    } catch (error) {
      // 静默处理错误，不显示给用户
      console.log('Failed to fetch comments (silently handled):', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [videoId, offset, loading, loadingMore]);

  // 初始加载
  useEffect(() => {
    fetchComments(true);
  }, [videoId]);

  // 发布评论
  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;
    if (!isAuthenticated || !sessionToken) {
      Alert.alert('Please log in', 'You need to log in to post a comment.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/videos/${videoId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      const result = await response.json();

      if (result.success) {
        // 将新评论添加到列表顶部
        setComments(prev => [result.data, ...prev]);
        setNewComment('');
        // 通知父组件评论数量变化
        if (onCommentCountChange && result.commentsCount !== undefined) {
          onCommentCountChange(result.commentsCount);
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to post comment');
      }
    } catch (error) {
      console.error('Failed to post comment:', error);
      Alert.alert('Error', 'Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  // 加载更多
  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      fetchComments(false);
    }
  };

  // 格式化时间
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // 渲染单条评论
  const renderComment = ({ item }: { item: Comment }) => (
    <View style={[styles.commentItem, { borderBottomColor: colors.border }]}>
      <View style={[styles.avatar, { backgroundColor: colors.tint }]}>
        {item.user?.avatarUrl ? (
          <Image source={{ uri: item.user.avatarUrl }} style={styles.avatarImage} />
        ) : (
          <Text style={styles.avatarText}>
            {item.user?.firstName?.[0] || 'U'}
          </Text>
        )}
      </View>
      <View style={styles.commentContent}>
        <View style={styles.commentHeader}>
          <Text style={[styles.userName, { color: colors.text }]}>
            {item.user ? `${item.user.firstName} ${item.user.lastName}` : 'Anonymous'}
          </Text>
          <Text style={[styles.commentTime, { color: colors.textSecondary }]}>
            {formatTime(item.createdAt)}
          </Text>
        </View>
        <Text style={[styles.commentText, { color: colors.text }]}>{item.content}</Text>
      </View>
    </View>
  );

  // 渲染列表底部加载指示器
  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color={colors.tint} />
      </View>
    );
  };

  // 渲染空状态
  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="chatbubble-outline" size={48} color={colors.textSecondary} />
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          No comments yet. Be the first to comment!
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={100}
    >
      {/* 评论输入框 - 在顶部 */}
      {isAuthenticated ? (
        <View style={[styles.inputContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <TextInput
            style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
            placeholder="Write a comment... 😊"
            placeholderTextColor={colors.textSecondary}
            value={newComment}
            onChangeText={setNewComment}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity
            style={[styles.sendButton, { backgroundColor: colors.tint, opacity: newComment.trim() ? 1 : 0.5 }]}
            onPress={handleSubmitComment}
            disabled={!newComment.trim() || submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={18} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.loginPromptContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Text style={[styles.loginPromptText, { color: colors.textSecondary }]}>
            {t('common.loginToComment')}
          </Text>
          <TouchableOpacity
            style={[styles.loginPromptButton, { backgroundColor: colors.tint }]}
            onPress={() => router.push('/(tabs)/login')}
          >
            <Text style={styles.loginPromptButtonText}>{t('common.login')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 评论列表 */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      ) : (
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id}
          renderItem={renderComment}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={comments.length === 0 ? styles.emptyList : undefined}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 100,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  loginPromptContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 1,
  },
  loginPromptText: {
    fontSize: 14,
    flex: 1,
  },
  loginPromptButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    marginLeft: 12,
  },
  loginPromptButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingFooter: {
    paddingVertical: 16,
    alignItems: 'center',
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
    textAlign: 'center',
  },
  emptyList: {
    flexGrow: 1,
  },
  commentItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 13,
    fontWeight: '600',
  },
  commentTime: {
    fontSize: 11,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

