/**
 * 全屏图片查看器组件
 * 点击图片放大全屏显示，再次点击返回
 */

import React, { useState } from 'react';
import {
  Modal,
  View,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ImageViewerProps {
  visible: boolean;
  imageUrl: string;
  onClose: () => void;
}

export function ImageViewer({ visible, imageUrl, onClose }: ImageViewerProps) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const handleLoad = () => {
    setLoading(false);
    setError(false);
  };

  const handleError = () => {
    setLoading(false);
    setError(true);
  };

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
        {loading && (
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
          style={styles.image}
          resizeMode="contain"
          onLoad={handleLoad}
          onError={handleError}
        />
      </TouchableOpacity>
    </Modal>
  );
}

// Hook for image viewer state
export function useImageViewer() {
  const [visible, setVisible] = useState(false);
  const [imageUrl, setImageUrl] = useState('');

  const openImage = (url: string) => {
    setImageUrl(url);
    setVisible(true);
  };

  const closeImage = () => {
    setVisible(false);
  };

  return { visible, imageUrl, openImage, closeImage };
}

const styles = StyleSheet.create({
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
  image: {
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

