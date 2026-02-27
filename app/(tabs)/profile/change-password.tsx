import React, { useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/src/i18n';
import { View, Text, useThemeColor } from '@/components/Themed';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/src/store/auth-store';
import { changePassword } from '@/src/services/api';

export default function ChangePasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { sessionToken } = useAuthStore();

  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textSecondary');
  const borderColor = useThemeColor({}, 'border');
  const primaryColor = '#007AFF';
  const errorColor = '#FF3B30';

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Password complexity validation
  const validatePasswordComplexity = (password: string): boolean => {
    if (password.length < 8) return false;
    
    let typeCount = 0;
    if (/[a-zA-Z]/.test(password)) typeCount++;
    if (/[0-9]/.test(password)) typeCount++;
    if (/[^a-zA-Z0-9]/.test(password)) typeCount++;
    
    return typeCount >= 2;
  };

  const handleSave = async () => {
    setError('');

    // Validation: non-empty
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError(t('changePassword.errorEmpty'));
      return;
    }

    // Validation: password match
    if (newPassword !== confirmPassword) {
      setError(t('changePassword.errorMismatch'));
      return;
    }

    // Validation: password complexity
    if (!validatePasswordComplexity(newPassword)) {
      setError(t('changePassword.errorComplexity'));
      return;
    }

    if (!sessionToken) {
      setError(t('changePassword.errorNetwork'));
      return;
    }

    setIsLoading(true);

    try {
      await changePassword({ currentPassword, newPassword }, sessionToken);
      Alert.alert(t('common.success'), t('changePassword.success'), [
        { text: t('common.ok'), onPress: () => router.back() }
      ]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      if (errorMessage === 'INVALID_CURRENT_PASSWORD') {
        setError(t('changePassword.errorCurrentPassword'));
      } else {
        setError(t('changePassword.errorNetwork'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={[styles.formContainer, { backgroundColor }]}>
          {/* Error Message */}
          {error ? (
            <View style={[styles.errorContainer, { backgroundColor: `${errorColor}15` }]}>
              <Ionicons name="alert-circle" size={20} color={errorColor} />
              <Text style={[styles.errorText, { color: errorColor }]}>{error}</Text>
            </View>
          ) : null}

          {/* Current Password */}
          <PasswordInput
            label={t('changePassword.currentPassword')}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            showPassword={showCurrentPassword}
            onTogglePassword={() => setShowCurrentPassword(!showCurrentPassword)}
            cardColor={cardColor}
            textColor={textColor}
            mutedColor={mutedColor}
            borderColor={borderColor}
          />

          {/* New Password */}
          <PasswordInput
            label={t('changePassword.newPassword')}
            value={newPassword}
            onChangeText={setNewPassword}
            showPassword={showNewPassword}
            onTogglePassword={() => setShowNewPassword(!showNewPassword)}
            cardColor={cardColor}
            textColor={textColor}
            mutedColor={mutedColor}
            borderColor={borderColor}
          />

          {/* Confirm Password */}
          <PasswordInput
            label={t('changePassword.confirmPassword')}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            showPassword={showConfirmPassword}
            onTogglePassword={() => setShowConfirmPassword(!showConfirmPassword)}
            cardColor={cardColor}
            textColor={textColor}
            mutedColor={mutedColor}
            borderColor={borderColor}
          />
        </View>
      </ScrollView>

      {/* Bottom Buttons */}
      <View style={[styles.buttonContainer, { backgroundColor, borderTopColor: borderColor }]}>
        <TouchableOpacity
          style={[styles.button, styles.cancelButton, { borderColor }]}
          onPress={handleCancel}
          disabled={isLoading}
        >
          <Text style={[styles.cancelButtonText, { color: textColor }]}>{t('common.cancel')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.saveButton, { backgroundColor: primaryColor }]}
          onPress={handleSave}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.saveButtonText}>{t('common.save')}</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

interface PasswordInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  showPassword: boolean;
  onTogglePassword: () => void;
  cardColor: string;
  textColor: string;
  mutedColor: string;
  borderColor: string;
}

function PasswordInput({
  label,
  value,
  onChangeText,
  showPassword,
  onTogglePassword,
  cardColor,
  textColor,
  mutedColor,
  borderColor,
}: PasswordInputProps) {
  return (
    <View style={[styles.inputContainer, { backgroundColor: cardColor }]}>
      <Text style={[styles.inputLabel, { color: mutedColor }]}>{label}</Text>
      <View style={[styles.inputWrapper, { borderColor }]}>
        <TextInput
          style={[styles.input, { color: textColor }]}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity onPress={onTogglePassword} style={styles.eyeButton}>
          <Ionicons
            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
            size={22}
            color={mutedColor}
          />
        </TouchableOpacity>
      </View>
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
  formContainer: {
    padding: 20,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
  },
  inputContainer: {
    marginBottom: 20,
    borderRadius: 8,
    padding: 12,
  },
  inputLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
  },
  eyeButton: {
    padding: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    gap: 12,
    borderTopWidth: 1,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {},
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

