import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Job } from '../types';
import { useThemeColor } from '@/components/Themed';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_HORIZONTAL_MARGIN = 12;
const CARD_WIDTH = SCREEN_WIDTH - CARD_HORIZONTAL_MARGIN * 2;
const MAX_CARD_HEIGHT = SCREEN_HEIGHT * 0.8;
const CARD_BORDER_RADIUS = 12;

// Parse aspect ratio string (e.g., "16:9", "9:16") to number
const parseAspectRatio = (aspectRatio?: string): number => {
  if (!aspectRatio) return 2 / 3; // Default to 2:3

  const value = aspectRatio.trim();

  if (value.includes(':') || value.includes('/')) {
    const parts = value.split(/[:/]/);
    if (parts.length === 2) {
      const width = parseFloat(parts[0]);
      const height = parseFloat(parts[1]);
      if (!isNaN(width) && !isNaN(height) && height > 0) return width / height;
    }
  }

  if (/^\d*\.?\d+$/.test(value)) {
    const decimalValue = parseFloat(value);
    if (!Number.isNaN(decimalValue) && decimalValue > 0) return decimalValue;
  }

  return 2 / 3;
};

interface VideoCardProps {
  job: Job;
  onPress?: () => void; // 点击文字部分跳转详情页
  onVideoPress?: () => void; // 点击视频播放视频
  onLike?: () => void;
  onSave?: () => void;
}

const VideoCard: React.FC<VideoCardProps> = ({
  job,
  onPress,
  onVideoPress,
  onLike,
  onSave,
}) => {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  // Calculate video height based on aspect ratio
  const aspectRatio = parseAspectRatio(job.aspectRatio);
  const videoHeight = Math.round(CARD_WIDTH / aspectRatio);

  // Calculate max video height (card height limit minus estimated minimum content height)
  const estimatedMinContentHeight = 150; // Minimum space for content below video
  const maxVideoHeight = MAX_CARD_HEIGHT - estimatedMinContentHeight;

  // Clamp video height to ensure card doesn't exceed max height
  const clampedVideoHeight = Math.min(videoHeight, maxVideoHeight);

  // Theme colors
  const cardColor = useThemeColor({}, 'card');
  const cardAltColor = useThemeColor({}, 'cardAlt');
  const textColor = useThemeColor({}, 'text');
  const textSecondary = useThemeColor({}, 'textSecondary');
  const borderColor = useThemeColor({}, 'border');
  const primaryColor = useThemeColor({}, 'primary');

  const handleLike = () => {
    setIsLiked(!isLiked);
    onLike?.();
  };

  const handleSave = () => {
    setIsSaved(!isSaved);
    onSave?.();
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: cardColor,
          borderColor,
          maxHeight: MAX_CARD_HEIGHT,
        }
      ]}
    >
      {/* 视频区域 - 点击播放视频 */}
      <TouchableOpacity
        style={[
          styles.videoContainer,
          {
            backgroundColor: cardAltColor,
            height: clampedVideoHeight,
          }
        ]}
        onPress={onVideoPress}
        activeOpacity={0.9}
      >
        {imageLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={primaryColor} />
          </View>
        )}
        <Image
          source={{
            uri: job.thumbnailUrl || job.company?.logo || 'https://via.placeholder.com/400x600',
          }}
          style={styles.video}
          resizeMode="cover"
          onLoadEnd={() => setImageLoading(false)}
        />
        <View style={styles.playButton}>
          <Text style={styles.playIcon}>▶️</Text>
        </View>
      </TouchableOpacity>

      {/* 文字区域 - 点击跳转详情页 */}
      <TouchableOpacity
        style={styles.content}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View style={styles.header}>
          <View style={styles.companyInfo}>
            <Text style={[styles.jobTitle, { color: textColor }]} numberOfLines={2}>
              {job.title}
            </Text>
            <Text style={[styles.companyName, { color: textSecondary }]} numberOfLines={1}>
              {job.company?.name}
            </Text>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: cardColor, borderColor }]}
              onPress={handleLike}
            >
              <Text style={styles.actionIcon}>
                {isLiked ? '❤️' : '🤍'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: cardColor, borderColor }]}
              onPress={handleSave}
            >
              <Text style={styles.actionIcon}>
                {isSaved ? '⭐' : '☆'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.details}>
          <View style={styles.detailItem}>
            <Text style={styles.detailIcon}>📍</Text>
            <Text style={[styles.detailText, { color: textSecondary }]} numberOfLines={1}>
              {job.location}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailIcon}>💰</Text>
            <Text style={[styles.detailText, { color: textSecondary }]} numberOfLines={1}>
              {job.salary}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailIcon}>🏷️</Text>
            <Text style={[styles.detailText, { color: textSecondary }]} numberOfLines={1}>
              {job.jobType}
            </Text>
          </View>
        </View>

        <Text style={[styles.description, { color: textSecondary }]} numberOfLines={2}>
          {job.description}
        </Text>

        <View style={styles.footer}>
          <View style={styles.tags}>
            {job.requiredSkills?.slice(0, 2).map((skill, index) => (
              <View key={index} style={[styles.tag, { backgroundColor: cardColor, borderColor }]}>
                <Text style={[styles.tagText, { color: textSecondary }]}>{skill}</Text>
              </View>
            ))}
            {job.requiredSkills && job.requiredSkills.length > 2 && (
              <View style={[styles.tag, { backgroundColor: cardColor, borderColor }]}>
                <Text style={[styles.tagText, { color: textSecondary }]}>
                  +{job.requiredSkills.length - 2}
                </Text>
              </View>
            )}
          </View>
          <TouchableOpacity style={[styles.applyButton, { backgroundColor: primaryColor }]}>
            <Text style={styles.applyButtonText}>Apply</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: CARD_BORDER_RADIUS,
    marginHorizontal: CARD_HORIZONTAL_MARGIN,
    marginVertical: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
  },
  videoContainer: {
    position: 'relative',
    width: '100%',
    // height is now dynamic, set via inline style
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -24,
    marginTop: -24,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    fontSize: 24,
  },
  content: {
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  companyInfo: {
    flex: 1,
    marginRight: 8,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  companyName: {
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 16,
  },
  details: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  detailIcon: {
    fontSize: 12,
  },
  detailText: {
    fontSize: 12,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tags: {
    flexDirection: 'row',
    gap: 6,
    flex: 1,
  },
  tag: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '500',
  },
  applyButton: {
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  applyButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default VideoCard;
