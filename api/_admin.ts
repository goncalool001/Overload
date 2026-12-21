import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';

/** The Firebase Admin app from FIREBASE_SERVICE_ACCOUNT (the JSON on one line), or null when it is not set. */
export function adminApp(): App | null {
  const account = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!account) return null;
  return getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(account) as Record<string, string>) });
}
