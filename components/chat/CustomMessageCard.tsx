/**
 * 自定义消息卡片组件
 * 用于渲染 JobOffer、CandidateProfile、VideoResume 链接
 */

import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { JobUmiMessageData, JobUmiMessageType } from '@/src/services/stream-chat';

interface CustomMessageCardProps {
  data: JobUmiMessageData;
}

export function CustomMessageCard({ data }: CustomMessageCardProps) {
  const router = useRouter();
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const primaryColor = useThemeColor({}, 'primary');

  const handlePress = () => {
    switch (data.type) {
      case 'job_offer':
        if (data.jobId) {
          // 跳转到视频详情页
          router.push({
            pathname: '/(tabs)/home/[jobId]',
            params: { jobId: data.jobId },
          } as any);
        }
        break;
      case 'candidate_profile':
        if (data.candidateId) {
          router.push(`/(tabs)/profile/candidate/${data.candidateId}` as any);
        }
        break;
      case 'video_resume':
        if (data.videoResumeId) {
          // 视频简历也跳转到视频详情页
          router.push({
            pathname: '/(tabs)/home/[jobId]',
            params: { jobId: data.videoResumeId },
          } as any);
        }
        break;
    }
  };

  const getCardConfig = () => {
    switch (data.type) {
      case 'job_offer':
        return {
          icon: 'briefcase' as const,
          label: 'Job Offer',
          color: '#4CAF50',
        };
      case 'candidate_profile':
        return {
          icon: 'person' as const,
          label: 'Candidate Profile',
          color: '#2196F3',
        };
      case 'video_resume':
        return {
          icon: 'videocam' as const,
          label: 'Video Resume',
          color: '#FF5722',
        };
      default:
        return {
          icon: 'link' as const,
          label: 'Link',
          color: primaryColor,
        };
    }
  };

  const config = getCardConfig();

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: cardColor, borderColor: config.color }]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: config.color }]}>
        <Ionicons name={config.icon} size={24} color="#FFFFFF" />
      </View>
      
      <View style={styles.content}>
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: config.color }]}>{config.label}</Text>
          <Ionicons name="chevron-forward" size={16} color={mutedColor} />
        </View>
        
        {data.title && (
          <Text style={[styles.title, { color: textColor }]} numberOfLines={2}>
            {data.title}
          </Text>
        )}
        
        {data.description && (
          <Text style={[styles.description, { color: mutedColor }]} numberOfLines={2}>
            {data.description}
          </Text>
        )}
      </View>
      
      {data.thumbnail && (
        <Image
          source={{ uri: data.thumbnail }}
          style={styles.thumbnail}
          resizeMode="cover"
        />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 12,
    borderLeftWidth: 4,
    padding: 12,
    marginVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginLeft: 12,
  },
});

