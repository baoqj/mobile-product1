import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useVideoStore } from '@/src/store/video-store';
import { useJobOffersStore } from '@/src/store/job-offers-store';
import { useApplicationStore } from '@/src/store/application-store';
import { useTranslation } from '@/src/i18n';
import { useThemeColor } from '@/components/Themed';
import { useThemeStore } from '@/src/store/theme-store';
import { getJobById } from '@/src/services/api';
import { R2_CONFIG } from '@/src/config/api';

const { width } = Dimensions.get('window');

export default function OfferDetailScreen() {
  const params = useLocalSearchParams<{ offerId: string }>();
  const { offerId } = params;
  const router = useRouter();
  const [isPlaying, setIsPlaying] = useState(false);
  const [offer, setOffer] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const videoRef = useRef<Video>(null);
  const { t } = useTranslation();
  const primaryColor = useThemeColor({}, 'primary');
  const { isDark } = useThemeStore();

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const borderColor = isDark ? '#333' : '#E5E5E5';

  // Stores
  const { isMuted, toggleMute, toggleLike, isLiked, initialize } = useVideoStore();
  const { getOfferById, updateOffer, deleteOffer } = useJobOffersStore();
  const { receivedApplications, loadJobApplications } = useApplicationStore();

  // Get actual applicants count from applications store (exclude withdrawn)
  const actualApplicantsCount = offerId
    ? (receivedApplications[offerId]?.filter((app: any) => app.status !== 'withdrawn')?.length || 0)
    : 0;

  // Load offer data from store or API
  useEffect(() => {
    initialize();
    loadOfferData();
    // Also load applications to get accurate count
    if (offerId) {
      loadJobApplications(offerId);
    }
  }, [offerId]);

  // 🔥 Sync actual applicants count to job-offers-store when it changes
  useEffect(() => {
    if (offerId && actualApplicantsCount > 0) {
      const storeOffer = getOfferById(offerId);
      if (storeOffer && storeOffer.applicants !== actualApplicantsCount) {
        console.log(`🔄 [OFFER] Syncing applicants count: ${storeOffer.applicants} -> ${actualApplicantsCount}`);
        updateOffer(offerId, { applicants: actualApplicantsCount });
      }
    }
  }, [offerId, actualApplicantsCount, getOfferById, updateOffer]);

  const loadOfferData = async () => {
    setIsLoading(true);
    try {
      // Always fetch from API to get the latest applicationsCount
      console.log('🌐 [OFFER] Fetching from API:', offerId);
      const apiOffer = await getJobById(offerId);
      if (apiOffer) {
        console.log('✅ [OFFER] Loaded from API:', apiOffer.title, 'applicationsCount:', apiOffer.applicationsCount);
        // Normalize the data structure - map applicationsCount to applicants
        const normalizedOffer = {
          ...apiOffer,
          applicants: apiOffer.applicationsCount || 0,
        };
        setOffer(normalizedOffer);
      } else {
        // Fallback to local store if API fails
        const localOffer = getOfferById(offerId);
        if (localOffer) {
          console.log('📦 [OFFER] Found in local store:', localOffer.title);
          setOffer(localOffer);
        }
      }
    } catch (error) {
      console.error('❌ [OFFER] Failed to load from API:', error);
      // Fallback to local store
      const localOffer = getOfferById(offerId);
      if (localOffer) {
        console.log('📦 [OFFER] Fallback to local store:', localOffer.title);
        setOffer(localOffer);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Generate video URL from R2 videoUrl or fallback to streamUid / videoId
  const getVideoUrl = () => {
    if (!offer) return null;
    // Priority: videoUrl (R2) > videoUri > streamUid (Cloudflare Stream) > construct from videoId
    if (offer.videoUrl) {
      console.log('🎬 [VIDEO] Using R2 video URL:', offer.videoUrl);
      return offer.videoUrl;
    }
    if (offer.videoUri) {
      console.log('🎬 [VIDEO] Using local video URI:', offer.videoUri);
      return offer.videoUri;
    }
    if (offer.streamUid) {
      console.log('⚠️ [VIDEO] Falling back to Cloudflare Stream URL');
      return `https://customer-2cdfhbjy2vn7chf3.cloudflarestream.com/${offer.streamUid}/manifest/video.m3u8`;
    }
    // 🔥 Fallback: construct R2 URL from videoId when videoUrl wasn't saved during job creation
    if (offer.videoId) {
      const fallbackUrl = `${R2_CONFIG.publicBaseUrl}/${R2_CONFIG.paths.jd.video}/${offer.videoId}.mp4`;
      console.log('🎬 [VIDEO] Constructing R2 URL from videoId:', fallbackUrl);
      return fallbackUrl;
    }
    return null;
  };

  const videoUrl = getVideoUrl();

  // Local state for Open to Apply toggle
  const [isOpenToApply, setIsOpenToApply] = useState(false);

  // Update isOpenToApply when offer loads
  useEffect(() => {
    if (offer) {
      setIsOpenToApply(offer.status === 'published' || offer.status === 'Open');
    }
  }, [offer]);

  if (isLoading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor }]}>
        <ActivityIndicator size="large" color={primaryColor} />
        <Text style={[styles.loadingText, { color: mutedColor }]}>Loading...</Text>
      </View>
    );
  }

  if (!offer) {
    return (
      <View style={[styles.centerContainer, { backgroundColor }]}>
        <Ionicons name="alert-circle-outline" size={64} color={mutedColor} />
        <Text style={[styles.errorText, { color: textColor }]}>Offer not found</Text>
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: primaryColor }]}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handlePlayVideo = () => {
    console.log(`🎬 [VIDEO] ${isPlaying ? 'Pausing' : 'Playing'} video for offer ${offerId}`);
    if (isPlaying) {
      videoRef.current?.pauseAsync();
    } else {
      videoRef.current?.playAsync();
    }
    setIsPlaying(!isPlaying);
  };

  const handleToggleOpenToApply = async () => {
    const newStatus = isOpenToApply ? 'closed' : 'published';
    setIsOpenToApply(!isOpenToApply);

    // Update in store
    await updateOffer(offerId, { status: newStatus });

    console.log(`🔄 [STATUS] Offer ${offerId} status changed to ${newStatus}`);
  };

  const handleEdit = () => {
    console.log(`✏️ [EDIT] Editing offer ${offerId}`);
    console.log('🎯 [EDIT] Navigating to edit-job page...');
    // Navigate to dedicated edit page
    router.push({
      pathname: '/(tabs)/post/recruiter/edit-job',
      params: { jobId: offerId },
    } as any);
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Job Offer',
      'Are you sure you want to delete this job offer? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            console.log(`🗑️ [DELETE] Deleting offer ${offerId}`);
            await deleteOffer(offerId);
            console.log('✅ [DELETE] Offer deleted successfully');
            Alert.alert('Success', 'Job offer deleted successfully', [
              {
                text: 'OK',
                onPress: () => router.back(),
              },
            ]);
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      {/* Back Button - 扩展到顶部，无 Logo 标题栏 */}
      <View style={[styles.subHeader, { backgroundColor, borderBottomColor: borderColor }]}>
        <TouchableOpacity
          style={styles.backButtonRow}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={textColor} />
          <Text style={[styles.backButtonText, { color: textColor }]}>{t('common.back')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Video Section */}
        {videoUrl && (
          <View style={styles.videoSection}>
            <Video
              ref={videoRef}
              source={{ uri: videoUrl }}
              style={styles.video}
              resizeMode={ResizeMode.CONTAIN}
              isLooping
              shouldPlay={isPlaying}
              isMuted={isMuted}
              useNativeControls={false}
              onError={(error) => console.log('Video error:', error, 'URL:', videoUrl)}
            />

            {/* Video Controls Overlay */}
            <TouchableOpacity
              style={styles.videoTapOverlay}
              activeOpacity={1}
              onPress={handlePlayVideo}
            >
              {!isPlaying && (
                <View style={styles.playButtonLarge}>
                  <Ionicons name="play" size={50} color="white" />
                </View>
              )}

              {/* Mute Button */}
              <TouchableOpacity
                style={styles.muteBtn}
                onPress={(e: any) => { e?.stopPropagation?.(); toggleMute(); }}
                activeOpacity={0.8}
              >
                <View style={styles.muteBtnContainer}>
                  <Ionicons
                    name={isMuted ? "volume-mute" : "volume-high"}
                    size={20}
                    color="#fff"
                  />
                </View>
              </TouchableOpacity>

              {/* Action Buttons */}
              <View style={styles.videoActionButtons}>
                <TouchableOpacity
                  style={styles.videoActionBtn}
                  onPress={(e: any) => { e?.stopPropagation?.(); toggleLike(offerId); }}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={isLiked(offerId) ? "heart" : "heart-outline"}
                    size={28}
                    color={isLiked(offerId) ? "#FF3B30" : "#fff"}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.videoActionBtn}
                  onPress={(e: any) => { e?.stopPropagation?.(); }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="share-outline" size={26} color="#fff" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Open to Apply Toggle */}
        <View style={[styles.openToApplySection, { backgroundColor: cardColor, borderBottomColor: borderColor }]}>
          <View style={styles.openToApplyLeft}>
            <Ionicons
              name={isOpenToApply ? "checkmark-circle" : "close-circle"}
              size={24}
              color={isOpenToApply ? "#4CAF50" : "#F44336"}
            />
            <View style={styles.openToApplyTextContainer}>
              <Text style={[styles.openToApplyTitle, { color: textColor }]}>
                {isOpenToApply ? 'Open to Apply' : 'Closed'}
              </Text>
              <Text style={[styles.openToApplySubtitle, { color: mutedColor }]}>
                {isOpenToApply
                  ? 'This job is visible in the video feed'
                  : 'This job is hidden from the video feed'}
              </Text>
            </View>
          </View>
          <Switch
            value={isOpenToApply}
            onValueChange={handleToggleOpenToApply}
            trackColor={{ false: '#D1D1D6', true: '#34C759' }}
            thumbColor="#FFFFFF"
            ios_backgroundColor="#D1D1D6"
          />
        </View>

        {/* Header */}
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          {offer.company?.logo ? (
            <Image source={{ uri: offer.company.logo }} style={styles.companyLogo} />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Text style={styles.logoText}>{offer.company?.name?.charAt(0) || 'C'}</Text>
            </View>
          )}
          <View style={styles.headerInfo}>
            <Text style={[styles.companyName, { color: mutedColor }]}>{offer.company?.name || 'Company'}</Text>
            <Text style={[styles.jobTitle, { color: textColor }]}>{offer.title}</Text>
          </View>
        </View>

        {/* Job Meta */}
        <View style={styles.metaSection}>
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={18} color={mutedColor} />
            <Text style={[styles.metaText, { color: mutedColor }]}>{offer.location}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="briefcase-outline" size={18} color={mutedColor} />
            <Text style={[styles.metaText, { color: mutedColor }]}>{offer.jobType}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="cash-outline" size={18} color={mutedColor} />
            <Text style={[styles.metaText, { color: mutedColor }]}>{offer.salary}</Text>
          </View>
        </View>

        {/* Status Badge and Applicants Button */}
        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, isOpenToApply ? styles.statusOpen : styles.statusClosed]}>
            <Text style={[styles.statusText, { color: isOpenToApply ? '#2E7D32' : '#C62828' }]}>
              {isOpenToApply ? 'Open' : 'Closed'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.applicantsButton, { backgroundColor: primaryColor }]}
            onPress={() => router.push(`/(tabs)/my-jobs/applicants?offerId=${offerId}` as any)}
            activeOpacity={0.8}
          >
            <Ionicons name="people" size={18} color="#FFFFFF" />
            <Text style={styles.applicantsButtonText}>
              {actualApplicantsCount > 0 ? actualApplicantsCount : offer.applicants} {t('applicants.title')}
            </Text>
            <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Video Stats - 视频播放统计（即使为0也显示） */}
        <View style={styles.statsSection}>
          <View style={styles.statItem}>
            <Ionicons name="play-circle-outline" size={20} color={primaryColor} />
            <Text style={[styles.statValue, { color: textColor }]}>{(offer as any).videoViews ?? 0}</Text>
            <Text style={[styles.statLabel, { color: mutedColor }]}>Video Views</Text>
          </View>
        </View>

        {/* Description */}
        <View style={[styles.section, { borderTopColor: borderColor }]}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Job Description</Text>
          <Text style={[styles.description, { color: textColor }]}>{offer.description}</Text>
        </View>

        {/* Benefits */}
        {offer.benefits && offer.benefits.length > 0 && (
          <View style={[styles.section, { borderTopColor: borderColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Benefits</Text>
            {offer.benefits.map((benefit: string, index: number) => (
              <View key={index} style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                <Text style={[styles.benefitText, { color: textColor }]}>{benefit}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Company Info */}
        {offer.company?.description && (
          <View style={[styles.section, { borderTopColor: borderColor }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>About the Company</Text>
            <Text style={[styles.description, { color: textColor }]}>{offer.company.description}</Text>
          </View>
        )}

        {/* Comments Section */}
        <View style={[styles.section, { borderTopColor: borderColor }]}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Comments ({offer.comments?.length || 0})</Text>
          {offer.comments && offer.comments.length > 0 ? (
            offer.comments.map((comment: any) => (
              <View key={comment.id} style={[styles.commentCard, { backgroundColor: cardColor }]}>
                <View style={styles.commentAvatar}>
                  <Text style={styles.commentAvatarText}>{comment.avatar}</Text>
                </View>
                <View style={styles.commentContent}>
                  <View style={styles.commentHeader}>
                    <Text style={[styles.commentAuthor, { color: textColor }]}>{comment.author}</Text>
                    <Text style={[styles.commentTimestamp, { color: mutedColor }]}>{comment.timestamp}</Text>
                  </View>
                  <Text style={[styles.commentText, { color: textColor }]}>{comment.text}</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={[styles.noComments, { color: mutedColor }]}>No comments yet</Text>
          )}
        </View>

        {/* Action Buttons at Bottom */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.editActionButton]}
            onPress={handleEdit}
          >
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.deleteActionButton]}
            onPress={handleDelete}
          >
            <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom Spacing */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 12,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  backButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  videoSection: {
    width: width,
    height: 300,
    backgroundColor: '#000',
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  videoTapOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  muteBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  muteBtnContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoActionButtons: {
    position: 'absolute',
    bottom: 20,
    right: 16,
    gap: 20,
    alignItems: 'center',
  },
  videoActionBtn: {
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  companyLogo: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  logoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#0047AB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  companyName: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  jobTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  metaSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 14,
    color: '#666',
  },
  statusSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  statsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0F7FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusOpen: {
    backgroundColor: '#E8F5E9',
  },
  statusClosed: {
    backgroundColor: '#FFEBEE',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000',
  },
  applicantsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 6,
  },
  applicantsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  section: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    color: '#333',
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  benefitText: {
    fontSize: 15,
    color: '#333',
  },
  commentCard: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  commentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0047AB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  commentAvatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  commentContent: {
    flex: 1,
    marginLeft: 12,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  commentTimestamp: {
    fontSize: 12,
    color: '#999',
  },
  commentText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  noComments: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  openToApplySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  openToApplyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  openToApplyTextContainer: {
    flex: 1,
  },
  openToApplyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  openToApplySubtitle: {
    fontSize: 13,
    color: '#666',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  editActionButton: {
    backgroundColor: '#0047AB',
  },
  deleteActionButton: {
    backgroundColor: '#F44336',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});


