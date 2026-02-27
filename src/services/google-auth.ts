/**
 * google-auth.ts
 * Minimal, working Google Sign-In for Expo using expo-auth-session Google Provider.
 *
 * Works in:
 * - Expo Go (uses auth.expo.io proxy automatically)
 * - EAS Development / TestFlight / Production builds (uses native redirect)
 *
 * Requirements (Google Cloud Console):
 * 1) Create OAuth Client IDs:
 *    - Web application: use as EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
 *      Authorized redirect URIs must include:
 *        https://auth.expo.io/@aibao/mobile3
 *    - iOS: Bundle ID = com.aibao.mobile3 (or your actual bundleIdentifier)
 *      Use as EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
 *    - Android: package + SHA-1
 *      Use as EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID
 *
 * Env vars (.env):
 *   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=xxxx.apps.googleusercontent.com
 *   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=xxxx.apps.googleusercontent.com
 *   EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=xxxx.apps.googleusercontent.com
 *
 * Notes:
 * - Do NOT manually set redirectUri/useProxy/makeRedirectUri in Provider mode.
 * - If you still see exp://... in redirect_uri, you are not using this file correctly
 *   or you didn't restart Expo with cache cleared: npx expo start -c
 */

import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

WebBrowser.maybeCompleteAuthSession();

export interface GoogleUserInfo {
  id: string;
  email: string;
  name: string;
  picture?: string;
  given_name?: string;
  family_name?: string;
}

export interface GoogleAuthResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    name: string;
    role: string;
    roles: string[];
    image?: string;
  };
  token?: string;
  accessToken?: string;
  idToken?: string;
  error?: string;
  isNewUser?: boolean;
}

/**
 * Create the Google auth request hook.
 *
 * Usage:
 *   const { request, response, promptAsync } = useGoogleAuthRequest();
 *   // call promptAsync() on button press
 */
export function useGoogleAuthRequest() {
  const expoClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || "";
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || "";
  const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || "";

  if (!expoClientId) {
    console.warn(
      "[GoogleAuth] Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID. Expo Go will not work without it."
    );
  }
  if (Platform.OS === "ios" && !iosClientId) {
    console.warn("[GoogleAuth] Missing EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID.");
  }
  if (Platform.OS === "android" && !androidClientId) {
    console.warn("[GoogleAuth] Missing EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID.");
  }

  console.log("EXPO DEBUG (auth hook)", {
    platform: Platform.OS,
    expoClientId,
    iosClientId,
    androidClientId,
  });

  // Use the appropriate client ID based on platform
  // clientId (webClientId) is used for Expo Go
  // iosClientId/androidClientId are used for native builds
  return Google.useAuthRequest({
    clientId: expoClientId,
    iosClientId,
    androidClientId,
    scopes: ["openid", "profile", "email"],
  });
}

/**
 * Fetch Google user info from the access token (works for basic profile/email).
 */
export async function fetchGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
  const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to fetch Google user info: ${res.status} ${text}`);
  }

  // Response includes: id, email, name, picture, given_name, family_name
  return res.json();
}

// Backend API URL
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://api.jobumi.com';

export interface GoogleUserCheckResult {
  exists: boolean;
  role?: string;
  error?: string;
}

/**
 * Check if a Google user already exists in the backend
 * This is used to determine if we need to show role selection for new users
 */
export async function checkGoogleUserExists(email: string): Promise<GoogleUserCheckResult> {
  try {
    console.log('🔍 [GOOGLE AUTH] Checking if user exists:', email);

    const response = await fetch(`${API_BASE_URL}/api/v1/auth/google/check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('❌ [GOOGLE AUTH] Check user error:', errorData);
      return { exists: false, error: errorData.error || 'Failed to check user' };
    }

    const data = await response.json();
    console.log('✅ [GOOGLE AUTH] Check user result:', data);

    return {
      exists: data.exists,
      role: data.role,
    };
  } catch (error) {
    console.error('❌ [GOOGLE AUTH] Check user error:', error);
    return { exists: false, error: error instanceof Error ? error.message : 'Failed to check user' };
  }
}

/**
 * Authenticate with backend using Google credentials
 * This will create or link the user account
 */
export async function authenticateWithGoogle(
  googleUser: GoogleUserInfo,
  accessToken: string,
  role?: string
): Promise<GoogleAuthResult> {
  try {
    console.log('🔐 [GOOGLE AUTH] Authenticating with backend...', {
      email: googleUser.email,
      name: googleUser.name,
      role,
    });

    const response = await fetch(`${API_BASE_URL}/api/v1/auth/google`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        googleId: googleUser.id,
        email: googleUser.email,
        name: googleUser.name,
        picture: googleUser.picture,
        accessToken: accessToken,
        role: role || 'candidate', // Default role if not specified
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('❌ [GOOGLE AUTH] Backend error:', errorData);
      throw new Error(errorData.error || 'Google authentication failed');
    }

    const data = await response.json();
    console.log('✅ [GOOGLE AUTH] Backend response:', {
      hasUser: !!data.user,
      hasToken: !!data.token,
      isNewUser: data.isNewUser,
    });

    return {
      success: true,
      user: data.user,
      token: data.token,
      isNewUser: data.isNewUser,
    };
  } catch (error) {
    console.error('❌ [GOOGLE AUTH] Error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Google authentication failed',
    };
  }
}

/**
 * Handle the provider response and return tokens + user info.
 * This is used by the login screen to process the Google auth response.
 */
export async function handleGoogleAuthResponse(
  response: ReturnType<typeof Google.useAuthRequest>[1]
): Promise<{ success: boolean; accessToken?: string; idToken?: string; error?: string }> {
  try {
    if (!response) return { success: false, error: "No auth response" };
    if (response.type !== "success") {
      return { success: false, error: `Auth not successful: ${response.type}` };
    }

    const accessToken = response.authentication?.accessToken;
    const idToken = response.authentication?.idToken;

    if (!accessToken) {
      return {
        success: false,
        error: "Missing accessToken in auth response.",
      };
    }

    return {
      success: true,
      accessToken,
      idToken,
    };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Google auth failed",
    };
  }
}
