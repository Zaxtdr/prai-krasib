import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInAnonymously, User } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

const ANON_INIT_TS_KEY = 'phrai_krasip_anon_init_ts';
let inFlightAnonPromise: Promise<User | null> | null = null;

async function performGuardedAnonymousSignIn(): Promise<User | null> {
  await auth.authStateReady();
  if (auth.currentUser) {
    return auth.currentUser;
  }

  // If another tab just initiated anonymous sign-in within the last 3s, wait briefly for IndexedDB sync
  try {
    const recentTs = Number(localStorage.getItem(ANON_INIT_TS_KEY) ?? '0');
    if (recentTs > 0 && Date.now() - recentTs < 3000) {
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      if (auth.currentUser) {
        return auth.currentUser;
      }
    }
    localStorage.setItem(ANON_INIT_TS_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors in strict private modes
  }

  const cred = await signInAnonymously(auth);
  return cred.user;
}

/**
 * Ensures an authenticated session (existing or anonymous) without racing across tabs or re-mounts.
 */
export function ensureAnonymousSession(): Promise<User | null> {
  if (auth.currentUser) {
    return Promise.resolve(auth.currentUser);
  }
  if (inFlightAnonPromise) {
    return inFlightAnonPromise;
  }

  const run = async (): Promise<User | null> => {
    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
      return navigator.locks.request('phrai_krasip_anon_auth_lock', async () => {
        return performGuardedAnonymousSignIn();
      });
    }
    return performGuardedAnonymousSignIn();
  };

  inFlightAnonPromise = run().finally(() => {
    inFlightAnonPromise = null;
  });

  return inFlightAnonPromise;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
