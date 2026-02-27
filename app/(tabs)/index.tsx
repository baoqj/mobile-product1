import { Redirect } from 'expo-router';
import { useAuthStore } from '@/src/store/auth-store';

export default function Index() {
  const { isAuthenticated } = useAuthStore();

  // If user is authenticated, go to home, otherwise show onboarding
  if (isAuthenticated) {
    return <Redirect href="/(tabs)/home" />;
  }

  return <Redirect href="/onboarding" />;
}
