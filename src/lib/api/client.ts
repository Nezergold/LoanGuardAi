/** Thin JSON client for the LoanGuard API routes. */

import { getAccessToken } from '../supabase/client';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data: unknown = await res.json();
    if (data && typeof data === 'object' && 'error' in data) {
      const message = (data as { error?: unknown }).error;
      if (typeof message === 'string' && message.trim()) return message;
    }
  } catch {
    // body was not JSON
  }
  return fallback;
}

/** Build the request headers. The sign-in token is sent when Supabase is on. */
async function buildHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = await getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function getJson<TResponse>(
  path: string,
  fallbackError = 'Request failed. Please try again.'
): Promise<TResponse> {
  const res = await fetch(path, { method: 'GET', headers: await buildHeaders() });

  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res, fallbackError), res.status);
  }

  return (await res.json()) as TResponse;
}

export async function postJson<TResponse>(
  path: string,
  body: unknown,
  fallbackError = 'Request failed. Please try again.'
): Promise<TResponse> {
  const res = await fetch(path, {
    method: 'POST',
    headers: await buildHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res, fallbackError), res.status);
  }

  return (await res.json()) as TResponse;
}
