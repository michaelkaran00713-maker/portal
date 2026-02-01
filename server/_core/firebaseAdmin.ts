import * as admin from "firebase-admin";
import { ENV } from "./env";

let initialized = false;

export type FirebaseDecodedToken = {
  uid: string;
  email?: string;
  name?: string;
};

function initFirebaseAdmin(): void {
  if (initialized) return;
  if (!ENV.firebaseProjectId || !ENV.firebaseClientEmail || !ENV.firebasePrivateKey) {
    return;
  }
  const privateKey = ENV.firebasePrivateKey.replace(/\\n/g, "\n");
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: ENV.firebaseProjectId,
      clientEmail: ENV.firebaseClientEmail,
      privateKey,
    }),
  });
  initialized = true;
}

export function isFirebaseAdminAvailable(): boolean {
  return !!(
    ENV.firebaseProjectId &&
    ENV.firebaseClientEmail &&
    ENV.firebasePrivateKey
  );
}

/**
 * Verify a Firebase ID token and return uid, email, name.
 * Returns null if Firebase Admin is not configured or verification fails.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<FirebaseDecodedToken | null> {
  if (!isFirebaseAdminAvailable()) return null;
  initFirebaseAdmin();
  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email ?? undefined,
      name: decoded.name ?? decoded.email ?? undefined,
    };
  } catch {
    return null;
  }
}
