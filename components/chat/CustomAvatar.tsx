/**
 * 自定义头像组件
 * 使用单色背景替代 Stream Chat 默认的渐变头像
 */

import React from 'react';
import { View, Text, Image, StyleSheet, ViewStyle } from 'react-native';
import { useThemeColor } from '@/components/Themed';

interface CustomAvatarProps {
  image?: string;
  name?: string;
  size?: number;
  containerStyle?: ViewStyle;
}

// 根据名字生成一致的颜色（单色，非渐变）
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
  
  // 使用名字的字符码生成一致的索引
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

export const CustomAvatar: React.FC<CustomAvatarProps> = ({
  image,
  name = '',
  size = 40,
  containerStyle,
}) => {
  const backgroundColor = getColorFromName(name);
  
  // 检查是否是 Stream Chat 的默认渐变头像 URL
  const isDefaultAvatar = !image || 
    image.includes('getstream.io/random') || 
    image.includes('getstream.imgix.net');

  if (!isDefaultAvatar && image) {
    // 使用用户自定义头像
    return (
      <View style={[styles.container, { width: size, height: size }, containerStyle]}>
        <Image
          source={{ uri: image }}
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
        containerStyle,
      ]}
    >
      <Text
        style={[
          styles.initials,
          { fontSize: size * 0.4 },
        ]}
      >
        {getInitials(name)}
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

export default CustomAvatar;

