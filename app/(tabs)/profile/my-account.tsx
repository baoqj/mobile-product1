import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/src/i18n';
import { View, Text, useThemeColor } from '@/components/Themed';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '@/src/store/auth-store';
import { useUserProfileStore, UserProfile } from '@/src/store/user-profile-store';

type EditField = 'fullName' | 'email' | 'phone' | 'address' | null;

export default function MyAccountScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuthStore();
  const { profile, setProfile, updateProfile, updateProfilePhoto, loadFromStorage } = useUserProfileStore();

  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textSecondary');
  const borderColor = useThemeColor({}, 'border');
  const primaryColor = '#007AFF';

  const [editingField, setEditingField] = useState<EditField>(null);
  const [editValue, setEditValue] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Initialize profile from auth user
  // 🔥 FIX: Use async function to ensure loadFromStorage completes before checking profile
  useEffect(() => {
    const initializeProfile = async () => {
      // Wait for profile to load from storage first
      await loadFromStorage();

      // Get the latest profile state after loading from storage
      const currentProfile = useUserProfileStore.getState().profile;

      if (user && !currentProfile) {
        // No saved profile found, create initial profile from auth user
        const initialProfile: UserProfile = {
          profilePhoto: user.image, // Use avatar from auth user
          fullName: user.name || user.email.split('@')[0], // Use name from auth user or default to email username
          accountType: user.role === 'recruiter' ? 'Recruiter' : 'Candidate',
          email: user.email,
          phone: '',
          address: '',
        };
        console.log('📝 [MY-ACCOUNT] Creating initial profile from auth user');
        setProfile(initialProfile);
      } else if (user && currentProfile && !currentProfile.profilePhoto && user.image) {
        // Update profile photo if user has image but profile doesn't
        console.log('📝 [MY-ACCOUNT] Updating profile photo from auth user');
        setProfile({ ...currentProfile, profilePhoto: user.image });
      } else if (currentProfile) {
        console.log('✅ [MY-ACCOUNT] Profile loaded from storage:', {
          fullName: currentProfile.fullName,
          hasPhoto: !!currentProfile.profilePhoto,
        });
      }
    };

    initializeProfile();
  }, [user]);

  const handleEditField = (field: EditField, currentValue: string) => {
    setEditingField(field);
    setEditValue(currentValue);
  };

  const handleSaveField = async () => {
    if (!editingField) return;

    try {
      await updateProfile({ [editingField]: editValue });
      setEditingField(null);
      setEditValue('');
    } catch (error) {
      Alert.alert(t('common.error'), t('myAccount.updateFailed'));
    }
  };

  const handleCancelEdit = () => {
    setEditingField(null);
    setEditValue('');
  };

  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('myAccount.permissionNeeded'), t('myAccount.photoPermission'));
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setIsUploading(true);

        // TODO: Upload to Cloudflare R2
        // For now, just use the local URI
        const photoUri = result.assets[0].uri;
        await updateProfilePhoto(photoUri);

        setIsUploading(false);
        Alert.alert(t('common.success'), t('myAccount.photoUpdated'));
      }
    } catch (error) {
      setIsUploading(false);
      Alert.alert(t('common.error'), t('myAccount.photoFailed'));
    }
  };

  if (!profile) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <ActivityIndicator size="large" color={primaryColor} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Photo */}
        <View style={[styles.photoSection, { backgroundColor }]}>
          <TouchableOpacity onPress={handlePickImage} disabled={isUploading}>
            <View style={styles.photoContainer}>
              {profile.profilePhoto ? (
                <Image source={{ uri: profile.profilePhoto }} style={styles.photo} />
              ) : (
                <View style={[styles.photoPlaceholder, { backgroundColor: cardColor }]}>
                  <Ionicons name="person" size={60} color={mutedColor} />
                </View>
              )}
              <View style={[styles.editBadge, { backgroundColor: primaryColor }]}>
                {isUploading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Ionicons name="camera" size={16} color="white" />
                )}
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Editable Fields */}
        <View style={[styles.fieldsContainer, { backgroundColor }]}>
          {/* Full Name */}
          <ProfileField
            label={t('myAccount.fullName')}
            value={profile.fullName}
            onEdit={() => handleEditField('fullName', profile.fullName)}
            cardColor={cardColor}
            textColor={textColor}
            mutedColor={mutedColor}
            borderColor={borderColor}
          />

          {/* Account Type (non-editable) */}
          <View style={[styles.field, { backgroundColor: cardColor, borderBottomColor: borderColor }]}>
            <View style={styles.fieldContent}>
              <Text style={[styles.fieldLabel, { color: mutedColor }]}>{t('myAccount.accountType')}</Text>
              <Text style={[styles.fieldValue, { color: textColor }]}>{profile.accountType}</Text>
            </View>
          </View>

          {/* Email */}
          <ProfileField
            label={t('myAccount.email')}
            value={profile.email}
            onEdit={() => handleEditField('email', profile.email)}
            cardColor={cardColor}
            textColor={textColor}
            mutedColor={mutedColor}
            borderColor={borderColor}
          />

          {/* Phone */}
          <ProfileField
            label={t('myAccount.phone')}
            value={profile.phone || t('myAccount.notSet')}
            onEdit={() => handleEditField('phone', profile.phone)}
            cardColor={cardColor}
            textColor={textColor}
            mutedColor={mutedColor}
            borderColor={borderColor}
          />

          {/* Address */}
          <ProfileField
            label={t('myAccount.address')}
            value={profile.address || t('myAccount.notSet')}
            onEdit={() => handleEditField('address', profile.address)}
            cardColor={cardColor}
            textColor={textColor}
            mutedColor={mutedColor}
            borderColor={borderColor}
          />

          {/* Change Password */}
          <TouchableOpacity
            style={[styles.field, { backgroundColor: cardColor, borderBottomColor: borderColor }]}
            onPress={() => router.push('/(tabs)/profile/change-password')}
          >
            <View style={styles.fieldContent}>
              <Text style={[styles.fieldLabel, { color: mutedColor }]}>{t('myAccount.changePassword')}</Text>
              <Text style={[styles.fieldValue, { color: textColor }]}>••••••••</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={mutedColor} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Modal */}
      <Modal
        visible={editingField !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCancelEdit}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}
        >
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
              <Text style={[styles.modalTitle, { color: textColor }]}>
                {t('myAccount.edit')} {editingField === 'fullName' ? t('myAccount.fullName').toLowerCase() :
                  editingField === 'email' ? t('myAccount.email').toLowerCase() :
                  editingField === 'phone' ? t('myAccount.phone').toLowerCase() :
                  editingField === 'address' ? t('myAccount.address').toLowerCase() : ''}
              </Text>
            </View>

            <TextInput
              style={[styles.input, { backgroundColor, color: textColor, borderColor }]}
              value={editValue}
              onChangeText={setEditValue}
              placeholder={t('myAccount.enterValue')}
              placeholderTextColor={mutedColor}
              autoFocus
              keyboardType={editingField === 'email' ? 'email-address' : editingField === 'phone' ? 'phone-pad' : 'default'}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, { borderColor }]}
                onPress={handleCancelEdit}
              >
                <Text style={[styles.cancelButtonText, { color: textColor }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton, { backgroundColor: primaryColor }]}
                onPress={handleSaveField}
              >
                <Text style={styles.saveButtonText}>{t('common.save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

interface ProfileFieldProps {
  label: string;
  value: string;
  onEdit: () => void;
  cardColor: string;
  textColor: string;
  mutedColor: string;
  borderColor: string;
}

function ProfileField({ label, value, onEdit, cardColor, textColor, mutedColor, borderColor }: ProfileFieldProps) {
  return (
    <View style={[styles.field, { backgroundColor: cardColor, borderBottomColor: borderColor }]}>
      <View style={styles.fieldContent}>
        <Text style={[styles.fieldLabel, { color: mutedColor }]}>{label}</Text>
        <Text style={[styles.fieldValue, { color: textColor }]}>{value}</Text>
      </View>
      <TouchableOpacity onPress={onEdit} style={styles.editButton}>
        <Ionicons name="create-outline" size={20} color={mutedColor} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  photoSection: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  photoContainer: {
    position: 'relative',
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  fieldsContainer: {
    paddingHorizontal: 16,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    marginBottom: 8,
    borderRadius: 8,
  },
  fieldContent: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  fieldValue: {
    fontSize: 16,
  },
  editButton: {
    padding: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  modalHeader: {
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  input: {
    margin: 20,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    // backgroundColor set dynamically
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
