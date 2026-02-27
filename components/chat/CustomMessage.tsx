/**
 * 自定义消息组件
 * 包装 Stream Chat 的 MessageSimple 组件，支持自定义消息类型
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MessageSimple, useMessageContext } from 'stream-chat-expo';
import { CustomMessageCard } from './CustomMessageCard';
import { JobUmiMessageData, JobUmiMessageType } from '@/src/services/stream-chat';

/**
 * 检查消息是否包含 JobUmi 自定义数据
 */
function isJobUmiMessage(message: any): message is { extraData: JobUmiMessageData } {
  const validTypes: JobUmiMessageType[] = ['job_offer', 'candidate_profile', 'video_resume'];
  return (
    message?.extraData?.type &&
    validTypes.includes(message.extraData.type as JobUmiMessageType)
  );
}

/**
 * 自定义消息组件
 * 如果消息包含 JobUmi 自定义数据，渲染卡片；否则使用默认渲染
 */
export function CustomMessage() {
  const { message } = useMessageContext();

  // 检查是否有自定义 JobUmi 数据
  if (isJobUmiMessage(message)) {
    return (
      <View style={styles.container}>
        <CustomMessageCard data={message.extraData as JobUmiMessageData} />
      </View>
    );
  }

  // 默认使用 Stream 的 MessageSimple 组件
  return <MessageSimple />;
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});

