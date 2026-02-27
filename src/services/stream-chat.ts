/**
 * Stream Chat Service Layer
 * 共享聊天客户端逻辑，支持 Expo 移动端和 Next.js Web 端
 */

import { StreamChat, Channel } from 'stream-chat';
import { useAuthStore } from '@/src/store/auth-store';
import { API_BASE_URL, API_ENDPOINTS, buildApiUrl } from '@/src/config/api';

// Stream API Key - 从后端获取或使用环境变量
let cachedApiKey: string | null = null;

// Stream Chat 客户端单例
let chatClient: StreamChat | null = null;

export interface StreamUser {
  id: string;
  name: string;
  image?: string;
  role?: 'recruiter' | 'candidate' | 'admin';
  company?: string;
}

// 自定义消息类型
export type JobUmiMessageType = 'job_offer' | 'candidate_profile' | 'video_resume';

export interface JobUmiMessageData {
  type: JobUmiMessageType;
  jobId?: string;
  candidateId?: string;
  videoResumeId?: string;
  title?: string;
  description?: string;
  thumbnail?: string;
}

/**
 * 从后端获取 Stream Chat API Key
 */
async function fetchStreamApiKey(): Promise<string> {
  if (cachedApiKey) {
    return cachedApiKey;
  }

  // 首先尝试使用环境变量
  const envApiKey = process.env.EXPO_PUBLIC_STREAM_API_KEY;
  if (envApiKey) {
    cachedApiKey = envApiKey;
    return envApiKey;
  }

  // 从后端获取 API Key
  try {
    const configUrl = buildApiUrl(API_ENDPOINTS.chat.config);
    console.log('[Stream] Fetching API key from:', configUrl);

    const response = await fetch(configUrl);
    if (response.ok) {
      const data = await response.json();
      if (data.apiKey && data.configured) {
        cachedApiKey = data.apiKey;
        console.log('[Stream] API key fetched successfully');
        return data.apiKey;
      }
    }
  } catch (error) {
    console.error('[Stream] Failed to fetch API key:', error);
  }

  throw new Error('Stream Chat API key not available. Please configure EXPO_PUBLIC_STREAM_API_KEY or ensure backend is properly configured.');
}

/**
 * 获取 Stream Chat 客户端
 * 注意：如果客户端尚未初始化，会创建一个临时客户端
 * 建议在使用前先调用 initializeStreamClient() 确保 API Key 已获取
 */
export function getStreamClient(): StreamChat {
  if (!chatClient) {
    // 使用缓存的 API Key 或环境变量
    const apiKey = cachedApiKey || process.env.EXPO_PUBLIC_STREAM_API_KEY;
    if (apiKey) {
      chatClient = new StreamChat(apiKey);
      console.log('[Stream] Client created with API key');
    } else {
      // 创建一个占位符客户端，稍后会被重新初始化
      // 注意：这个客户端不能用于实际连接
      console.warn('[Stream] Creating placeholder client without API key - call initializeStreamClient() before connecting');
      chatClient = new StreamChat('placeholder');
    }
  }
  return chatClient;
}

/**
 * 初始化 Stream Chat 客户端（异步获取 API Key）
 * 这是连接前必须调用的方法
 */
export async function initializeStreamClient(): Promise<StreamChat> {
  const apiKey = await fetchStreamApiKey();

  // 检查现有客户端的 API Key 是否正确
  const currentKey = (chatClient as any)?.key;

  if (!chatClient || currentKey !== apiKey || currentKey === 'placeholder') {
    // 如果有旧客户端且已连接，先断开
    if (chatClient?.userID) {
      console.log('[Stream] Disconnecting old client before reinitializing');
      await chatClient.disconnectUser();
    }

    // 创建新客户端
    chatClient = new StreamChat(apiKey);
    console.log('[Stream] Client initialized with API key:', apiKey.substring(0, 4) + '...');
  }

  return chatClient;
}

/**
 * 检查客户端是否已连接
 */
export function isClientConnected(): boolean {
  return chatClient?.userID !== undefined;
}

/**
 * 从后端获取 Stream Token 并连接用户
 */
export async function connectStreamUser(user: StreamUser): Promise<void> {
  // 首先确保客户端已初始化（获取 API Key）
  const client = await initializeStreamClient();

  // 如果已经连接了相同用户，直接返回
  if (client.userID === user.id) {
    console.log('[Stream] User already connected:', user.id);
    return;
  }

  // 如果连接了不同用户，先断开
  if (client.userID) {
    await client.disconnectUser();
  }

  // 获取 session token 用于后端认证
  const sessionToken = useAuthStore.getState().getSessionToken();
  console.log('[Stream] Session token available:', !!sessionToken, sessionToken ? `${sessionToken.substring(0, 20)}...` : 'null');

  if (!sessionToken) {
    throw new Error('No session token available. Please login first.');
  }

  // 从后端获取 Stream Token
  const tokenUrl = buildApiUrl(API_ENDPOINTS.chat.token);
  console.log('[Stream] Fetching token from:', tokenUrl);

  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${sessionToken}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('[Stream] Token fetch failed:', response.status, errorData);
    throw new Error(errorData.error || `Failed to get chat token: ${response.status}`);
  }

  const data = await response.json();
  const token = data.token;

  if (!token) {
    throw new Error('No token received from server');
  }

  // 如果后端返回了 apiKey，更新缓存
  if (data.apiKey) {
    cachedApiKey = data.apiKey;
    console.log('[Stream] API Key updated from token response');
  }

  // 连接到 Stream
  await client.connectUser(
    {
      id: user.id,
      name: user.name,
      image: user.image,
    },
    token
  );

  console.log('[Stream] User connected successfully:', user.id);
}

/**
 * 断开 Stream 连接
 */
export async function disconnectStreamUser(): Promise<void> {
  if (chatClient?.userID) {
    await chatClient.disconnectUser();
    console.log('[Stream] User disconnected');
  }
}

/**
 * 更新当前用户的 Stream Chat 信息（如头像、名称）
 * 用于用户更新头像后同步到 Stream Chat
 */
export async function updateStreamUserInfo(updates: { name?: string; image?: string }): Promise<void> {
  const client = getStreamClient();
  const currentUserId = client.userID;

  if (!currentUserId) {
    console.log('[Stream] User not connected, skipping update');
    return;
  }

  try {
    await client.partialUpdateUser({
      id: currentUserId,
      set: updates,
    });
    console.log('[Stream] User info updated:', updates);
  } catch (error) {
    console.error('[Stream] Failed to update user info:', error);
    throw error;
  }
}

/**
 * 创建或获取 1v1 私聊 Channel
 * 优先查找已存在的频道，避免创建重复频道
 */
export async function getOrCreateDirectChannel(
  otherUserId: string,
  _otherUserName?: string
): Promise<Channel> {
  const client = getStreamClient();
  const currentUserId = client.userID;

  if (!currentUserId) {
    throw new Error('User not connected to Stream');
  }

  try {
    // 1. 先查询是否已存在与该用户的直接消息频道
    const filter = {
      type: 'messaging',
      members: { $eq: [currentUserId, otherUserId] },
    };

    const existingChannels = await client.queryChannels(
      filter as any,
      { last_message_at: -1 }, // 按最后消息时间降序
      { limit: 1 }
    );

    if (existingChannels.length > 0) {
      // 2. 如果已存在频道，直接返回该频道
      console.log(`Found existing channel with user ${otherUserId}: ${existingChannels[0].cid}`);
      await existingChannels[0].watch();
      return existingChannels[0];
    }

    // 3. 如果不存在，创建新频道
    console.log(`Creating new channel with user ${otherUserId}`);
    const channel = client.channel('messaging', {
      members: [currentUserId, otherUserId],
    });

    await channel.watch();
    return channel;
  } catch (error) {
    console.error('Error in getOrCreateDirectChannel:', error);
    // 降级处理：直接使用 SDK 默认行为
    const channel = client.channel('messaging', {
      members: [currentUserId, otherUserId],
    });
    await channel.watch();
    return channel;
  }
}

/**
 * 创建或获取 Job Offer 相关的聊天 Channel
 */
export async function getOrCreateJobChannel(
  jobId: string,
  jobTitle: string,
  memberIds: string[]
): Promise<Channel> {
  const client = getStreamClient();

  const channel = client.channel('messaging', `job-${jobId}`, {
    members: memberIds,
  } as any);

  await channel.watch();

  // Set channel name after creation if not set
  const channelData = channel.data as any;
  if (!channelData?.name) {
    await channel.updatePartial({ set: { name: `Job: ${jobTitle}` } as any });
  }

  return channel;
}

// =====================================================
// Chat Link API - 用于创建和发送自定义消息卡片
// =====================================================

export interface ChatLinkData {
  id: string;
  type: JobUmiMessageType;
  resourceId: string;
  title: string | null;
  description: string | null;
  thumbnail: string | null;
  metadata: Record<string, any> | null;
}

/**
 * 创建聊天链接 (调用后端 API)
 * 用于生成 Job Offer、Candidate Profile、Video Resume 的可分享链接
 */
export async function createChatLink(
  type: JobUmiMessageType,
  resourceId: string
): Promise<ChatLinkData> {
  const sessionToken = useAuthStore.getState().getSessionToken();
  if (!sessionToken) {
    throw new Error('No session token available');
  }

  const response = await fetch(buildApiUrl(API_ENDPOINTS.chat.link), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${sessionToken}`,
    },
    body: JSON.stringify({ type, resourceId }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Failed to create chat link');
  }

  return response.json();
}

/**
 * 获取聊天链接详情
 */
export async function getChatLinkDetails(linkId: string): Promise<ChatLinkData> {
  const response = await fetch(buildApiUrl(API_ENDPOINTS.chat.linkById(linkId)));

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Failed to get chat link');
  }

  return response.json();
}

/**
 * 发送包含自定义卡片的消息到 Channel
 */
export async function sendCustomCardMessage(
  channel: Channel,
  type: JobUmiMessageType,
  resourceId: string,
  optionalText?: string
): Promise<void> {
  // 首先创建链接以获取预览信息
  const linkData = await createChatLink(type, resourceId);

  // 构建消息的 extraData
  const extraData: JobUmiMessageData = {
    type,
    title: linkData.title || undefined,
    description: linkData.description || undefined,
    thumbnail: linkData.thumbnail || undefined,
  };

  // 根据类型设置对应的 ID
  switch (type) {
    case 'job_offer':
      extraData.jobId = resourceId;
      break;
    case 'candidate_profile':
      extraData.candidateId = resourceId;
      break;
    case 'video_resume':
      extraData.videoResumeId = resourceId;
      break;
  }

  // 发送消息
  await channel.sendMessage({
    text: optionalText || getDefaultCardText(type, linkData.title),
    extraData,
  } as any);
}

/**
 * 获取卡片消息的默认文本
 */
function getDefaultCardText(type: JobUmiMessageType, title?: string | null): string {
  switch (type) {
    case 'job_offer':
      return title ? `📋 Check out this job: ${title}` : '📋 Check out this job opportunity!';
    case 'candidate_profile':
      return title ? `👤 Take a look at this candidate: ${title}` : '👤 Take a look at this candidate!';
    case 'video_resume':
      return '🎬 Watch this video resume!';
  }
}

/**
 * 便捷方法：发送 Job Offer 卡片
 */
export async function sendJobOfferCard(
  channel: Channel,
  jobId: string,
  customText?: string
): Promise<void> {
  return sendCustomCardMessage(channel, 'job_offer', jobId, customText);
}

/**
 * 便捷方法：发送候选人资料卡片
 */
export async function sendCandidateProfileCard(
  channel: Channel,
  profileId: string,
  customText?: string
): Promise<void> {
  return sendCustomCardMessage(channel, 'candidate_profile', profileId, customText);
}

/**
 * 便捷方法：发送视频简历卡片
 */
export async function sendVideoResumeCard(
  channel: Channel,
  videoId: string,
  customText?: string
): Promise<void> {
  return sendCustomCardMessage(channel, 'video_resume', videoId, customText);
}

/**
 * 隐藏与指定用户的直接消息频道
 * 注意：Stream Chat 不允许普通用户删除频道，只能隐藏
 * @param otherUserId 对方用户ID
 * @param clearHistory 是否清除历史消息（仅对当前用户）
 * @returns 是否成功隐藏
 */
export async function deleteDirectChannel(otherUserId: string, clearHistory: boolean = true): Promise<boolean> {
  const client = getStreamClient();
  const currentUserId = client.userID;

  if (!currentUserId) {
    console.warn('User not connected to Stream');
    return false;
  }

  try {
    // 查询与该用户的直接消息频道
    const filter = {
      type: 'messaging',
      members: { $eq: [currentUserId, otherUserId] },
    };

    const channels = await client.queryChannels(filter as any, {}, { limit: 10 });

    if (channels.length > 0) {
      // 隐藏所有找到的频道（包括重复的）
      for (const channel of channels) {
        // hide() 会从用户的频道列表中隐藏此频道
        // clearHistory: true 会清除该用户的消息历史
        await channel.hide(undefined, clearHistory);
        console.log(`Hidden direct channel ${channel.cid} with user ${otherUserId}`);
      }
      return true;
    }

    console.log(`No direct channel found with user ${otherUserId}`);
    return false;
  } catch (error) {
    console.error('Error hiding direct channel:', error);
    return false;
  }
}

/**
 * 清理重复的直接消息频道
 * 对于每个联系人，只保留最新的一个频道，隐藏其他重复的
 * 注意：Stream Chat 不允许普通用户删除频道，只能隐藏
 * @returns 隐藏的重复频道数量
 */
export async function cleanupDuplicateChannels(): Promise<number> {
  const client = getStreamClient();
  const currentUserId = client.userID;

  if (!currentUserId) {
    console.warn('User not connected to Stream');
    return 0;
  }

  try {
    // 查询所有直接消息频道
    const filter = {
      type: 'messaging',
      members: { $in: [currentUserId] },
    };

    const channels = await client.queryChannels(
      filter as any,
      { last_message_at: -1 }, // 按最后消息时间降序
      { limit: 100 }
    );

    // 按成员组合分组
    const channelsByMembers = new Map<string, typeof channels>();

    for (const channel of channels) {
      const members = (channel.state.members ? Object.keys(channel.state.members) : []).sort().join(',');

      if (!channelsByMembers.has(members)) {
        channelsByMembers.set(members, []);
      }
      channelsByMembers.get(members)!.push(channel);
    }

    let hiddenCount = 0;

    // 对于每个成员组合，保留第一个（最新的），隐藏其他的
    for (const [members, memberChannels] of channelsByMembers) {
      if (memberChannels.length > 1) {
        console.log(`Found ${memberChannels.length} duplicate channels for members: ${members}`);

        // 跳过第一个（最新的），隐藏其他的
        for (let i = 1; i < memberChannels.length; i++) {
          try {
            // 使用 hide() 代替 delete()，清除历史消息
            await memberChannels[i].hide(undefined, true);
            hiddenCount++;
            console.log(`Hidden duplicate channel: ${memberChannels[i].cid}`);
          } catch (error) {
            console.error(`Failed to hide channel ${memberChannels[i].cid}:`, error);
          }
        }
      }
    }

    console.log(`Cleanup complete. Hidden ${hiddenCount} duplicate channels.`);
    return hiddenCount;
  } catch (error) {
    console.error('Error cleaning up duplicate channels:', error);
    return 0;
  }
}
