import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, Alert, ActivityIndicator } from 'react-native';
import { Link, useRouter } from 'expo-router';

import { useAuthStore } from '@/src/store/auth-store';
import { useThemeColor } from '@/components/Themed';
import { useGoogleAuthRequest, handleGoogleAuthResponse } from '@/src/services/google-auth';

export default function LoginScreen() {
  const router = useRouter();
  const loginWithEmail = useAuthStore((state) => state.loginWithEmail);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const textSecondary = useThemeColor({}, 'textSecondary');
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
          Alert.alert('Google Login Failed', result.error || 'Unknown error');
          setIsGoogleLoading(false);
        }
      } else if (response.type === 'error') {
        console.error('[Google Auth] Error:', response);
        Alert.alert('Google Login Failed', 'Unable to sign in with Google. Please try again.');
        setIsGoogleLoading(false);
      } else if (response.type === 'cancel') {
        console.log('[Google Auth] User cancelled');
        setIsGoogleLoading(false);
      }
    })();
  }, [response]);

  const handleGoogleAuthSuccess = async (accessToken: string) => {
    try {
      console.log('[Profile Login] Google auth success, authenticating with backend...');
      const result = await loginWithGoogle(accessToken);

      if (result.success) {
        console.log('[Profile Login] Google login successful, navigating to profile');
        router.replace('/(tabs)/profile');
      } else {
        Alert.alert('Login Failed', result.error || 'Unable to complete Google sign-in');
      }
    } catch (error) {
      console.error('[Profile Login] Google auth error:', error);
      Alert.alert('Login Failed', 'An error occurred during Google sign-in');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleEmailLogin = () => {
    loginWithEmail(email, password);
    router.replace('/(tabs)/profile');
  };

  const handleGoogleLogin = async () => {
    if (!request) {
      Alert.alert('Error', 'Google Sign-In is not available');
      return;
    }

    setIsGoogleLoading(true);
    try {
      await promptAsync();
    } catch (error) {
      console.error('[Profile Login] Google prompt error:', error);
      Alert.alert('Error', 'Failed to start Google Sign-In');
      setIsGoogleLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Text style={[styles.title, { color: textColor }]}>Login</Text>

      <TextInput
        style={[styles.input, { backgroundColor: inputBg, borderColor: inputBorder, color: textColor }]}
        placeholder="Email"
        placeholderTextColor={placeholderColor}
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={[styles.input, { backgroundColor: inputBg, borderColor: inputBorder, color: textColor }]}
        placeholder="Password"
        placeholderTextColor={placeholderColor}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={[styles.primaryButton, { backgroundColor: primaryColor }]}
        onPress={handleEmailLogin}
        activeOpacity={0.7}
      >
        <Text style={styles.primaryButtonText}>Login with Email</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.googleButton, { backgroundColor, borderColor: inputBorder, opacity: isGoogleLoading ? 0.6 : 1 }]}
        onPress={handleGoogleLogin}
        activeOpacity={0.7}
        disabled={isGoogleLoading || !request}
      >
        {isGoogleLoading ? (
          <View style={styles.googleButtonContent}>
            <ActivityIndicator size="small" color={textColor} style={{ marginRight: 8 }} />
            <Text style={[styles.googleButtonText, { color: textColor }]}>Signing in...</Text>
          </View>
        ) : (
          <Text style={[styles.googleButtonText, { color: textColor }]}>Continue with Google</Text>
        )}
      </TouchableOpacity>

      <View style={styles.footerRow}>
        <Text style={[styles.footerText, { color: textSecondary }]}>Don't have an account?</Text>
        <Link href="/(tabs)/profile/register" replace style={[styles.footerLink, { color: primaryColor }]}>
          Register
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
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    fontSize: 16,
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

