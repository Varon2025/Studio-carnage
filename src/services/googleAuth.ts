import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

// Private personal access: only the app owner's Google account can connect Google Drive
export const ALLOWED_OWNER_EMAIL = 'varoncisco@gmail.com';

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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({
  login_hint: ALLOWED_OWNER_EMAIL,
  prompt: 'select_account',
});

let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedGisUser: DriveAuthUser | null = null;

function shouldPreferDirectGoogleIdentity(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  const isAiStudioOrLocal =
    host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app');
  const gisReady = Boolean(
    (window as GoogleIdentityWindow).google?.accounts?.oauth2?.initTokenClient
  );
  // On external deployments like Vercel (*.vercel.app), Google Identity Services avoids
  // cross-domain Firebase iframe tracking blocks (auth/network-request-failed on Safari/Brave/Chrome).
  return !isAiStudioOrLocal && gisReady && Boolean(firebaseConfig.oAuthClientId);
}

async function signInWithGoogleIdentityServices(): Promise<{
  user: DriveAuthUser;
  accessToken: string;
}> {
  const oauth2 = (window as GoogleIdentityWindow).google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient || !firebaseConfig.oAuthClientId) {
    throw new Error('Google Identity Services indisponible dans ce navigateur.');
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      const err = new Error('La connexion Google a expiré. Réessayez.');
      (err as Error & { code?: string }).code = 'auth/popup-closed-by-user';
      reject(err);
    }, 45000);

    const finishResolve = (token: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(token);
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
        finishResolve(resp.access_token);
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

    client.requestAccessToken({ prompt: 'select_account', hint: ALLOWED_OWNER_EMAIL });
  });

  // Verify the authenticated account email strictly matches the private owner
  const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!profileRes.ok) {
    throw new Error('Impossible de vérifier le compte Google connecté.');
  }

  const profile = (await profileRes.json()) as { email?: string; name?: string };
  if (!isAllowedOwnerEmail(profile.email)) {
    oauth2.revoke?.(accessToken);
    cachedAccessToken = null;
    cachedGisUser = null;
    throw new UnauthorizedAccountError();
  }

  const user: DriveAuthUser = {
    email: profile.email ?? ALLOWED_OWNER_EMAIL,
    displayName: profile.name ?? 'Parent',
  };

  cachedAccessToken = accessToken;
  cachedGisUser = user;
  return { user, accessToken };
}

export const initAuth = (
  onAuthSuccess?: (user: DriveAuthUser, token: string) => void,
  onAuthFailure?: (reason?: string) => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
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
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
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
      await auth.signOut().catch(() => {});
      throw new UnauthorizedAccountError();
    }

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Impossible de récupérer le jeton d’accès Google Drive.');
    }

    cachedAccessToken = credential.accessToken;
    cachedGisUser = null;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const clearAccessToken = () => {
  cachedAccessToken = null;
  cachedGisUser = null;
};

export const logout = async () => {
  const tokenToRevoke = cachedAccessToken;
  cachedAccessToken = null;
  cachedGisUser = null;
  if (tokenToRevoke && typeof window !== 'undefined') {
    (window as GoogleIdentityWindow).google?.accounts?.oauth2?.revoke?.(tokenToRevoke);
  }
  await auth.signOut().catch(() => {});
};
