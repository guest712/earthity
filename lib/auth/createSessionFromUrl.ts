import * as QueryParams from 'expo-auth-session/build/QueryParams';

import { getSupabase } from '../supabase/client';

export type AuthCallbackParams = {
  code?: string;
  access_token?: string;
  refresh_token?: string;
  error?: string;
  error_description?: string;
};

function parseHashParams(url: string): Record<string, string> {
  const hashIndex = url.indexOf('#');
  if (hashIndex === -1) return {};
  const hash = url.slice(hashIndex + 1);
  const out: Record<string, string> = {};
  for (const [key, value] of new URLSearchParams(hash)) {
    out[key] = value;
  }
  return out;
}

function paramsFromUrl(url: string): AuthCallbackParams {
  const { params, errorCode } = QueryParams.getQueryParams(url);
  const hashParams = parseHashParams(url);
  const merged = { ...params, ...hashParams };

  if (errorCode && !merged.error) {
    merged.error = String(errorCode);
  }

  return {
    code: typeof merged.code === 'string' ? merged.code : undefined,
    access_token: typeof merged.access_token === 'string' ? merged.access_token : undefined,
    refresh_token: typeof merged.refresh_token === 'string' ? merged.refresh_token : undefined,
    error: typeof merged.error === 'string' ? merged.error : undefined,
    error_description:
      typeof merged.error_description === 'string' ? merged.error_description : undefined,
  };
}

/** Exchange PKCE code or token pair from Supabase auth redirect into a session. */
export async function createSessionFromAuthParams(
  params: AuthCallbackParams
): Promise<boolean> {
  if (params.error) {
    throw new Error(params.error_description ?? params.error);
  }

  const supabase = getSupabase();

  if (params.code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) throw error;
    return data.session != null;
  }

  if (params.access_token && params.refresh_token) {
    const { data, error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) throw error;
    return data.session != null;
  }

  return false;
}

function isAuthCallbackUrl(url: string): boolean {
  return url.includes('auth/callback');
}

/** Parse a deep link URL and establish a session. */
export async function createSessionFromUrl(url: string): Promise<boolean> {
  if (!isAuthCallbackUrl(url)) return false;
  return createSessionFromAuthParams(paramsFromUrl(url));
}
