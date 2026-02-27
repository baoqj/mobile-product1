/**
 * 自定义图片附件组件
 * 点击图片在 App 内全屏显示，而不是跳转浏览器
 */

import React, { useState } from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Modal,
  ActivityIndicator,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gallery, useMessageContext } from 'stream-chat-expo';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ImageViewerModalProps {
  visible: boolean;
  imageUrl: string;
  onClose: () => void;
}

function ImageViewerModal({ visible, imageUrl, onClose }: ImageViewerModalProps) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        {/* Close button */}
        <TouchableOpacity
          style={[styles.closeButton, { top: insets.top + 10 }]}
          onPress={onClose}
        >
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Loading indicator */}
        {loading && !error && (
          <ActivityIndicator size="large" color="#FFFFFF" style={styles.loader} />
        )}

        {/* Error state */}
        {error && (
          <View style={styles.errorContainer}>
            <Ionicons name="image-outline" size={64} color="#666" />
            <Text style={styles.errorText}>Failed to load image</Text>
          </View>
        )}

        {/* Image */}
        <Image
          source={{ uri: imageUrl }}
          style={styles.fullImage}
          resizeMode="contain"
          onLoad={() => { setLoading(false); setError(false); }}
          onError={() => { setLoading(false); setError(true); }}
        />
      </TouchableOpacity>
    </Modal>
  );
}

/**
 * 自定义附件组件
 * 拦截图片点击，使用内置查看器而不是 Linking.openURL
 */
export function CustomAttachment() {
  const { message } = useMessageContext();
  const [viewerVisible, setViewerVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');

  // 检查是否有图片附件
  const imageAttachments = message?.attachments?.filter(
    (att) => att.type === 'image' && (att.image_url || att.thumb_url || att.asset_url)
  ) || [];

  // 如果没有图片附件，使用默认的 Gallery 组件
  if (imageAttachments.length === 0) {
    return <Gallery />;
  }

  const handleImagePress = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    setViewerVisible(true);
  };

  return (
    <View>
      {/* 渲染图片附件 */}
      {imageAttachments.map((attachment, index) => {
        const imageUrl = attachment.image_url || attachment.thumb_url || attachment.asset_url || '';
        return (
          <TouchableOpacity
            key={`${attachment.image_url}-${index}`}
            onPress={() => handleImagePress(imageUrl)}
            activeOpacity={0.9}
          >
            <Image
              source={{ uri: imageUrl }}
              style={styles.attachmentImage}
              resizeMode="cover"
            />
          </TouchableOpacity>
        );
      })}

      {/* 渲染非图片附件 - 使用 Gallery 组件 */}
      {(message?.attachments?.filter((att) => att.type !== 'image').length ?? 0) > 0 && (
        <Gallery />
      )}

      {/* 图片查看器 Modal */}
      <ImageViewerModal
        visible={viewerVisible}
        imageUrl={selectedImage}
        onClose={() => setViewerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  attachmentImage: {
    width: SCREEN_WIDTH * 0.6,
    height: SCREEN_WIDTH * 0.6,
    borderRadius: 12,
    marginVertical: 4,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: 16,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.8,
  },
  loader: {
    position: 'absolute',
  },
  errorContainer: {
    position: 'absolute',
    alignItems: 'center',
  },
  errorText: {
    color: '#666',
    marginTop: 12,
    fontSize: 16,
  },
});

