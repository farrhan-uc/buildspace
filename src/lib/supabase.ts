import { createClient } from '@/lib/supabase/client';

export const isSupabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
export type AuthRole = 'Homeowner' | 'Contractor' | 'Builder' | 'Engineer' | 'Supplier';
export type AppUser = { id: string; email: string; role?: AuthRole; name?: string };

export const supabase = createClient();

export const authErrorKey = (message: string, mode: 'login' | 'signup' = 'login') => {
  if (/invalid login credentials|user not found|already registered|email.*exist/i.test(message)) {
    return mode === 'signup' ? 'emailRegistered' : 'invalidCredentials';
  }
  if (/confirm|verify/i.test(message)) return 'confirmEmailError';
  if (/password.*(8|weak)/i.test(message)) return 'passwordLength';
  if (/rate limit|too many/i.test(message)) return 'rateLimitError';
  return 'somethingWrong';
};

export async function getCurrentUser(): Promise<AppUser | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  return { id: user.id, email: user.email ?? '', name: user.user_metadata?.name, role: user.user_metadata?.role };
}
