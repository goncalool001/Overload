import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

/**
 * This deployment serves one person: the owner of the Hevy key. Returns their
 * uid, or the error to send back. It fails closed: with anything missing or
 * wrong, nobody gets in.
 */
export async function requireOwner(authorization: string | undefined): Promise<{ uid: string } | { status: number; error: string }> {
  const owner = process.env.OWNER_EMAIL;
  const account = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!owner || !account) return { status: 503, error: 'sign-in is not configured' };

  const token = /^Bearer (.+)$/.exec(authorization ?? '')?.[1];
  if (!token) return { status: 401, error: 'sign in first' };
  try {
    if (getApps().length === 0) initializeApp({ credential: cert(JSON.parse(account) as Record<string, string>) });
    const user = await getAuth().verifyIdToken(token);
    if (!user.email_verified || user.email?.toLowerCase() !== owner.toLowerCase()) return { status: 403, error: 'this account is not the owner' };
    return { uid: user.uid };
  } catch {
    return { status: 401, error: 'the session is not valid' };
  }
}
