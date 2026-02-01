import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  type Auth,
  type UserCredential,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function isFirebaseConfigured(): boolean {
  return !!(
    typeof firebaseConfig.apiKey === "string" &&
    firebaseConfig.apiKey.length > 0 &&
    typeof firebaseConfig.authDomain === "string" &&
    firebaseConfig.authDomain.length > 0 &&
    typeof firebaseConfig.projectId === "string" &&
    firebaseConfig.projectId.length > 0
  );
}

let firebaseApp: FirebaseApp | null = null;
let firebaseAuthInstance: Auth | null = null;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured()) return null;
  if (firebaseAuthInstance) return firebaseAuthInstance;
  if (!firebaseApp) {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  firebaseAuthInstance = getAuth(firebaseApp);
  return firebaseAuthInstance;
}

export function isFirebaseAuthAvailable(): boolean {
  return isFirebaseConfigured();
}

/**
 * Sign in with Google via Firebase (free OAuth).
 * Returns the Firebase ID token to send to the backend for session creation.
 */
export async function signInWithGoogle(): Promise<string> {
  const a = getFirebaseAuth();
  if (!a) throw new Error("Firebase Auth is not configured. Set VITE_FIREBASE_* env variables.");
  const provider = new GoogleAuthProvider();
  const result: UserCredential = await signInWithPopup(a, provider);
  const token = await result.user.getIdToken();
  if (!token) throw new Error("Failed to get ID token");
  return token;
}
