import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth } from './firebaseClient';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

// Private personal access: only the app owner's Google account can connect Google Drive
export const ALLOWED_OWNER_EMAIL = 'varoncisco@gmail.com';

// Non-sensitive browser flag remembering that the owner previously connected Google on this device
// (NO access token is ever stored in localStorage/sessionStorage — token stays strictly in memory!)
const OWNER_CONNECTED_HINT_KEY = 'atelier_carnage_google_owner_hint_v1';

export interface DriveAuthUser {
  email: string | null;
  displayName?: string | null;
}

export function isAllowedOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ALLOWED_OWNER_EMAIL;
}

export class UnauthorizedAccountError extends Error {
  constructor(
    message = `Accès privé : seul le compte propriétaire (${ALLOWED_OWNER_EMAIL}) est autorisé à connecter Google Drive.`
  ) {
    super(message);
    this.name = 'UnauthorizedAccountError';
  }
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void;
}

interface GoogleIdentityWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          hint?: string;
          callback: (resp: GisTokenResponse) => void;
          error_callback?: (err: { type?: string; message?: string }) => void;
        }) => GisTokenClient;
        revoke?: (token: string, done?: () => void) => void;
      };
    };
  };
}

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({
  login_hint: ALLOWED_OWNER_EMAIL,
  prompt: 'select_account',
});

let isSigningIn = false;
// Access token is cached strictly in memory (never in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let cachedGisUser: DriveAuthUser | null = null;
let tokenRefreshTimerId: number | null = null;
let activeRefreshListener: ((user: DriveAuthUser, token: string) => void) | null = null;

function setOwnerConnectedHint(connected: boolean): void {
  try {
    if (connected) {
      localStorage.setItem(OWNER_CONNECTED_HINT_KEY, '1');
    } else {
      localStorage.removeItem(OWNER_CONNECTED_HINT_KEY);
    }
  } catch {
    // Ignore storage issues
  }
}

export function hasPreviousGoogleConnectionHint(): boolean {
  try {
    return localStorage.getItem(OWNER_CONNECTED_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function clearTokenRefreshTimer(): void {
  if (tokenRefreshTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(tokenRefreshTimerId);
    tokenRefreshTimerId = null;
  }
}

function getGisOAuth2() {
  if (typeof window === 'undefined') return null;
  return (window as GoogleIdentityWindow).google?.accounts?.oauth2 ?? null;
}

async function waitForGisOAuth2(maxWaitMs = 2200) {
  const existing = getGisOAuth2();
  if (existing?.initTokenClient) return existing;
  if (typeof window === 'undefined') return null;

  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    await new Promise((r) => window.setTimeout(r, 120));
    const ready = getGisOAuth2();
    if (ready?.initTokenClient) return ready;
  }
  return null;
}

function shouldPreferDirectGoogleIdentity(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  const isAiStudioOrLocal =
    host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app');
  const gisReady = Boolean(getGisOAuth2()?.initTokenClient);
  // On external deployments like Vercel (*.vercel.app), Google Identity Services avoids
  // cross-domain Firebase iframe tracking blocks (auth/network-request-failed on Safari/Brave/Chrome).
  return !isAiStudioOrLocal && gisReady && Boolean(firebaseConfig.oAuthClientId);
}

function scheduleSilentTokenRefresh(expiresInSec?: number): void {
  clearTokenRefreshTimer();
  if (typeof window === 'undefined') return;
  // Refresh ~6 minutes before expiry (default Google token = 3600s -> refresh at ~54 min)
  const safeSeconds = Math.max(300, (expiresInSec ?? 3600) - 360);
  tokenRefreshTimerId = window.setTimeout(() => {
    void trySilentGoogleReconnect().then((res) => {
      if (res && activeRefreshListener) {
        activeRefreshListener(res.user, res.accessToken);
      }
    });
  }, safeSeconds * 1000);
}

async function fetchAndVerifyOwnerProfile(accessToken: string): Promise<DriveAuthUser> {
  const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!profileRes.ok) {
    throw new Error('Impossible de vérifier le compte Google connecté.');
  }

  const profile = (await profileRes.json()) as { email?: string; name?: string };
  if (!isAllowedOwnerEmail(profile.email)) {
    getGisOAuth2()?.revoke?.(accessToken);
    cachedAccessToken = null;
    cachedGisUser = null;
    setOwnerConnectedHint(false);
    throw new UnauthorizedAccountError();
  }

  return {
    email: profile.email ?? ALLOWED_OWNER_EMAIL,
    displayName: profile.name ?? 'Parent',
  };
}

async function requestGisAccessToken(
  promptMode: '' | 'select_account',
  timeoutMs: number
): Promise<{ accessToken: string; expiresIn?: number }> {
  const oauth2 = await waitForGisOAuth2(promptMode === '' ? 1800 : 2500);
  if (!oauth2?.initTokenClient || !firebaseConfig.oAuthClientId) {
    throw new Error('Google Identity Services indisponible dans ce navigateur.');
  }

  return new Promise<{ accessToken: string; expiresIn?: number }>((resolve, reject) => {
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      const err = new Error('La connexion Google a expiré. Réessayez.');
      (err as Error & { code?: string }).code =
        promptMode === '' ? 'gis/silent-timeout' : 'auth/popup-closed-by-user';
      reject(err);
    }, timeoutMs);

    const finishResolve = (val: { accessToken: string; expiresIn?: number }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(val);
    };

    const finishReject = (err: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      reject(err);
    };

    const client = oauth2.initTokenClient({
      client_id: firebaseConfig.oAuthClientId,
      scope: [...SCOPES, 'openid', 'email', 'profile'].join(' '),
      hint: ALLOWED_OWNER_EMAIL,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          const err = new Error(resp.error_description || resp.error || 'Connexion Google refusée.');
          (err as Error & { code?: string }).code = resp.error || 'gis/failed';
          finishReject(err);
          return;
        }
        finishResolve({ accessToken: resp.access_token, expiresIn: resp.expires_in });
      },
      error_callback: (err) => {
        const mapped = new Error(err.message || 'Fenêtre Google fermée ou bloquée.');
        (mapped as Error & { code?: string }).code =
          err.type === 'popup_closed'
            ? 'auth/popup-closed-by-user'
            : err.type === 'popup_failed_to_open'
              ? 'auth/popup-blocked'
              : 'gis/popup-error';
        finishReject(mapped);
      },
    });

    client.requestAccessToken({ prompt: promptMode, hint: ALLOWED_OWNER_EMAIL });
  });
}

function formatFirebaseAuthError(err: unknown): string {
  if (err instanceof UnauthorizedAccountError) {
    return err.message;
  }
  const code = (err as { code?: string })?.code ?? '';
  if (code === 'auth/popup-blocked') {
    return 'La fenêtre de connexion Google a été bloquée par ton navigateur. Autorise les fenêtres pop-up puis réessaie.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Connexion annulée avant la fin. Clique à nouveau pour activer la synchro Firebase.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'ce domaine';
    return `Domaine « ${host} » non autorisé dans Firebase Auth (Console Firebase → Authentication → Settings → Authorized domains).`;
  }
  if (code === 'auth/network-request-failed') {
    return 'Connexion réseau impossible vers Firebase. Vérifie ta connexion internet et réessaie.';
  }
  const msg = err instanceof Error ? err.message : '';
  return msg
    ? `Échec de connexion Firebase : ${msg}`
    : 'Impossible d’activer Firebase pour le moment. Réessaie la connexion Google.';
}

async function bridgeTokenToFirebaseAuth(accessToken: string): Promise<{ ok: boolean; error?: string }> {
  if (auth.currentUser && auth.currentUser.emailVerified && isAllowedOwnerEmail(auth.currentUser.email)) {
    await auth.currentUser.getIdToken(true).catch(() => {});
    return { ok: true };
  }
  try {
    const firebaseCred = GoogleAuthProvider.credential(null, accessToken);
    const result = await signInWithCredential(auth, firebaseCred);
    if (result.user?.uid && result.user.emailVerified) {
      await result.user.getIdToken(true).catch(() => {});
      return { ok: true };
    }
    return { ok: false, error: 'Le compte Google n’a pas retourné d’email vérifié pour Firebase.' };
  } catch (err) {
    console.warn('[FirebaseAuth] GIS -> Firebase Auth bridge failed:', err);
    return { ok: false, error: formatFirebaseAuthError(err) };
  }
}

/**
 * Silently establishes a verified Firebase Auth session using the already-active
 * user or cached Google access token without opening any popup window.
 */
export async function trySilentFirebaseCloudBridge(): Promise<string | null> {
  if (auth.currentUser && auth.currentUser.emailVerified && isAllowedOwnerEmail(auth.currentUser.email)) {
    try {
      const tokenResult = await auth.currentUser.getIdTokenResult(false);
      if (tokenResult.claims.email_verified === true) {
        return auth.currentUser.uid;
      }
      const refreshed = await auth.currentUser.getIdTokenResult(true);
      if (refreshed.claims.email_verified === true) {
        return auth.currentUser.uid;
      }
    } catch {
      // Fall through to cachedAccessToken bridge
    }
  }
  if (cachedAccessToken) {
    const bridged = await bridgeTokenToFirebaseAuth(cachedAccessToken);
    if (bridged.ok && auth.currentUser?.uid && auth.currentUser.emailVerified) {
      return auth.currentUser.uid;
    }
  }
  return null;
}

export async function ensureFirebaseCloudAuth(
  forceRefresh = false
): Promise<{ ok: boolean; error?: string }> {
  if (auth.currentUser && auth.currentUser.emailVerified && isAllowedOwnerEmail(auth.currentUser.email)) {
    try {
      const tokenResult = await auth.currentUser.getIdTokenResult(forceRefresh);
      if (tokenResult.claims.email_verified === true) {
        return { ok: true };
      }
    } catch (tokenErr) {
      console.warn('[FirebaseAuth] ID token refresh failed, re-authenticating:', tokenErr);
    }
  }
  if (cachedAccessToken) {
    const bridged = await bridgeTokenToFirebaseAuth(cachedAccessToken);
    if (bridged.ok && auth.currentUser) {
      try {
        const tokenResult = await auth.currentUser.getIdTokenResult(true);
        if (tokenResult.claims.email_verified === true) {
          return { ok: true };
        }
      } catch {
        // Fall through to popup sign-in
      }
    }
  }
  try {
    const result = await signInWithPopup(auth, provider);
    if (!isAllowedOwnerEmail(result.user.email)) {
      await auth.signOut().catch(() => {});
      throw new UnauthorizedAccountError();
    }
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
      cachedGisUser = {
        email: result.user.email,
        displayName: result.user.displayName,
      };
      setOwnerConnectedHint(true);
    }
    if (result.user.uid && result.user.emailVerified) {
      await result.user.getIdToken(true).catch(() => {});
      return { ok: true };
    }
    return { ok: false, error: 'Compte connecté mais email non vérifié pour Firestore.' };
  } catch (err) {
    console.warn('[FirebaseAuth] ensureFirebaseCloudAuth popup failed:', err);
    return { ok: false, error: formatFirebaseAuthError(err) };
  }
}

async function signInWithGoogleIdentityServices(): Promise<{
  user: DriveAuthUser;
  accessToken: string;
}> {
  const { accessToken, expiresIn } = await requestGisAccessToken('select_account', 45000);
  const user = await fetchAndVerifyOwnerProfile(accessToken);
  await bridgeTokenToFirebaseAuth(accessToken);

  cachedAccessToken = accessToken;
  cachedGisUser = user;
  setOwnerConnectedHint(true);
  scheduleSilentTokenRefresh(expiresIn);
  return { user, accessToken };
}

/**
 * Attempts a zero-click silent OAuth access token renewal via Google Identity Services
 * when the owner already granted Drive permission on this browser.
 * Returns null cleanly if user interaction is required.
 */
export async function trySilentGoogleReconnect(): Promise<{
  user: DriveAuthUser;
  accessToken: string;
} | null> {
  if (typeof window === 'undefined' || !firebaseConfig.oAuthClientId) return null;
  if (isSigningIn) return null;

  try {
    const { accessToken, expiresIn } = await requestGisAccessToken('', 4500);
    const user = await fetchAndVerifyOwnerProfile(accessToken);
    await bridgeTokenToFirebaseAuth(accessToken);
    cachedAccessToken = accessToken;
    cachedGisUser = user;
    setOwnerConnectedHint(true);
    scheduleSilentTokenRefresh(expiresIn);
    return { user, accessToken };
  } catch {
    return null;
  }
}

export const initAuth = (
  onAuthSuccess?: (user: DriveAuthUser, token: string) => void,
  onAuthFailure?: (reason?: string) => void
) => {
  activeRefreshListener = onAuthSuccess ?? null;
  let silentAttempted = false;

  const unsubscribe = onAuthStateChanged(auth, async (user: User | null) => {
    if (cachedAccessToken && cachedGisUser) {
      if (onAuthSuccess) onAuthSuccess(cachedGisUser, cachedAccessToken);
      return;
    }

    if (user) {
      if (!isAllowedOwnerEmail(user.email)) {
        cachedAccessToken = null;
        await auth.signOut().catch(() => {});
        if (onAuthFailure) {
          onAuthFailure(new UnauthorizedAccountError().message);
        }
        return;
      }

      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
        return;
      }
    }

    // If user previously connected Google on this device (or Firebase remembers the user),
    // try one silent GIS token refresh before showing the login button so they don't have to re-login!
    if (!silentAttempted && !isSigningIn && (user || hasPreviousGoogleConnectionHint())) {
      silentAttempted = true;
      const silentResult = await trySilentGoogleReconnect();
      if (silentResult) {
        if (onAuthSuccess) onAuthSuccess(silentResult.user, silentResult.accessToken);
        return;
      }
    }

    if (!isSigningIn) {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });

  return () => {
    activeRefreshListener = null;
    clearTokenRefreshTimer();
    unsubscribe();
  };
};

export const googleSignIn = async (): Promise<{ user: DriveAuthUser; accessToken: string }> => {
  try {
    isSigningIn = true;

    // On Vercel / custom domains, use direct Google Identity Services (no cross-domain Firebase iframe)
    if (shouldPreferDirectGoogleIdentity()) {
      return await signInWithGoogleIdentityServices();
    }

    const result = await signInWithPopup(auth, provider);

    if (!isAllowedOwnerEmail(result.user.email)) {
      cachedAccessToken = null;
      setOwnerConnectedHint(false);
      await auth.signOut().catch(() => {});
      throw new UnauthorizedAccountError();
    }

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Impossible de récupérer le jeton d’accès Google Drive.');
    }

    cachedAccessToken = credential.accessToken;
    cachedGisUser = {
      email: result.user.email,
      displayName: result.user.displayName,
    };
    setOwnerConnectedHint(true);
    scheduleSilentTokenRefresh(3600);
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const clearAccessToken = () => {
  clearTokenRefreshTimer();
  cachedAccessToken = null;
  cachedGisUser = null;
};

export const logout = async () => {
  clearTokenRefreshTimer();
  setOwnerConnectedHint(false);
  const tokenToRevoke = cachedAccessToken;
  cachedAccessToken = null;
  cachedGisUser = null;
  if (tokenToRevoke) {
    getGisOAuth2()?.revoke?.(tokenToRevoke);
  }
  await auth.signOut().catch(() => {});
};
