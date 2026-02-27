import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, Alert, ActivityIndicator } from 'react-native';
import { Link, useRouter } from 'expo-router';

import { useAuthStore, type UserRole } from '@/src/store/auth-store';
import { useThemeColor } from '@/components/Themed';
import { useGoogleAuthRequest, handleGoogleAuthResponse } from '@/src/services/google-auth';
import { useTranslation } from '@/src/i18n';

export default function RegisterScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const register = useAuthStore((state) => state.register);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('candidate');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Google OAuth hook
  const [request, response, promptAsync] = useGoogleAuthRequest();

  // Handle Google OAuth response
  useEffect(() => {
    (async () => {
      if (!response) return;

      if (response.type === 'success') {
        setIsGoogleLoading(true);
        const result = await handleGoogleAuthResponse(response);

        if (result.success && result.accessToken) {
          await handleGoogleAuthSuccess(result.accessToken);
        } else {
          Alert.alert('Google Sign-Up Failed', result.error || 'Unknown error');
          setIsGoogleLoading(false);
        }
      } else if (response.type === 'error') {
        console.error('[Google Auth] Error:', response);
        Alert.alert('Google Sign-Up Failed', 'Unable to sign up with Google. Please try again.');
        setIsGoogleLoading(false);
      } else if (response.type === 'cancel') {
        console.log('[Google Auth] User cancelled');
        setIsGoogleLoading(false);
      }
    })();
  }, [response]);

  const handleGoogleAuthSuccess = async (accessToken: string) => {
    try {
      console.log('[Register] Google auth success, authenticating with backend...');
      // Pass the selected role to Google login
      const result = await loginWithGoogle(accessToken, role);

      if (result.success) {
        console.log('[Register] Google sign-up successful, navigating to home');
        if (result.isNewUser) {
          Alert.alert('Welcome!', 'Your account has been created successfully.');
        }
        router.push('/(tabs)/home');
      } else {
        Alert.alert('Sign-Up Failed', result.error || 'Unable to complete Google sign-up');
      }
    } catch (error) {
      console.error('[Register] Google auth error:', error);
      Alert.alert('Sign-Up Failed', 'An error occurred during Google sign-up');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (!request) {
      Alert.alert('Error', 'Google Sign-In is not available');
      return;
    }

    setIsGoogleLoading(true);
    try {
      await promptAsync();
    } catch (error) {
      console.error('[Register] Google prompt error:', error);
      Alert.alert('Error', 'Failed to start Google Sign-Up');
      setIsGoogleLoading(false);
    }
  };

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const textSecondary = useThemeColor({}, 'textSecondary');
  const inputBg = useThemeColor({}, 'inputBackground');
  const inputBorder = useThemeColor({}, 'inputBorder');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const primaryColor = useThemeColor({}, 'primary');

  const handleRegister = async () => {
    // Clear previous errors
    setEmailError(null);
    setPasswordError(null);

    // Validation
    if (!email) {
      setEmailError('Email is required');
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }

    if (!password) {
      setPasswordError('Password is required');
      return;
    }

    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      return;
    }

    // Password complexity validation (must match backend requirements)
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);

    if (!hasUpperCase || !hasLowerCase || !hasNumber) {
      setPasswordError('Password must contain at least one uppercase letter, one lowercase letter, and one number');
      return;
    }

    setIsLoading(true);

    try {
      await register(email, password, role);
      router.push('/(tabs)/home');
    } catch (err: any) {
      const errorMessage = err instanceof Error ? err.message : 'Registration failed';

      // Parse error message and set appropriate field error
      if (errorMessage.includes('already registered') || errorMessage.includes('already exists') || errorMessage.includes('duplicate')) {
        setEmailError('This email is already registered. Please login.');
        // Navigate to login after 2 seconds
        setTimeout(() => {
          router.push('/(tabs)/login');
        }, 2000);
      } else if (errorMessage.includes('email')) {
        setEmailError(errorMessage);
      } else if (errorMessage.includes('password')) {
        setPasswordError(errorMessage);
      } else if (errorMessage.includes('database') || errorMessage.includes('connection')) {
        setPasswordError('Database connection error. Please try again later.');
      } else {
        setPasswordError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const renderRoleButton = (value: UserRole, label: string) => {
    const selected = role === value;
    return (
      <TouchableOpacity
        key={value}
        style={[
          styles.roleButton,
          { backgroundColor: selected ? primaryColor : backgroundColor, borderColor: selected ? primaryColor : inputBorder },
        ]}
        onPress={() => setRole(value)}
        activeOpacity={0.7}
      >
        <Text style={[styles.roleButtonText, { color: selected ? '#FFFFFF' : textColor }]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Text style={[styles.title, { color: textColor }]}>{t('register.title')}</Text>

      {/* Email Input */}
      <View style={styles.inputWrapper}>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: inputBg,
              borderColor: emailError ? '#DC2626' : inputBorder,
              color: textColor
            }
          ]}
          placeholder={t('register.emailPlaceholder')}
          placeholderTextColor={placeholderColor}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setEmailError(null); // Clear error when user types
          }}
        />
        {emailError && (
          <Text style={styles.fieldErrorText}>{emailError}</Text>
        )}
      </View>

      {/* Password Input */}
      <View style={styles.inputWrapper}>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: inputBg,
              borderColor: passwordError ? '#DC2626' : inputBorder,
              color: textColor
            }
          ]}
          placeholder={t('register.passwordPlaceholder')}
          placeholderTextColor={placeholderColor}
          secureTextEntry
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setPasswordError(null); // Clear error when user types
          }}
        />
        {passwordError && (
          <Text style={styles.fieldErrorText}>{passwordError}</Text>
        )}
      </View>

      <Text style={[styles.sectionLabel, { color: textColor }]}>{t('register.selectRole')}</Text>

      <View style={styles.roleRow}>
        {renderRoleButton('recruiter', t('register.recruiter'))}
        {renderRoleButton('candidate', t('register.candidate'))}
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, { backgroundColor: primaryColor, opacity: isLoading ? 0.6 : 1 }]}
        onPress={handleRegister}
        activeOpacity={0.7}
        disabled={isLoading}
      >
        <Text style={styles.primaryButtonText}>{isLoading ? t('register.creatingAccount') : t('register.createAccount')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.googleButton, { backgroundColor, borderColor: inputBorder, opacity: isGoogleLoading ? 0.6 : 1 }]}
        onPress={handleGoogleSignUp}
        activeOpacity={0.7}
        disabled={isGoogleLoading || !request}
      >
        {isGoogleLoading ? (
          <View style={styles.googleButtonContent}>
            <ActivityIndicator size="small" color={textColor} style={{ marginRight: 8 }} />
            <Text style={[styles.googleButtonText, { color: textColor }]}>{t('register.signingUp')}</Text>
          </View>
        ) : (
          <Text style={[styles.googleButtonText, { color: textColor }]}>{t('register.signUpWithGoogle')}</Text>
        )}
      </TouchableOpacity>

      <View style={styles.footerRow}>
        <Text style={[styles.footerText, { color: textSecondary }]}>{t('register.alreadyHaveAccount')}</Text>
        <Link href="/(tabs)/login" style={[styles.footerLink, { color: primaryColor }]}>
          {t('register.login')}
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 32,
  },
  inputWrapper: {
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  fieldErrorText: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 6,
    marginLeft: 4,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 12,
  },
  roleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  roleButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    marginRight: 8,
  },
  roleButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
  },
  primaryButton: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  googleButton: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
  },
  googleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    marginLeft: 6,
    fontWeight: '600',
  },
});

