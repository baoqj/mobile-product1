/**
 * CustomChannelPreview - 自定义频道预览组件
 * 支持长按菜单：删除聊天记录、置顶/取消置顶
 */

import React, { useCallback, useState } from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  Modal,
  Alert,
} from 'react-native';
import { ChannelPreviewMessenger, ChannelPreviewMessengerProps } from 'stream-chat-expo';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PINNED_CHANNELS_KEY = '@pinned_channels';

interface CustomChannelPreviewProps extends ChannelPreviewMessengerProps {
  isPinned?: boolean;
  onPinChange?: (channelId: string, isPinned: boolean) => void;
  onChannelHidden?: (channelId: string) => void;
}

export function CustomChannelPreview(props: CustomChannelPreviewProps) {
  const { channel, isPinned = false, onPinChange, onChannelHidden, ...rest } = props;
  const { t } = useTranslation();
  const [menuVisible, setMenuVisible] = useState(false);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');
  const dangerColor = '#FF3B30';

  // 长按处理
  const handleLongPress = useCallback(() => {
    setMenuVisible(true);
  }, []);

  // 删除聊天记录
  const handleDelete = useCallback(async () => {
    setMenuVisible(false);
    
    Alert.alert(
      t('chat.deleteChat'),
      t('chat.deleteChatConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              // 隐藏频道（清除历史记录）
              await channel.hide(undefined, true);
              onChannelHidden?.(channel.cid);
            } catch (error) {
              console.error('Failed to hide channel:', error);
              Alert.alert(t('common.error'), t('chat.deleteError'));
            }
          },
        },
      ]
    );
  }, [channel, onChannelHidden, t]);

  // 置顶/取消置顶
  const handleTogglePin = useCallback(async () => {
    setMenuVisible(false);
    const newPinned = !isPinned;
    onPinChange?.(channel.cid, newPinned);
  }, [channel.cid, isPinned, onPinChange]);

  return (
    <>
      <TouchableOpacity
        onLongPress={handleLongPress}
        delayLongPress={500}
        activeOpacity={0.7}
        style={[
          styles.previewContainer,
          isPinned && { backgroundColor: '#F5F5F5' },
        ]}
      >
        {isPinned && (
          <View style={styles.pinnedIndicator}>
            <Ionicons name="pin" size={12} color={mutedColor} />
          </View>
        )}
        <ChannelPreviewMessenger channel={channel} {...rest} />
      </TouchableOpacity>

      {/* 长按菜单 Modal */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View style={[styles.menuContainer, { backgroundColor: cardColor }]}>
            {/* 置顶/取消置顶 */}
            <TouchableOpacity
              style={[styles.menuItem, { borderBottomColor: borderColor }]}
              onPress={handleTogglePin}
            >
              <Ionicons
                name={isPinned ? 'pin-outline' : 'pin'}
                size={20}
                color={primaryColor}
              />
              <Text style={[styles.menuItemText, { color: textColor }]}>
                {isPinned ? t('chat.unpin') : t('chat.pin')}
              </Text>
            </TouchableOpacity>

            {/* 删除聊天记录 */}
            <TouchableOpacity style={styles.menuItem} onPress={handleDelete}>
              <Ionicons name="trash-outline" size={20} color={dangerColor} />
              <Text style={[styles.menuItemText, { color: dangerColor }]}>
                {t('chat.deleteChat')}
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  previewContainer: {
    position: 'relative',
  },
  pinnedIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    width: 200,
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  menuItemText: {
    fontSize: 16,
    marginLeft: 12,
  },
});

