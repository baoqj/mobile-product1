import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, Alert, ActivityIndicator, Modal, Linking } from 'react-native';
import { Link, useRouter } from 'expo-router';
// import * as Google from 'expo-auth-session/providers/google';
// import * as WebBrowser from 'expo-web-browser';
import Constants from "expo-constants";
import { Ionicons } from '@expo/vector-icons';
import { useGoogleAuthRequest, handleGoogleAuthResponse, fetchGoogleUserInfo, checkGoogleUserExists } from '@/src/services/google-auth';

import { useAuthStore } from '@/src/store/auth-store';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
// import { getGoogleAuthConfig } from '@/src/services/google-auth';

// Complete auth session for web browser
// WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const loginWithEmail = useAuthStore((state) => state.loginWithEmail);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);
  const pendingJobApply = useAuthStore((state) => state.pendingJobApply);
  const clearPendingJobApply = useAuthStore((state) => state.clearPendingJobApply);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Role selection modal state for new Google users
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [pendingGoogleToken, setPendingGoogleToken] = useState<string | null>(null);

  // Google OAuth hook
  // const googleConfig = getGoogleAuthConfig();
  // console.log('🔑 [Google OAuth Config]:', JSON.stringify(googleConfig, null, 2));

  // const [request, response, promptAsync] = Google.useAuthRequest(googleConfig);

  const [request, response, promptAsync] = useGoogleAuthRequest();

  useEffect(() => {
    console.log("EXPO DEBUG", {
      appOwnership: Constants.appOwnership,
      isExpoGo: Constants.appOwnership === "expo",
    });
  }, []);



  // Debug: Log request details when available
  useEffect(() => {
    if (request) {
      console.log('🔗 [Google OAuth Request] redirectUri:', request.redirectUri);
      console.log('🔗 [Google OAuth Request] url:', request.url);
    }
  }, [request]);

  // Handle Google OAuth response
  // useEffect(() => {
  //   console.log('🔐 [Google Auth Response]:', JSON.stringify(response, null, 2));

  //   if (response?.type === 'success') {
  //     const { authentication } = response;
  //     if (authentication?.accessToken) {
  //       handleGoogleAuthSuccess(authentication.accessToken);
  //     }
  //   } else if (response?.type === 'error') {
  //     console.error('❌ [Google Auth] Error:', response.error);
  //     console.error('❌ [Google Auth] Error params:', JSON.stringify(response.params, null, 2));
  //     Alert.alert(
  //       'Google Login Failed',
  //       `Error: ${response.error?.message || response.params?.error || 'Unknown error'}\n\nDetails: ${response.params?.error_description || 'No details available'}`
  //     );
  //     setIsGoogleLoading(false);
  //   } else if (response?.type === 'cancel') {
  //     console.log('[Google Auth] User cancelled');
  //     setIsGoogleLoading(false);
  //   }
  // }, [response]);


  useEffect(() => {
    (async () => {
      if (!response) return;

      console.log('🔐 [Google Auth Response]:', JSON.stringify(response, null, 2));

      if (response.type === "success") {
        setIsGoogleLoading(true);
        const result = await handleGoogleAuthResponse(response);

        if (result.success && result.accessToken) {
          await handleGoogleAuthSuccess(result.accessToken);
        } else {
          Alert.alert("Google Login Failed", result.error || "Unknown error");
          setIsGoogleLoading(false);
        }
        return;
      }

      if (response.type === "error") {
        Alert.alert("Google Login Failed", "Authorization error. Please try again.");
        setIsGoogleLoading(false);
        return;
      }

      if (response.type === "cancel") {
        setIsGoogleLoading(false);
      }
    })();
  }, [response]);


  // Handle redirect after successful login
  const handleLoginSuccess = async (userRole?: string, loggedInUserId?: string) => {
    // Check if there's a pending job action
    if (pendingJobApply) {
      const { jobId, jobTitle, company, action, skillId, ownerId } = pendingJobApply;
      clearPendingJobApply();

      // Handle 'chat_skill' action - chat with skill owner
      if (action === 'chat_skill' && skillId) {
        // 如果没有 ownerId，跳转到 skill 详情页，带上 autoChat 参数
        if (!ownerId) {
          console.log('[Login] No ownerId, redirecting to skill detail with autoChat:', skillId);
          router.push({
            pathname: '/(tabs)/home/skill-detail',
            params: { skillId, autoChat: 'true' }
          } as any);
          return;
        }

        // 检查登录用户是否为 skill 发布者
        if (loggedInUserId === ownerId) {
          // 用户是发布者，返回 skill 详情页
          console.log('[Login] User is skill owner, redirecting to skill detail:', skillId);
          router.push({
            pathname: '/(tabs)/home/skill-detail',
            params: { skillId }
          } as any);
        } else {
          // 用户不是发布者，跳转到 skill 详情页并自动触发聊天
          // 因为此时 Stream Chat 可能还没连接完成，让 skill 详情页处理连接和聊天
          console.log('[Login] User is not skill owner, redirecting to skill detail with autoChat');
          router.push({
            pathname: '/(tabs)/home/skill-detail',
            params: { skillId, autoChat: 'true' }
          } as any);
        }
        return;
      }

      // Handle 'apply' action - only candidates can apply
      if (action === 'apply' || !action) {
        if (userRole === 'candidate') {
          console.log('[Login] Redirecting to pending job application:', jobId);
          router.push({
            pathname: '/(tabs)/home/apply',
            params: { jobId, jobTitle, company },
          } as any);
        } else {
          // Non-candidate user, go to job detail page
          console.log('[Login] User is not a candidate, redirecting to job detail');
          router.push({
            pathname: `/(tabs)/home/${jobId}` as any,
          });
        }
      }
      // Handle 'comment' action - redirect to job detail with comments tab
      else if (action === 'comment') {
        console.log('[Login] Redirecting to job detail comments tab:', jobId);
        router.push({
          pathname: `/(tabs)/home/${jobId}` as any,
          params: { activeTab: 'comments' }
        });
      }
      // Handle other actions (like, bookmark, share) - redirect to job detail page
      else {
        console.log('[Login] Redirecting to job detail for action:', action, jobId);
        router.push({
          pathname: `/(tabs)/home/${jobId}` as any,
        });
      }
    } else {
      router.push('/(tabs)/home');
    }
  };

  const handleGoogleAuthSuccess = async (accessToken: string) => {
    try {
      console.log('[Login] Google auth success, checking if user exists...');

      // First, get the Google user info to check their email
      const googleUser = await fetchGoogleUserInfo(accessToken);
      console.log('[Login] Google user info:', { email: googleUser.email, name: googleUser.name });

      // Check if user already exists in our system
      const checkResult = await checkGoogleUserExists(googleUser.email);

      if (checkResult.exists) {
        // Existing user - log them in directly
        console.log('[Login] User exists, logging in with existing role:', checkResult.role);
        const result = await loginWithGoogle(accessToken, checkResult.role as any);

        if (result.success) {
          console.log('[Login] Google login successful');
          handleLoginSuccess(result.user?.role, result.user?.id);
        } else {
          Alert.alert('Login Failed', result.error || 'Unable to complete Google sign-in');
        }
      } else {
        // New user - show role selection modal
        console.log('[Login] New user, showing role selection...');
        setPendingGoogleToken(accessToken);
        setShowRoleModal(true);
        setIsGoogleLoading(false);
        return; // Don't set loading to false in finally
      }
    } catch (error) {
      console.error('[Login] Google auth error:', error);
      Alert.alert('Login Failed', 'An error occurred during Google sign-in');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Handle role selection for new Google users
  const handleRoleSelection = async (role: 'candidate' | 'recruiter') => {
    if (!pendingGoogleToken) {
      Alert.alert('Error', 'Please try signing in again');
      setShowRoleModal(false);
      return;
    }

    setShowRoleModal(false);
    setIsGoogleLoading(true);

    try {
      console.log('[Login] Creating new user with role:', role);
      const result = await loginWithGoogle(pendingGoogleToken, role);

      if (result.success) {
        console.log('[Login] Google registration successful');
        setPendingGoogleToken(null);
        handleLoginSuccess(result.user?.role, result.user?.id);
      } else {
        Alert.alert('Registration Failed', result.error || 'Unable to complete registration');
      }
    } catch (error) {
      console.error('[Login] Google registration error:', error);
      Alert.alert('Registration Failed', 'An error occurred during registration');
    } finally {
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

  const handleEmailLogin = async () => {
    // Clear previous errors
    setEmailError(null);
    setPasswordError(null);

    // Validation
    if (!email) {
      setEmailError('Email is required');
      return;
    }
    if (!password) {
      setPasswordError('Password is required');
      return;
    }

    setIsLoading(true);

    try {
      await loginWithEmail(email, password);
      // Get the user role after login
      const currentUser = useAuthStore.getState().user;
      handleLoginSuccess(currentUser?.role, currentUser?.id);
    } catch (err: any) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      console.log('Login error message:', errorMessage);

      // Parse error message and set appropriate field error
      // Check for specific error codes/messages from backend
      if (errorMessage.includes('not registered') ||
          errorMessage.includes('not found') ||
          errorMessage.includes('Email not found') ||
          errorMessage.includes('EMAIL_NOT_FOUND')) {
        // Email does not exist
        setEmailError('This email is not registered. Please sign up.');
        // Navigate to register after 2 seconds
        setTimeout(() => {
          router.push('/(tabs)/register');
        }, 2000);
      } else if (errorMessage.includes('Incorrect password') ||
                 errorMessage.includes('INCORRECT_PASSWORD') ||
                 errorMessage.includes('password you entered is incorrect')) {
        // Password is wrong
        setPasswordError('Incorrect password. Please try again.');
      } else if (errorMessage.includes('Invalid email or password') ||
                 errorMessage.includes('Invalid credentials')) {
        // Generic invalid credentials - show as password error since email was already checked
        setPasswordError('Incorrect password. Please try again.');
      } else if (errorMessage.includes('database') || errorMessage.includes('connection')) {
        setPasswordError('Database connection error. Please try again later.');
      } else {
        setPasswordError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!request) {
      Alert.alert('Error', 'Google Sign-In is not available');
      return;
    }
    
    console.log("EXPO DEBUG (before prompt)", {
      appOwnership: Constants.appOwnership,
      isExpoGo: Constants.appOwnership === "expo",
    });

    setIsGoogleLoading(true);
    try {
      await promptAsync();
    } catch (error) {
      console.error('[Login] Google prompt error:', error);
      Alert.alert('Error', 'Failed to start Google Sign-In');
      setIsGoogleLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Text style={[styles.title, { color: textColor }]}>{t('login.title')}</Text>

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
          placeholder={t('login.emailPlaceholder')}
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
          placeholder={t('login.passwordPlaceholder')}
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

      {/* Forgot Password Link */}
      <TouchableOpacity
        style={styles.forgotPasswordContainer}
        onPress={() => Linking.openURL('https://app.jobumi.com/auth/forgot-password')}
        activeOpacity={0.7}
      >
        <Text style={[styles.forgotPasswordText, { color: primaryColor }]}>{t('login.forgotPassword')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.primaryButton, { backgroundColor: primaryColor, opacity: isLoading ? 0.6 : 1 }]}
        onPress={handleEmailLogin}
        activeOpacity={0.7}
        disabled={isLoading}
      >
        <Text style={styles.primaryButtonText}>{isLoading ? t('login.loggingIn') : t('login.loginWithEmail')}</Text>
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
            <Text style={[styles.googleButtonText, { color: textColor }]}>{t('login.signingIn')}</Text>
          </View>
        ) : (
          <Text style={[styles.googleButtonText, { color: textColor }]}>{t('login.continueWithGoogle')}</Text>
        )}
      </TouchableOpacity>

      <View style={styles.footerRow}>
        <Text style={[styles.footerText, { color: textSecondary }]}>{t('login.dontHaveAccount')}</Text>
        <Link href="/(tabs)/register" style={[styles.footerLink, { color: primaryColor }]}>
          {t('login.register')}
        </Link>
      </View>

      {/* Role Selection Modal for new Google users */}
      <Modal
        visible={showRoleModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRoleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>{t('login.welcomeTitle')}</Text>
            <Text style={[styles.modalSubtitle, { color: textColor }]}>
              {t('login.welcomeSubtitle')}
            </Text>

            <TouchableOpacity
              style={[styles.roleButton, styles.candidateButton]}
              onPress={() => handleRoleSelection('candidate')}
              activeOpacity={0.8}
            >
              <Ionicons name="briefcase-outline" size={28} color="#FFFFFF" />
              <View style={styles.roleButtonTextContainer}>
                <Text style={styles.roleButtonTitle}>{t('login.findJob')}</Text>
                <Text style={styles.roleButtonDesc}>{t('login.findJobDesc')}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.roleButton, styles.recruiterButton]}
              onPress={() => handleRoleSelection('recruiter')}
              activeOpacity={0.8}
            >
              <Ionicons name="people-outline" size={28} color="#FFFFFF" />
              <View style={styles.roleButtonTextContainer}>
                <Text style={styles.roleButtonTitle}>{t('login.hireTalent')}</Text>
                <Text style={styles.roleButtonDesc}>{t('login.hireTalentDesc')}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => {
                setShowRoleModal(false);
                setPendingGoogleToken(null);
              }}
            >
              <Text style={[styles.modalCancelText, { color: textColor }]}>{t('login.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  // Role selection modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    opacity: 0.7,
  },
  roleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  candidateButton: {
    backgroundColor: '#0047AB',
  },
  recruiterButton: {
    backgroundColor: '#059669',
  },
  roleButtonTextContainer: {
    marginLeft: 16,
    flex: 1,
  },
  roleButtonTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  roleButtonDesc: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.85,
    marginTop: 2,
  },
  modalCancelButton: {
    marginTop: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    opacity: 0.7,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginBottom: 16,
    marginTop: -8,
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
