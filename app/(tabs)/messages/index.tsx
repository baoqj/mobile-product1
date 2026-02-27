import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useCallback, useState, useRef, useEffect } from 'react';
import { ChannelList } from 'stream-chat-expo';
import { Channel as ChannelType } from 'stream-chat';
import { useTranslation } from '@/src/i18n';
import { useAuthStore } from '@/src/store/auth-store';
import { useChatStore } from '@/src/store/chat-store';
import { getStreamClient, cleanupDuplicateChannels, isClientConnected } from '@/src/services/stream-chat';
import { AppHeader } from '@/components/AppHeader';
import { useThemeColor } from '@/components/Themed';
import { ContactList } from '@/components/ContactList';
import { MomentsList } from '@/components/MomentsList';
import { CustomPreviewAvatar, CustomChannelPreview } from '@/components/chat';
import { LoginPrompt } from '@/components/LoginPrompt';
import { GestureHandlerRootView, PanGestureHandler, PanGestureHandlerGestureEvent, State } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PINNED_CHANNELS_KEY = '@pinned_channels';

type TabType = 'chat' | 'contact' | 'moments';
// 暂时隐藏 Moments 标签页，只显示 Chat 和 Contact
const TABS: TabType[] = ['chat', 'contact'];
const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function MessagesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { isConnected, isConnecting, setCurrentChannel } = useChatStore();
  const chatClient = getStreamClient();
  const [activeTab, setActiveTab] = useState<TabType>('chat');
  const [pinnedChannels, setPinnedChannels] = useState<Set<string>>(new Set());
  const [refreshKey, setRefreshKey] = useState(0);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');

  // 加载置顶频道列表
  useEffect(() => {
    const loadPinnedChannels = async () => {
      try {
        const stored = await AsyncStorage.getItem(PINNED_CHANNELS_KEY);
        if (stored) {
          setPinnedChannels(new Set(JSON.parse(stored)));
        }
      } catch (error) {
        console.error('Failed to load pinned channels:', error);
      }
    };
    loadPinnedChannels();
  }, []);

  // 清理重复频道（仅在首次连接时执行一次）
  const hasCleanedUp = useRef(false);
  useEffect(() => {
    if (isConnected && isClientConnected() && !hasCleanedUp.current) {
      hasCleanedUp.current = true;
      // 在后台静默清理重复频道
      cleanupDuplicateChannels().catch(console.error);
    }
  }, [isConnected]);

  // 处理置顶状态变更
  const handlePinChange = useCallback(async (channelId: string, isPinned: boolean) => {
    setPinnedChannels(prev => {
      const newSet = new Set(prev);
      if (isPinned) {
        newSet.add(channelId);
      } else {
        newSet.delete(channelId);
      }
      // 保存到 AsyncStorage
      AsyncStorage.setItem(PINNED_CHANNELS_KEY, JSON.stringify([...newSet])).catch(console.error);
      return newSet;
    });
    // 刷新列表以重新排序
    setRefreshKey(prev => prev + 1);
  }, []);

  // 处理频道隐藏
  const handleChannelHidden = useCallback((channelId: string) => {
    // 从置顶列表中移除
    setPinnedChannels(prev => {
      const newSet = new Set(prev);
      newSet.delete(channelId);
      AsyncStorage.setItem(PINNED_CHANNELS_KEY, JSON.stringify([...newSet])).catch(console.error);
      return newSet;
    });
    // 刷新列表
    setRefreshKey(prev => prev + 1);
  }, []);

  // 滑动切换 Tab 逻辑
  const handleSwipe = useCallback((direction: 'left' | 'right') => {
    const currentIndex = TABS.indexOf(activeTab);
    if (direction === 'left' && currentIndex < TABS.length - 1) {
      // 左滑 -> 下一个 Tab
      setActiveTab(TABS[currentIndex + 1]);
    } else if (direction === 'right' && currentIndex > 0) {
      // 右滑 -> 上一个 Tab
      setActiveTab(TABS[currentIndex - 1]);
    }
  }, [activeTab]);

  // 滑动手势处理 (必须在所有条件返回之前定义)
  const onGestureEvent = useCallback((event: PanGestureHandlerGestureEvent) => {
    // 只在手势结束时处理
    if (event.nativeEvent.state === State.END) {
      const { translationX, velocityX } = event.nativeEvent;
      const swipeThreshold = 50; // 滑动阈值
      const velocityThreshold = 500; // 速度阈值

      if (translationX < -swipeThreshold || velocityX < -velocityThreshold) {
        // 左滑
        handleSwipe('left');
      } else if (translationX > swipeThreshold || velocityX > velocityThreshold) {
        // 右滑
        handleSwipe('right');
      }
    }
  }, [handleSwipe]);

  // 处理 channel 选择
  const handleChannelSelect = useCallback((channel: ChannelType) => {
    setCurrentChannel(channel as any);
    router.push(`/(tabs)/messages/${channel.cid}` as any);
  }, [router, setCurrentChannel]);

  // 自定义 Preview 组件包装器 (必须在条件返回之前定义)
  const PreviewWrapper = useCallback((props: any) => (
    <CustomChannelPreview
      {...props}
      isPinned={pinnedChannels.has(props.channel.cid)}
      onPinChange={handlePinChange}
      onChannelHidden={handleChannelHidden}
    />
  ), [pinnedChannels, handlePinChange, handleChannelHidden]);

  // 自定义排序：置顶频道优先 (必须在条件返回之前定义)
  const customSort = useCallback((channels: ChannelType[]) => {
    return [...channels].sort((a, b) => {
      const aPinned = pinnedChannels.has(a.cid);
      const bPinned = pinnedChannels.has(b.cid);

      // 置顶的排在前面
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;

      // 相同置顶状态，按最后消息时间排序
      const aTime = a.state.last_message_at ? new Date(a.state.last_message_at).getTime() : 0;
      const bTime = b.state.last_message_at ? new Date(b.state.last_message_at).getTime() : 0;
      return bTime - aTime;
    });
  }, [pinnedChannels]);

  // 如果未登录，显示登录提示
  if (!isAuthenticated || !user) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <AppHeader />
        <LoginPrompt
          title={t('messages.loginRequired')}
          subtitle={t('messages.loginSubtitle')}
        />
      </View>
    );
  }

  // 如果正在连接 Stream Chat
  if (isConnecting) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <AppHeader />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={primaryColor} />
          <Text style={[styles.loadingText, { color: mutedColor }]}>
            Connecting...
          </Text>
        </View>
      </View>
    );
  }

  // 如果未连接到 Stream Chat
  if (!isConnected || !chatClient.userID) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <AppHeader />
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyTitle, { color: textColor }]}>
            Connection Error
          </Text>
          <Text style={[styles.emptySubtitle, { color: mutedColor }]}>
            Unable to connect to chat service
          </Text>
        </View>
      </View>
    );
  }

  // Stream ChannelList 过滤器 - 只显示当前用户参与的 channels
  const filters = {
    type: 'messaging',
    members: { $in: [chatClient.userID] },
  };

  const sort = { last_message_at: -1 as const };

  // 渲染 Tab 切换按钮
  const renderTabButton = (tab: TabType, label: string) => {
    const isActive = activeTab === tab;
    return (
      <TouchableOpacity
        key={tab}
        style={[
          styles.tabButton,
          isActive && { borderBottomColor: primaryColor, borderBottomWidth: 2 },
        ]}
        onPress={() => setActiveTab(tab)}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.tabButtonText,
            { color: isActive ? primaryColor : mutedColor },
            isActive && styles.tabButtonTextActive,
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  // 渲染 Chat 内容
  const renderChatContent = () => (
    <View style={styles.channelListContainer} key={refreshKey}>
      <ChannelList
        filters={filters}
        sort={sort}
        onSelect={handleChannelSelect}
        Preview={PreviewWrapper}
        PreviewAvatar={CustomPreviewAvatar}
        EmptyStateIndicator={() => (
          <View style={styles.emptyListContainer}>
            <Text style={[styles.emptyListText, { color: mutedColor }]}>
              No conversations yet
            </Text>
          </View>
        )}
      />
    </View>
  );

  // 渲染 Contact 内容 (通讯录)
  const renderContactContent = () => <ContactList />;

  // 渲染 Moments 内容 (动态)
  const renderMomentsContent = () => <MomentsList />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={[styles.container, { backgroundColor }]}>
        <AppHeader />

        {/* Tab 切换栏 - 紧贴 AppHeader 下方 */}
        <View style={[styles.tabContainer, { borderBottomColor: borderColor }]}>
          {renderTabButton('chat', 'Chat')}
          {renderTabButton('contact', 'Contact')}
          {/* 暂时隐藏 Moments 标签页 */}
          {/* {renderTabButton('moments', 'Moments')} */}
        </View>

        {/* Tab 内容区域 - 支持左右滑动 */}
        <PanGestureHandler
          onHandlerStateChange={onGestureEvent}
          activeOffsetX={[-20, 20]}
        >
          <Animated.View style={styles.content}>
            {activeTab === 'chat' && renderChatContent()}
            {activeTab === 'contact' && renderContactContent()}
            {/* 暂时隐藏 Moments 内容 */}
            {/* {activeTab === 'moments' && renderMomentsContent()} */}
          </Animated.View>
        </PanGestureHandler>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingHorizontal: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
  tabButtonTextActive: {
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  channelListContainer: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    marginBottom: 32,
    textAlign: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  emptyListContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyListText: {
    fontSize: 15,
    textAlign: 'center',
  },
});
