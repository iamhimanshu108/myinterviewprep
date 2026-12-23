import type { SiteContent } from '../types';
import type { ContentType } from './schema';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/admin/${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new ApiError(response.status, result?.error ?? 'The admin server is not available.');
  }
  return result;
}

export const adminApi = {
  signIn: (password: string) => call('session', 'POST', { password }),
  signOut: () => call('session', 'DELETE'),
  load: () => call<SiteContent>('items'),
  save: (type: ContentType, id: string | undefined, stack: string, value: unknown) =>
    call<{ id: string }>('items', 'PUT', { type, id, stack, value }),
  remove: (type: ContentType, id: string, stack: string) => call('items', 'DELETE', { type, id, stack }),
  reorder: (type: ContentType, stack: string, ids: string[]) => call('items', 'PATCH', { type, stack, ids }),
};
