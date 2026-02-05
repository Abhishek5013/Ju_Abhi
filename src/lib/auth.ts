'use server';

import { cookies } from 'next/headers';
import type { User } from './types';

const FIREBASE_AUTH_BASE_URL =
  'https://identitytoolkit.googleapis.com/v1';

const SESSION_COOKIE_NAME = 'session';

function getFirebaseApiKey() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error('Missing Firebase API key.');
  }
  return apiKey;
}

function mapFirebaseErrorCode(message?: string) {
  switch (message) {
    case 'INVALID_LOGIN_CREDENTIALS':
    case 'INVALID_PASSWORD':
    case 'EMAIL_NOT_FOUND':
      return 'auth/invalid-credential';
    case 'EMAIL_EXISTS':
      return 'auth/email-already-in-use';
    default:
      return message ?? 'auth/unknown';
  }
}

async function firebaseAuthRequest<T>(
  endpoint: string,
  body: Record<string, unknown>
): Promise<T> {
  const apiKey = getFirebaseApiKey();

  const response = await fetch(
    `${FIREBASE_AUTH_BASE_URL}/${endpoint}?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(
      data?.error?.message ?? 'Firebase Auth request failed.'
    ) as Error & { code?: string };

    error.code = mapFirebaseErrorCode(data?.error?.message);
    throw error;
  }

  return data as T;
}

export async function getSession() {
const cookieStore = await cookies();
const session = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!session) return null;

  try {
    const user = JSON.parse(session) as User;
    return { user };
  } catch {
    return null;
  }
}

export async function login(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  try {
    const result = await firebaseAuthRequest<{
      localId: string;
      email: string;
      displayName?: string;
    }>('accounts:signInWithPassword', {
      email,
      password,
      returnSecureToken: true,
    });

    const userData: User = {
      id: result.localId,
      name: result.displayName ?? null,
      email: result.email,
    };

const cookieStore = await cookies();
cookieStore.set(SESSION_COOKIE_NAME, JSON.stringify(userData), {
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
    });

    return { success: true };
  } catch (error: any) {
    if (error.code === 'auth/invalid-credential') {
      return { error: 'Invalid email or password.' };
    }
    return { error: 'Login failed. Please try again.' };
  }
}

export async function signup(formData: FormData) {
  const name = formData.get('name') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!name || !email || !password) {
    return { error: 'All fields are required.' };
  }

  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters long.' };
  }

  try {
    const signUp = await firebaseAuthRequest<{
      localId: string;
      email: string;
      idToken: string;
    }>('accounts:signUp', {
      email,
      password,
      returnSecureToken: true,
    });

    const profile = await firebaseAuthRequest<{
      displayName?: string;
    }>('accounts:update', {
      idToken: signUp.idToken,
      displayName: name,
      returnSecureToken: true,
    });

    const userData: User = {
      id: signUp.localId,
      name: profile.displayName ?? name,
      email: signUp.email,
    };

const cookieStore = await cookies();
cookieStore.set(SESSION_COOKIE_NAME, JSON.stringify(userData), {
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
    });

    return { success: true };
  } catch (error: any) {
    if (error.code === 'auth/email-already-in-use') {
      return { error: 'Email already in use.' };
    }
    return { error: 'Signup failed. Please try again.' };
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    expires: new Date(0),
  });
}
  