import * as Linking from 'expo-linking';

/** Must match Supabase prod → Authentication → Redirect URLs (`earthity://auth/callback`). */
export function getAuthRedirectUrl(): string {
  return Linking.createURL('auth/callback');
}
