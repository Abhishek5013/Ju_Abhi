'use server';

import { login, signup, logout } from '@/lib/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export async function getAiResponse(
  messageHistory: string,
  currentMessage: string
) {
  try {
    const requestHeaders = headers();
    const host = requestHeaders.get('host');
    const protocol = process.env.VERCEL ? 'https' : 'http';
    const baseUrl =
      (host ? `${protocol}://${host}` : null) ??
      process.env.NEXT_PUBLIC_APP_URL;

    if (!baseUrl) {
      return {
        success: false,
        error: 'Missing host for AI request.',
      };
    }

    const response = await fetch(`${baseUrl}/api/generate-response`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageHistory, currentMessage }),
      cache: 'no-store',
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      return {
        success: false,
        error: data?.error ?? 'Failed to get AI response.',
      };
    }

    const result = (await response.json()) as { response?: string };
    if (!result.response) {
      return { success: false, error: 'Failed to get AI response.' };
    }
    return { success: true, response: result.response };
  } catch (error) {
    console.error(error);
    return { success: false, error: 'An unexpected error occurred.' };
  }
}

export async function loginAction(formData: FormData) {
  try {
    const result = await login(formData);
    if (result.error) {
      return { error: result.error };
    }
  } catch (error) {
    if (error instanceof Error) {
      return { error: error.message };
    }
    return { error: 'An unexpected error occurred.' };
  }
  redirect('/');
}

export async function signupAction(formData: FormData) {
  try {
    const result = await signup(formData);
    if (result.error) {
      return { error: result.error };
    }
  } catch (error) {
    if (error instanceof Error) {
      return { error: error.message };
    }
    return { error: 'An unexpected error occurred.' };
  }
  redirect('/');
}

export async function logoutAction() {
  await logout();
  redirect('/login');
}
