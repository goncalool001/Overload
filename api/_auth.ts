import { getAuth } from 'firebase-admin/auth';
import { adminApp } from './_admin.js';

/**
 * This deployment serves one person: the owner of the Hevy key. Returns their
 * uid, or the error to send back. It fails closed: with anything missing or
 * wrong, nobody gets in.
 */
export async function requireOwner(authorization: string | undefined): Promise<{ uid: string } | { status: number; error: string }> {
  const owner = process.env.OWNER_EMAIL;
  if (!owner || !process.env.FIREBASE_SERVICE_ACCOUNT) return { status: 503, error: 'sign-in is not configured' };

  const token = /^Bearer (.+)$/.exec(authorization ?? '')?.[1];
  if (!token) return { status: 401, error: 'sign in first' };
  try {
    const user = await getAuth(adminApp()!).verifyIdToken(token);
    if (!user.email_verified || user.email?.toLowerCase() !== owner.toLowerCase()) return { status: 403, error: 'this account is not the owner' };
    return { uid: user.uid };
  } catch {
    return { status: 401, error: 'the session is not valid' };
  }
}
