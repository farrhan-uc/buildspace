type Exchange = (code: string) => Promise<{ error: unknown }>;

export async function callbackPath(params: URLSearchParams, exchange: Exchange) {
  const recovery = params.get('next') === '/reset-password';
  const failure = recovery ? '/forgot-password?link=invalid' : '/login?link=invalid';
  const code = params.get('code');
  if (!code || params.has('error')) return failure;
  try {
    if ((await exchange(code)).error) return failure;
    return recovery ? '/reset-password' : '/dashboard';
  } catch {
    return failure;
  }
}

export function sendError(status?: number) {
  return status === 429
    ? 'The email service has reached its sending limit. Please wait before requesting another link.'
    : 'The request could not be completed. Please try again later.';
}
