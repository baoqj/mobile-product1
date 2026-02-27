import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuthStore, type UserRole } from '@/src/store/auth-store';
import { useThemeColor } from '@/components/Themed';
import { useGoogleAuthRequest, handleGoogleAuthResponse } from '@/src/services/google-auth';

export default function RegisterScreen() {
  const router = useRouter();
  const register = useAuthStore((state) => state.register);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('candidate');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const inputBg = useThemeColor({}, 'inputBackground');
  const inputBorder = useThemeColor({}, 'inputBorder');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const primaryColor = useThemeColor({}, 'primary');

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
      console.log('[Profile Register] Google auth success, authenticating with backend...');
      const result = await loginWithGoogle(accessToken, role);

      if (result.success) {
        console.log('[Profile Register] Google sign-up successful, navigating to profile');
        if (result.isNewUser) {
          Alert.alert('Welcome!', 'Your account has been created successfully.');
        }
        router.replace('/(tabs)');
      } else {
        Alert.alert('Sign-Up Failed', result.error || 'Unable to complete Google sign-up');
      }
    } catch (error) {
      console.error('[Profile Register] Google auth error:', error);
      Alert.alert('Sign-Up Failed', 'An error occurred during Google sign-up');
    } finally {
      setIsGoogleLoading(false);
    }
  };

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
      router.replace('/(tabs)');
    } catch (err: any) {
      const errorMessage = err instanceof Error ? err.message : 'Registration failed';

      // Parse error message and set appropriate field error
      if (errorMessage.includes('already registered') || errorMessage.includes('already exists') || errorMessage.includes('duplicate')) {
        setEmailError('This email is already registered. Please login.');
      } else if (errorMessage.includes('email')) {
        setEmailError(errorMessage);
      } else if (errorMessage.includes('password') || errorMessage.includes('Password')) {
        setPasswordError(errorMessage);
      } else {
        setPasswordError(errorMessage);
      }
    } finally {
      setIsLoading(false);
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
      console.error('[Profile Register] Google prompt error:', error);
      Alert.alert('Error', 'Failed to start Google Sign-Up');
      setIsGoogleLoading(false);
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
      <Text style={[styles.title, { color: textColor }]}>Register</Text>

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
          placeholder="Email"
          placeholderTextColor={placeholderColor}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setEmailError(null);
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
          placeholder="Password (A-Z, a-z, 0-9)"
          placeholderTextColor={placeholderColor}
          secureTextEntry
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setPasswordError(null);
          }}
        />
        {passwordError && (
          <Text style={styles.fieldErrorText}>{passwordError}</Text>
        )}
      </View>

      <Text style={[styles.sectionLabel, { color: textColor }]}>Select your role</Text>

      <View style={styles.roleRow}>
        {renderRoleButton('recruiter', 'Recruiter')}
        {renderRoleButton('candidate', 'Candidate')}
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, { backgroundColor: primaryColor, opacity: isLoading ? 0.6 : 1 }]}
        onPress={handleRegister}
        activeOpacity={0.7}
        disabled={isLoading}
      >
        <Text style={styles.primaryButtonText}>{isLoading ? 'Creating account...' : 'Create account'}</Text>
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
            <Text style={[styles.googleButtonText, { color: textColor }]}>Signing up...</Text>
          </View>
        ) : (
          <Text style={[styles.googleButtonText, { color: textColor }]}>Sign up with Google</Text>
        )}
      </TouchableOpacity>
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
});

