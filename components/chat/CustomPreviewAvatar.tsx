/**
 * 自定义 ChannelList 头像组件
 * 使用单色背景替代 Stream Chat 默认的渐变头像
 */

import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import type { ChannelAvatarProps } from 'stream-chat-expo';

// 根据名字生成一致的单色背景
const getColorFromName = (name: string): string => {
  const colors = [
    '#3498db', // 蓝色
    '#9b59b6', // 紫色
    '#1abc9c', // 青绿色
    '#f39c12', // 橙色
    '#e74c3c', // 红色
    '#2ecc71', // 绿色
    '#34495e', // 深灰蓝
    '#16a085', // 深青色
    '#27ae60', // 深绿色
    '#8e44ad', // 深紫色
  ];
  
  if (!name) return colors[0];
  
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
};

// 获取名字的首字母
const getInitials = (name: string): string => {
  if (!name) return '?';
  
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

// 检查是否是 Stream Chat 的默认渐变头像 URL
const isDefaultStreamAvatar = (url: string | undefined): boolean => {
  if (!url) return true;
  return url.includes('getstream.io/random') || 
         url.includes('getstream.imgix.net') ||
         url.includes('random_png') ||
         url.includes('random_svg');
};

export const CustomPreviewAvatar: React.FC<ChannelAvatarProps> = ({ channel, size = 40 }) => {
  // 获取频道成员信息
  const members = Object.values(channel.state.members || {});
  const otherMember = members.find(m => m.user_id !== channel._client.userID);

  // 获取显示名称和头像 - 使用类型断言处理 Stream Chat 类型
  const channelData = channel.data as any;
  const displayName = channelData?.name ||
                      otherMember?.user?.name ||
                      otherMember?.user?.id ||
                      'Unknown';
  const imageUrl = channelData?.image || otherMember?.user?.image;
  
  const backgroundColor = getColorFromName(displayName);

  // 如果有自定义头像且不是 Stream 默认头像
  if (imageUrl && !isDefaultStreamAvatar(imageUrl)) {
    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <Image
          source={{ uri: imageUrl }}
          style={[
            styles.image,
            { width: size, height: size, borderRadius: size / 2 },
          ]}
        />
      </View>
    );
  }

  // 使用单色背景 + 首字母作为默认头像
  return (
    <View
      style={[
        styles.container,
        styles.placeholder,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
        },
      ]}
    >
      <Text
        style={[
          styles.initials,
          { fontSize: size * 0.4 },
        ]}
      >
        {getInitials(displayName)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    backgroundColor: '#ececec',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default CustomPreviewAvatar;

