import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  StatusBar,
  // SafeAreaView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/src/store/auth-store';

export const options = { headerShown: false };

const { width, height } = Dimensions.get('window');


export const unstable_settings = {
  initialRouteName: 'index',
};

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setUserRole } = useAuthStore();

  const handleHire = () => {
    // Set user role as recruiter
    setUserRole('recruiter');
    // Navigate to video feed (home)
    router.replace('/(tabs)/home');
  };

  const handleGetHired = () => {
    // Set user role as candidate
    setUserRole('candidate');
    // Navigate to video feed (home)
    router.replace('/(tabs)/home');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Background Image */}
      <Image
        source={require('@/assets/images/onboarding.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      {/* Overlay */}
      <View style={styles.overlay} />

      {/* Content */}
      <View style={styles.content}>
        {/* Top Bar - Same as Home Page */}
        <View style={[styles.topBar, { paddingTop: insets.top + (Platform.OS === 'android' ? 10 : 0) }]}>
          <Image
            source={require('@/assets/images/logo.png')}
            style={styles.logoImage}
          />
          <View style={{ flex: 1 }} />
          <View style={styles.authButtons}>
            <TouchableOpacity onPress={() => router.push('/(tabs)/login')}>
              <Text style={styles.loginText}>Login</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.signUpButton}
              onPress={() => router.push('/(tabs)/register')}
            >
              <Text style={styles.signUpText}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Center Content */}


        <View style={styles.centerContent}>
          {/* <Text style={styles.logo}>JobUmi</Text>
          <Text style={styles.tagline}>Jobs, You And Me!</Text> */}
          <Text style={styles.title}>JobUmi</Text>
          <Text style={styles.subtitle}>-   Jobs,  You  And  Me!   -</Text>
          <Text style={styles.envText}>P R O D</Text>
          
        </View>

        {/* Bottom Section */}
        <View style={styles.bottomSection}>
          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.hireButton]}
              onPress={handleHire}
              activeOpacity={0.8}
            >
              <Text style={styles.hireButtonText}>Hire</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.getHiredButton]}
              onPress={handleGetHired}
              activeOpacity={0.8}
            >
              <Text style={styles.getHiredButtonText}>Get Hired</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            {/* <Text style={styles.footerText}>Terms of Service and Privacy Policy</Text> */}
            <Text style={styles.footerText}>Product v0.4.0 - Update On 2026/02/24</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  backgroundImage: {
    position: 'absolute',
    width: width,
    height: height,
    top: 0,
    left: 0,
  },
  overlay: {
    position: 'absolute',
    width: width,
    height: height,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  // Top Bar Styles (Same as Home Page)
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  logoImage: {
    width: 100,
    height: 30,
    resizeMode: 'contain',
  },
  authButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  loginText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  signUpButton: {
    borderWidth: 1.5,
    borderColor: '#333',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  signUpText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  // Center Content
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -200,
  },
  logo: {
    fontSize: 48,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.9,
  },

  title: {
    fontSize: 56,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.9,
    marginBottom: 0,
  },
  envText:{
    fontSize: 80,
    fontWeight: '700',
    color: '#FFFFFF',
    opacity: 0.9,
  },
  // Bottom Section
  bottomSection: {
    paddingHorizontal: 50,
    paddingBottom: 50,
  },
  buttonContainer: {
    gap: 16,
    marginBottom: 20,
  },
  button: {
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  hireButton: {
    backgroundColor: '#0047AB',
  },
  getHiredButton: {
    backgroundColor: '#FFFFFF',
  },
  hireButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  getHiredButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0047AB',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 18,
  },
});

