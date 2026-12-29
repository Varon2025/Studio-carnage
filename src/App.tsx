import { useCallback, useEffect, useRef, useState } from 'react';
import { Archive, BookmarkCheck, BookOpen, Cloud, Dices, Gamepad2, ShieldCheck, Users } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  AcceptedMission,
  ActiveDraw,
  AiPhotoAward,
  AppView,
  Artist,
  ArtistColorKey,
  BookDrawingLink,
  BookLayoutConfig,
  BookLinksMap,
  BookSaveStatus,
  CarnageMode,
  ChallengeCard,
  ContestRound,
  CustomWordBank,
  DrawingPrompt,
  FamilyProfileSession,
  FamilySecurityConfig,
  GameModeType,
  GeneratorSettings,
  MissionGeminiTips,
  MissionUploadPrefill,
  ReferenceImageItem,
  SuggestedWordItem,
  WordBankCategory,
} from './types';
import {
  ARTIST_COLOR_STYLES,
  CHALLENGE_CARDS,
  CHALLENGE_TRIO_TIERS,
  createActiveDraw,
  createMultiWordPrompt,
  DRAWING_PROMPTS,
  getActiveBaseChallenges,
  getActiveBasePrompts,
  getActiveWordBanksByCategory,
  getDefaultSelectedChallengeIds,
  getMergedCategoryWords,
  isChallengeTitleInBase,
  isPromptTitleInBase,
  normalizeWordKey,
  pickChallengeForIntensity,
  pickChallengeTrioForAge,
  pickGraphicStyle,
  pickMultiplePromptsForAges,
  pickPromptForAges,
  pickWordWithCategory,
  setFirestoreChallengesOverride,
  setFirestorePromptsOverride,
  setFirestoreWordCatalogOverride,
  WORD_BANK_CATEGORY_KEYS,
  WORD_CATEGORY_LABELS,
} from './data/carnageData';
import { COMIC_3_PANEL_PROMPTS, pickComicPromptsForAges } from './data/gameModesData';
import {
  loadAcceptedMissions,
  loadActiveProfileSession,
  loadArchives,
  loadArtists,
  loadBookLayout,
  loadBookLinks,
  loadBookPendingSync,
  loadCustomChallenges,
  loadCustomPrompts,
  loadCustomWords,
  loadSavedActiveDraw,
  loadSecurityConfig,
  loadSettings,
  saveAcceptedMissions,
  saveActiveDraw,
  saveActiveProfileSession,
  saveArchives,
  saveArtists,
  saveBookLayout,
  saveBookLinks,
  saveBookPendingSync,
  saveCustomChallenges,
  saveCustomPrompts,
  saveCustomWords,
  saveSecurityConfig,
  saveSettings,
} from './utils/storage';
import { playDrawSound, playRerollSound } from './utils/soundFx';
import {
  clearAccessToken,
  DriveAuthUser,
  ensureFirebaseCloudAuth,
  googleSignIn,
  initAuth,
  logout,
  trySilentFirebaseCloudBridge,
  UnauthorizedAccountError,
} from './services/googleAuth';
import { DriveAuthError, uploadDrawingToDrive } from './services/googleDrive';
import { auth } from './services/firebaseClient';
import {
  buildMissionExpectedSummary,
  deleteCustomChallengeFromFirestore,
  deleteCustomPromptFromFirestore,
  deleteCustomWordFromFirestore,
  deleteMissionFromFirestore,
  sanitizeFirestoreId,
  saveBookLayoutToFirestore,
  saveBookLinksToFirestore,
  saveChallengesCatalogToFirestore,
  savePromptsCatalogToFirestore,
  saveStudioArtistsToFirestore,
  saveWordsCatalogToFirestore,
  seedFullCatalogToFirestore,
  subscribeFamilyFullCatalog,
  subscribeFamilyStudioData,
  updateMissionReferencesInFirestore,
  updateMissionStatusInFirestore,
  updateMissionTipsInFirestore,
  upsertCustomChallengeToFirestore,
  upsertCustomPromptToFirestore,
  upsertCustomWordToFirestore,
  upsertMissionToFirestore,
} from './services/familyStudioFirestore';
import { GeneratorView } from './components/GeneratorView';
import { ContestView } from './components/ContestView';
import { ArtistsView } from './components/ArtistsView';
import { ArchivesView } from './components/ArchivesView';
import { FamilyGamesView } from './components/FamilyGamesView';
import { FamilyLoginScreen } from './components/FamilyLoginScreen';
import { MissionBriefPanel } from './components/MissionBriefPanel';
import { MissionsResumeView } from './components/MissionsResumeView';
import { SketchbookView } from './components/SketchbookView';
import { OfflineIndicator } from './components/OfflineIndicator';

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Dices }[] = [
  { id: 'generator', label: 'Atelier', icon: Dices },
  { id: 'book', label: 'Mon Book', icon: BookOpen },
  { id: 'missions', label: 'Reprendre', icon: BookmarkCheck },
  { id: 'family_games', label: 'Jeux famille', icon: Gamepad2 },
  { id: 'artists', label: 'Artistes', icon: Users },
  { id: 'archives', label: 'Archives', icon: Archive },
];

export default function App() {
  const [view, setView] = useState<AppView>('generator');
  const [artists, setArtists] = useState<Artist[]>(() => loadArtists());
  const [settings, setSettings] = useState<GeneratorSettings>(() => loadSettings());
  const [archives, setArchives] = useState<ContestRound[]>(() => loadArchives());
  const [customWords, setCustomWords] = useState<CustomWordBank>(() => loadCustomWords());
  const [customPrompts, setCustomPrompts] = useState<DrawingPrompt[]>(() => loadCustomPrompts());
  const [customChallenges, setCustomChallenges] = useState<ChallengeCard[]>(() =>
    loadCustomChallenges()
  );
  const [acceptedMissions, setAcceptedMissions] = useState<AcceptedMission[]>(() =>
    loadAcceptedMissions()
  );
  const [bookLinks, setBookLinks] = useState<BookLinksMap>(() => loadBookLinks());
  const [bookLayout, setBookLayout] = useState<BookLayoutConfig>(() => loadBookLayout());
  const [draw, setDraw] = useState<ActiveDraw>(
    () => loadSavedActiveDraw() ?? createActiveDraw(loadArtists(), loadSettings(), null)
  );

  // Family profile & PIN access state
  const [security, setSecurity] = useState<FamilySecurityConfig>(() => loadSecurityConfig());
  const [activeSession, setActiveSession] = useState<FamilyProfileSession | null>(() => {
    const saved = loadActiveProfileSession();
    if (saved) return saved;
    const sec = loadSecurityConfig();
    return sec.requireLoginOnStart ? null : { role: 'parent' };
  });
  const [showProfileSwitcher, setShowProfileSwitcher] = useState(false);
  const [autoOpenUploader, setAutoOpenUploader] = useState(false);
  const [expressAutoStartNonce, setExpressAutoStartNonce] = useState(0);
  const [missionUploadPrefill, setMissionUploadPrefill] = useState<MissionUploadPrefill | null>(
    null
  );
  const [activeBriefMissionId, setActiveBriefMissionId] = useState<string | null>(null);
  const [draftReferenceImages, setDraftReferenceImages] = useState<ReferenceImageItem[]>([]);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [catalogSyncStatus, setCatalogSyncStatus] = useState<{
    words: boolean;
    challenges: boolean;
    prompts: boolean;
  }>({ words: false, challenges: false, prompts: false });
  const [catalogMigrating, setCatalogMigrating] = useState(false);
  const [catalogFeedback, setCatalogFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isReconnectingCloud, setIsReconnectingCloud] = useState(false);

  // Google Drive auth state — access token kept strictly in memory
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [driveUser, setDriveUser] = useState<DriveAuthUser | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [offlineMode, setOfflineMode] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [bookSaveStatus, setBookSaveStatus] = useState<BookSaveStatus>(() => {
    const pending = loadBookPendingSync();
    return pending.links || pending.layout ? 'local_only' : 'idle';
  });
  const [bookSaveError, setBookSaveError] = useState<string | null>(null);
  const autoSyncingIdsRef = useRef<Set<string>>(new Set());
  const localSeededUidRef = useRef<string | null>(null);
  const missionsReconciledUidRef = useRef<string | null>(null);
  const syncingMissionIdsRef = useRef<Set<string>>(new Set());
  const firebaseUidRef = useRef<string | null>(null);
  const bookLinksRef = useRef<BookLinksMap>(bookLinks);
  const bookLayoutRef = useRef<BookLayoutConfig>(bookLayout);
  const bookDirtyRef = useRef(loadBookPendingSync());
  const bookMutationVersionRef = useRef(0);
  const lastLocalBookMutationRef = useRef(0);
  const bookWriteInFlightRef = useRef(false);
  const bookFlushQueuedRef = useRef(false);
  const bookFlushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    firebaseUidRef.current = firebaseUid;
  }, [firebaseUid]);

  const flushBookToFirestore = useCallback(async (forceReconnect = false): Promise<boolean> => {
    if (bookFlushTimerRef.current !== null) {
      window.clearTimeout(bookFlushTimerRef.current);
      bookFlushTimerRef.current = null;
    }
    const needLinks = bookDirtyRef.current.links;
    const needLayout = bookDirtyRef.current.layout;
    if (!needLinks && !needLayout && !forceReconnect) {
      return true;
    }
    if (bookWriteInFlightRef.current) {
      bookFlushQueuedRef.current = true;
      return false;
    }

    bookWriteInFlightRef.current = true;
    bookFlushQueuedRef.current = false;
    setBookSaveStatus('saving');
    setBookSaveError(null);

    try {
      let uid =
        firebaseUidRef.current ||
        (auth.currentUser?.emailVerified ? auth.currentUser.uid : null);

      if (!uid) {
        uid = await trySilentFirebaseCloudBridge();
        if (uid) {
          firebaseUidRef.current = uid;
          setFirebaseUid(uid);
        }
      }
      if (!uid && forceReconnect) {
        const res = await ensureFirebaseCloudAuth(true);
        if (res.ok && auth.currentUser?.uid && auth.currentUser.emailVerified) {
          uid = auth.currentUser.uid;
          firebaseUidRef.current = uid;
          setFirebaseUid(uid);
        }
      }

      if (!uid) {
        setBookSaveStatus('local_only');
        setBookSaveError(null);
        return false;
      }

      const startVersion = bookMutationVersionRef.current;
      const writeLinks = needLinks || forceReconnect;
      const writeLayout = needLayout || forceReconnect;
      const linksSnapshot = bookLinksRef.current;
      const layoutSnapshot = bookLayoutRef.current;

      const tasks: Promise<void>[] = [];
      if (writeLinks) {
        tasks.push(saveBookLinksToFirestore(uid, linksSnapshot));
      }
      if (writeLayout) {
        tasks.push(saveBookLayoutToFirestore(uid, layoutSnapshot));
      }
      await Promise.all(tasks);

      if (bookMutationVersionRef.current === startVersion) {
        bookDirtyRef.current = { links: false, layout: false };
        saveBookPendingSync(bookDirtyRef.current);
        setBookSaveStatus('saved');
        setBookSaveError(null);
      } else {
        bookFlushQueuedRef.current = true;
      }
      return true;
    } catch (err) {
      console.error('[Firestore] Book cloud save failed:', err);
      setBookSaveStatus('error');
      setBookSaveError(
        'Enregistré sur cet appareil, mais la synchro cloud a échoué. Clique sur « Enregistrer » pour réessayer.'
      );
      return false;
    } finally {
      bookWriteInFlightRef.current = false;
      if (bookFlushQueuedRef.current) {
        bookFlushQueuedRef.current = false;
        window.setTimeout(() => {
          void flushBookToFirestore(false);
        }, 120);
      }
    }
  }, []);

  const scheduleBookCloudFlush = useCallback(
    (delayMs = 380) => {
      if (bookFlushTimerRef.current !== null) {
        window.clearTimeout(bookFlushTimerRef.current);
      }
      setBookSaveStatus('saving');
      bookFlushTimerRef.current = window.setTimeout(() => {
        bookFlushTimerRef.current = null;
        void flushBookToFirestore(false);
      }, delayMs);
    },
    [flushBookToFirestore]
  );

  const handleForceSaveBook = useCallback(async () => {
    bookDirtyRef.current = { links: true, layout: true };
    saveBookPendingSync(bookDirtyRef.current);
    await flushBookToFirestore(true);
  }, [flushBookToFirestore]);

  useEffect(() => {
    const flushOnHide = () => {
      if (
        (document.visibilityState === 'hidden' || bookFlushTimerRef.current !== null) &&
        (bookDirtyRef.current.links || bookDirtyRef.current.layout)
      ) {
        void flushBookToFirestore(false);
      }
    };
    document.addEventListener('visibilitychange', flushOnHide);
    window.addEventListener('pagehide', flushOnHide);
    return () => {
      document.removeEventListener('visibilitychange', flushOnHide);
      window.removeEventListener('pagehide', flushOnHide);
    };
  }, [flushBookToFirestore]);

  const fullCatalogSynced =
    catalogSyncStatus.words && catalogSyncStatus.challenges && catalogSyncStatus.prompts;

  const pendingNewChallengesCount = (() => {
    if (!catalogSyncStatus.challenges) return 0;
    const activeBase = getActiveBaseChallenges();
    const activeKeys = new Set(activeBase.map((c) => normalizeWordKey(c.title)));
    return CHALLENGE_CARDS.filter((c) => !activeKeys.has(normalizeWordKey(c.title))).length;
  })();

  // Track Firebase Auth UID for Firestore family database sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser && fbUser.emailVerified) {
        setFirebaseUid(fbUser.uid);
      } else {
        setFirebaseUid(null);
        setFirestoreWordCatalogOverride(null);
        setFirestoreChallengesOverride(null);
        setFirestorePromptsOverride(null);
        setCatalogSyncStatus({ words: false, challenges: false, prompts: false });
        setCatalogRevision((r) => r + 1);
      }
    });
    return () => unsub();
  }, []);

  // Push any pending offline/local book edits to Firestore as soon as Firebase Auth connects
  useEffect(() => {
    if (!firebaseUid) return;
    if (bookDirtyRef.current.links || bookDirtyRef.current.layout) {
      void flushBookToFirestore(false);
    }
  }, [firebaseUid, flushBookToFirestore]);

  // Subscribe to Firestore family collections once Firebase user is verified
  useEffect(() => {
    if (!firebaseUid) return;
    const uid = firebaseUid;

    const unsub = subscribeFamilyStudioData(uid, {
      onArtists: (remoteArtists) => {
        setArtists((prev) =>
          remoteArtists.map((remote) => {
            const localMatch = prev.find((l) => l.id === remote.id);
            return {
              ...remote,
              pin: localMatch?.pin,
              password: localMatch?.password,
            };
          })
        );
      },
      onBookLinks: (remoteLinks) => {
        // Never let an older snapshot echo overwrite an in-flight or just-performed local edit
        if (
          bookWriteInFlightRef.current ||
          Date.now() - lastLocalBookMutationRef.current < 2500
        ) {
          return;
        }
        const localLinks = bookLinksRef.current;
        const merged: BookLinksMap = { ...remoteLinks };
        let localHadNewer = false;

        for (const [k, localVal] of Object.entries(localLinks)) {
          const remoteVal = remoteLinks[k];
          if (!remoteVal) {
            if (bookDirtyRef.current.links) {
              merged[k] = localVal;
              localHadNewer = true;
            }
          } else {
            const localTs = localVal.updatedAtIso || '';
            const remoteTs = remoteVal.updatedAtIso || '';
            if (localTs && (!remoteTs || localTs > remoteTs)) {
              merged[k] = localVal;
              localHadNewer = true;
            }
          }
        }

        bookLinksRef.current = merged;
        saveBookLinks(merged);
        setBookLinks(merged);

        if (localHadNewer || bookDirtyRef.current.links) {
          bookDirtyRef.current.links = true;
          saveBookPendingSync(bookDirtyRef.current);
          scheduleBookCloudFlush(300);
        }
      },
      onBookLayout: (remoteLayout) => {
        // Protect pending local layout edits (free collage coordinates, notes, stickers, paper, order)
        if (
          bookWriteInFlightRef.current ||
          Date.now() - lastLocalBookMutationRef.current < 2500
        ) {
          return;
        }
        if (bookDirtyRef.current.layout) {
          // Merge remote spreadStyles we don't have locally, while preserving dirty local edits
          const localLayout = bookLayoutRef.current;
          const mergedSpreads = {
            ...(remoteLayout.spreadStyles ?? {}),
            ...(localLayout.spreadStyles ?? {}),
          };
          const mergedLayout: BookLayoutConfig = {
            ...localLayout,
            spreadStyles: mergedSpreads,
          };
          bookLayoutRef.current = mergedLayout;
          saveBookLayout(mergedLayout);
          setBookLayout(mergedLayout);
          scheduleBookCloudFlush(300);
          return;
        }
        bookLayoutRef.current = remoteLayout;
        saveBookLayout(remoteLayout);
        setBookLayout(remoteLayout);
      },
      onCustomWords: (remoteBank) => {
        setCustomWords((localBank) => {
          const merged: CustomWordBank = { ...remoteBank };
          // Merge any local words not yet pushed and sync them once
          if (localSeededUidRef.current !== uid) {
            (Object.keys(localBank) as WordBankCategory[]).forEach((cat) => {
              const localList = localBank[cat] ?? [];
              const remoteList = merged[cat] ?? [];
              localList.forEach((word) => {
                if (!remoteList.some((w) => normalizeWordKey(w) === normalizeWordKey(word))) {
                  merged[cat] = [...(merged[cat] ?? []), word];
                  void upsertCustomWordToFirestore(uid, cat, word).catch(() => {});
                }
              });
            });
          }
          return merged;
        });
      },
      onCustomChallenges: (remoteChallenges) => {
        setCustomChallenges((localChallenges) => {
          const map = new Map<string, ChallengeCard>();
          remoteChallenges.forEach((c) => map.set(c.id, c));
          if (localSeededUidRef.current !== uid) {
            localChallenges.forEach((c) => {
              const safeId = sanitizeFirestoreId(c.id, 'challenge');
              if (!map.has(safeId) && !map.has(c.id)) {
                map.set(c.id, c);
                void upsertCustomChallengeToFirestore(uid, c).catch(() => {});
              }
            });
          }
          return Array.from(map.values());
        });
      },
      onCustomPrompts: (remotePrompts) => {
        setCustomPrompts((localPrompts) => {
          const map = new Map<string, DrawingPrompt>();
          remotePrompts.forEach((p) => map.set(p.id, p));
          if (localSeededUidRef.current !== uid) {
            localPrompts.forEach((p) => {
              const safeId = sanitizeFirestoreId(p.id, 'prompt');
              if (!map.has(safeId) && !map.has(p.id)) {
                map.set(p.id, p);
                void upsertCustomPromptToFirestore(uid, p).catch(() => {});
              }
            });
          }
          return Array.from(map.values());
        });
      },
      onMissions: (remoteMissions) => {
        setCloudSyncError(null);
        const isFirstReconcile = missionsReconciledUidRef.current !== uid;
        if (isFirstReconcile) {
          missionsReconciledUidRef.current = uid;
          localSeededUidRef.current = uid;
        }

        // Pure state merge only — actual cloud push happens reliably in the dedicated useEffect below
        setAcceptedMissions((localMissions) => {
          const map = new Map<string, AcceptedMission>();
          remoteMissions.forEach((m) => {
            const localMatch = localMissions.find(
              (l) => sanitizeFirestoreId(l.id, 'mission') === m.id || l.id === m.id
            );
            map.set(m.id, {
              ...m,
              syncedToFirestore: true,
              drawSnapshot: localMatch?.drawSnapshot,
            });
          });

          localMissions.forEach((local) => {
            const safeId = sanitizeFirestoreId(local.id, 'mission');
            if (map.has(safeId) || map.has(local.id)) return;
            // On first cloud connect for this session, keep & queue any pre-existing local mission
            // so the sync effect pushes it to Firestore immediately.
            if (isFirstReconcile || !local.syncedToFirestore) {
              map.set(safeId, {
                ...local,
                id: safeId,
                syncedToFirestore: false,
              });
            }
          });

          return Array.from(map.values()).sort((a, b) =>
            b.acceptedAtIso.localeCompare(a.acceptedAtIso)
          );
        });
      },
      onError: (_section, err) => {
        console.warn('[Firestore] Sync listener error:', err);
        setCloudSyncError(
          'Connexion à la base cloud interrompue temporairement. Reconnecte Google si besoin.'
        );
      },
    });

    const unsubCatalog = subscribeFamilyFullCatalog(uid, {
      onWordsCatalog: (remoteWords) => {
        setFirestoreWordCatalogOverride(remoteWords);
        setCatalogSyncStatus((prev) => ({ ...prev, words: remoteWords !== null }));
        setCatalogRevision((r) => r + 1);
      },
      onChallengesCatalog: (remoteChallenges) => {
        setFirestoreChallengesOverride(remoteChallenges);
        setCatalogSyncStatus((prev) => ({ ...prev, challenges: remoteChallenges !== null }));
        setCatalogRevision((r) => r + 1);
      },
      onPromptsCatalog: (remotePrompts) => {
        setFirestorePromptsOverride(remotePrompts);
        setCatalogSyncStatus((prev) => ({ ...prev, prompts: remotePrompts !== null }));
        setCatalogRevision((r) => r + 1);
      },
    });

    return () => {
      unsub();
      unsubCatalog();
    };
  }, [firebaseUid]);

  // Whenever Google Drive is connected, silently ensure Firebase Auth is bridged so cloud sync stays active automatically
  useEffect(() => {
    if (!driveToken || firebaseUid) return;
    let cancelled = false;
    void trySilentFirebaseCloudBridge().then((uid) => {
      if (!cancelled && uid) {
        setFirebaseUid(uid);
        setCloudSyncError(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [driveToken, firebaseUid]);

  // Reliably push any local-only / pending acceptedMissions to Firestore as soon as firebaseUid is active
  useEffect(() => {
    if (!firebaseUid) return;
    const uid = firebaseUid;
    const pending = acceptedMissions.filter(
      (m) => !m.syncedToFirestore && !syncingMissionIdsRef.current.has(m.id)
    );
    if (pending.length === 0) return;

    let cancelled = false;
    pending.forEach((mission) => {
      const safeId = sanitizeFirestoreId(mission.id, 'mission');
      syncingMissionIdsRef.current.add(mission.id);
      syncingMissionIdsRef.current.add(safeId);
      void upsertMissionToFirestore(uid, { ...mission, id: safeId })
        .then(() => {
          syncingMissionIdsRef.current.delete(mission.id);
          syncingMissionIdsRef.current.delete(safeId);
          if (cancelled) return;
          setCloudSyncError(null);
          setAcceptedMissions((prev) =>
            prev.map((m) =>
              m.id === mission.id || sanitizeFirestoreId(m.id, 'mission') === safeId
                ? { ...m, id: safeId, syncedToFirestore: true }
                : m
            )
          );
        })
        .catch((err) => {
          syncingMissionIdsRef.current.delete(mission.id);
          syncingMissionIdsRef.current.delete(safeId);
          if (cancelled) return;
          console.error('[Firestore] Auto-sync pending mission failed:', err);
          setCloudSyncError(
            'Certaines fiches missions attendent la synchronisation cloud. Clique sur « Synchroniser » ou reconnecte Google.'
          );
        });
    });

    return () => {
      cancelled = true;
    };
  }, [firebaseUid, acceptedMissions]);

  useEffect(() => {
    saveSecurityConfig(security);
  }, [security]);

  useEffect(() => {
    saveActiveProfileSession(activeSession);
  }, [activeSession]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setDriveUser(user);
        setDriveToken(token);
        setIsCheckingAuth(false);
        setAuthNotice(null);
      },
      (reason) => {
        setDriveUser(null);
        setDriveToken(null);
        setIsCheckingAuth(false);
        if (reason) {
          setAuthNotice(reason);
        }
      }
    );
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = useCallback(async (): Promise<boolean> => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const { user, accessToken } = await googleSignIn();
      setDriveUser(user);
      setDriveToken(accessToken);
      setOfflineMode(false);
      return true;
    } catch (err: unknown) {
      if (err instanceof UnauthorizedAccountError) {
        setAuthNotice(err.message);
      } else {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code || '')
            : '';
        const host = typeof window !== 'undefined' ? window.location.hostname : '';

        if (code === 'auth/unauthorized-domain') {
          setAuthNotice(
            `Ce domaine (${host}) n’est pas encore autorisé pour la connexion Google.\nAjoutez « ${host} » dans Firebase Console → Authentication → Settings → Authorized domains (projet gen-lang-client-0741962874), puis réessayez.`
          );
        } else if (code === 'auth/popup-blocked') {
          setAuthNotice(
            'La fenêtre de connexion Google a été bloquée par votre navigateur. Autorisez les fenêtres pop-up pour ce site puis réessayez.'
          );
        } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          setAuthNotice('Fenêtre de connexion Google fermée avant la fin. Cliquez à nouveau pour réessayer.');
        } else if (code === 'auth/network-request-failed') {
          setAuthNotice(
            'Votre navigateur ou un bloqueur de pub/pisteur (Safari, Brave, extension) a bloqué la fenêtre Firebase. Désactivez temporairement le bouclier pour ce site ou rechargez la page pour utiliser la connexion Google directe.'
          );
        } else if (code) {
          setAuthNotice(
            `Erreur de connexion Google (${code}). Vérifiez que « https://${host} » est bien dans les Origines JavaScript autorisées de Google Cloud.`
          );
        } else {
          setAuthNotice(
            'Connexion Google Drive annulée ou bloquée par le navigateur. Réessayez en autorisant la fenêtre de connexion.'
          );
        }
      }
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const handleGoogleLogout = useCallback(async () => {
    await logout();
    setDriveUser(null);
    setDriveToken(null);
    setOfflineMode(false);
    setActiveSession(null);
    setShowProfileSwitcher(false);
    setAuthNotice(null);
  }, []);

  const handleDriveAuthExpired = useCallback(() => {
    clearAccessToken();
    setDriveToken(null);
    setAuthNotice('Votre session Google Drive a expiré. Reconnectez-vous pour continuer.');
  }, []);

  // Automatically sync any local-only unsynced drawings to Google Drive as soon as Drive is connected
  useEffect(() => {
    if (!driveToken) return;
    const pending = archives.flatMap((round) =>
      round.photos
        .filter((photo) => !photo.driveFileId && !autoSyncingIdsRef.current.has(photo.id))
        .map((photo) => ({ round, photo }))
    );
    if (pending.length === 0) return;

    let cancelled = false;
    (async () => {
      for (const { round, photo } of pending) {
        if (cancelled) break;
        autoSyncingIdsRef.current.add(photo.id);
        try {
          const matchedArtist = photo.artistId
            ? artists.find((a) => a.id === photo.artistId)
            : null;
          const artistName =
            matchedArtist?.name ||
            round.participantSummaries.find((p) => p.artistId === photo.artistId)?.artistName ||
            round.participantSummaries[0]?.artistName ||
            'Famille';
          const uploaded = await uploadDrawingToDrive(driveToken, {
            dataUrl: photo.dataUrl,
            title: round.promptSummary || 'Dessin libre',
            originalFileName: photo.originalFileName,
            artistName,
            entryType: round.entryType ?? 'contest',
            gameType: round.gameType,
            roundId: round.id,
            missionId: round.missionId,
            dateIso: round.dateIso,
            note: round.note,
          });
          if (!cancelled) {
            const oldKey = `local-${round.id}-${photo.id}`;
            const newKey = `drive:${uploaded.id}`;
            if (bookLinksRef.current[oldKey] && !bookLinksRef.current[newKey]) {
              const migratedLinks: BookLinksMap = {
                ...bookLinksRef.current,
                [newKey]: {
                  ...bookLinksRef.current[oldKey],
                  updatedAtIso: new Date().toISOString(),
                },
              };
              delete migratedLinks[oldKey];
              bookLinksRef.current = migratedLinks;
              saveBookLinks(migratedLinks);
              setBookLinks(migratedLinks);
              bookDirtyRef.current.links = true;
              bookMutationVersionRef.current += 1;
              lastLocalBookMutationRef.current = Date.now();
              saveBookPendingSync(bookDirtyRef.current);
              scheduleBookCloudFlush(400);
            }
            const curLayout = bookLayoutRef.current;
            const needsLayoutMigrate =
              curLayout.customOrder.includes(oldKey) ||
              curLayout.pageBreakBeforeKeys.includes(oldKey) ||
              Boolean(curLayout.spreadStyles?.[oldKey]) ||
              Object.values(curLayout.spreadStyles ?? {}).some((s) =>
                Boolean(s.drawingFrames?.[oldKey])
              );
            if (needsLayoutMigrate) {
              const nextSpreadStyles: BookLayoutConfig['spreadStyles'] = {};
              for (const [sKey, sVal] of Object.entries(curLayout.spreadStyles ?? {})) {
                const targetSKey = sKey === oldKey ? newKey : sKey;
                let nextVal = sVal;
                if (sVal.drawingFrames?.[oldKey]) {
                  const nextFrames = { ...sVal.drawingFrames, [newKey]: sVal.drawingFrames[oldKey] };
                  delete nextFrames[oldKey];
                  nextVal = { ...sVal, drawingFrames: nextFrames };
                }
                nextSpreadStyles[targetSKey] = nextVal;
              }
              const migratedLayout: BookLayoutConfig = {
                ...curLayout,
                customOrder: curLayout.customOrder.map((k) => (k === oldKey ? newKey : k)),
                pageBreakBeforeKeys: curLayout.pageBreakBeforeKeys.map((k) =>
                  k === oldKey ? newKey : k
                ),
                spreadStyles: nextSpreadStyles,
              };
              bookLayoutRef.current = migratedLayout;
              saveBookLayout(migratedLayout);
              setBookLayout(migratedLayout);
              bookDirtyRef.current.layout = true;
              bookMutationVersionRef.current += 1;
              lastLocalBookMutationRef.current = Date.now();
              saveBookPendingSync(bookDirtyRef.current);
              scheduleBookCloudFlush(400);
            }

            setArchives((prev) =>
              prev.map((r) =>
                r.id === round.id
                  ? {
                      ...r,
                      photos: r.photos.map((p) =>
                        p.id === photo.id
                          ? {
                              ...p,
                              driveFileId: uploaded.id,
                              driveFileName: uploaded.name,
                              driveFolderName: uploaded.childFolderName,
                            }
                          : p
                      ),
                    }
                  : r
              )
            );
          }
        } catch (err) {
          autoSyncingIdsRef.current.delete(photo.id);
          if (err instanceof DriveAuthError) {
            handleDriveAuthExpired();
            break;
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [driveToken, archives, artists, handleDriveAuthExpired, scheduleBookCloudFlush]);

  const handleUpdateSecurity = (patch: Partial<FamilySecurityConfig>) => {
    setSecurity((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectSession = (session: FamilyProfileSession) => {
    setActiveSession(session);
    setShowProfileSwitcher(false);
    // If a single child logs in, start cleanly with ONLY that child active (no forced Owen VS Léonie!)
    if (session.role === 'child') {
      const targetExists = artists.some((a) => a.id === session.artistId);
      if (targetExists) {
        const soloUpdated = artists.map((a) => ({
          ...a,
          active: a.id === session.artistId,
        }));
        setArtists(soloUpdated);
        setDraw((prev) => createActiveDraw(soloUpdated, settings, prev));
        if (firebaseUid) {
          void saveStudioArtistsToFirestore(firebaseUid, soloUpdated).catch(() => {});
        }
      }
    }
    playRerollSound(settings.soundEnabled);
  };

  // Persist changes to localStorage
  useEffect(() => {
    saveArtists(artists);
  }, [artists]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveArchives(archives);
  }, [archives]);

  useEffect(() => {
    saveCustomWords(customWords);
  }, [customWords]);

  useEffect(() => {
    saveCustomPrompts(customPrompts);
  }, [customPrompts]);

  useEffect(() => {
    saveCustomChallenges(customChallenges);
  }, [customChallenges]);

  useEffect(() => {
    saveAcceptedMissions(acceptedMissions);
  }, [acceptedMissions]);

  useEffect(() => {
    saveActiveDraw(draw);
  }, [draw]);

  useEffect(() => {
    bookLinksRef.current = bookLinks;
    saveBookLinks(bookLinks);
  }, [bookLinks]);

  useEffect(() => {
    bookLayoutRef.current = bookLayout;
    saveBookLayout(bookLayout);
  }, [bookLayout]);

  const handleUpdateBookLink = useCallback(
    (drawingKey: string, patch: BookDrawingLink) => {
      if (!drawingKey) return;
      const prev = bookLinksRef.current;
      const existing = prev[drawingKey] ?? {};
      const merged: BookDrawingLink = {
        ...existing,
        ...patch,
        updatedAtIso: new Date().toISOString(),
      };
      const next: BookLinksMap = { ...prev, [drawingKey]: merged };
      bookLinksRef.current = next;
      saveBookLinks(next);
      setBookLinks(next);

      bookDirtyRef.current.links = true;
      bookMutationVersionRef.current += 1;
      lastLocalBookMutationRef.current = Date.now();
      saveBookPendingSync(bookDirtyRef.current);
      scheduleBookCloudFlush(360);
    },
    [scheduleBookCloudFlush]
  );

  const handleBatchUpdateBookLinks = useCallback(
    (patches: Record<string, BookDrawingLink>) => {
      const keys = Object.keys(patches);
      if (keys.length === 0) return;
      const nowIso = new Date().toISOString();
      const next: BookLinksMap = { ...bookLinksRef.current };
      for (const key of keys) {
        next[key] = {
          ...(next[key] ?? {}),
          ...patches[key],
          updatedAtIso: nowIso,
        };
      }
      bookLinksRef.current = next;
      saveBookLinks(next);
      setBookLinks(next);

      bookDirtyRef.current.links = true;
      bookMutationVersionRef.current += 1;
      lastLocalBookMutationRef.current = Date.now();
      saveBookPendingSync(bookDirtyRef.current);
      scheduleBookCloudFlush(360);
    },
    [scheduleBookCloudFlush]
  );

  const handleUpdateBookLayout = useCallback(
    (patch: Partial<BookLayoutConfig>) => {
      const next: BookLayoutConfig = {
        ...bookLayoutRef.current,
        ...patch,
      };
      bookLayoutRef.current = next;
      saveBookLayout(next);
      setBookLayout(next);

      bookDirtyRef.current.layout = true;
      bookMutationVersionRef.current += 1;
      lastLocalBookMutationRef.current = Date.now();
      saveBookPendingSync(bookDirtyRef.current);
      scheduleBookCloudFlush(420);
    },
    [scheduleBookCloudFlush]
  );

  const handleAcceptMission = (payload: {
    artistId: string | 'all';
    artistName: string;
    gameType: GameModeType;
    prompt: DrawingPrompt;
    challenges: ChallengeCard[];
    drawSnapshot: ActiveDraw;
    referenceImages?: ReferenceImageItem[];
    geminiTips?: MissionGeminiTips | null;
    openBrief?: boolean;
  }): AcceptedMission => {
    const nowIso = new Date().toISOString();
    const titleKey = normalizeWordKey(payload.prompt.title);
    const refs = payload.referenceImages ?? draftReferenceImages;
    const participantArtistIds =
      payload.artistId !== 'all'
        ? [payload.artistId]
        : artists.filter((a) => a.active).map((a) => a.id);
    const expectedSummary = buildMissionExpectedSummary({
      artistName: payload.artistName,
      isSolo: payload.artistId !== 'all',
      promptTitle: payload.prompt.title,
      themeMode: settings.mode,
      graphicStyleTitle: payload.drawSnapshot.graphicStyle?.title,
      challenges: payload.challenges,
      words: payload.prompt.twoWords,
    });

    const existingMission = acceptedMissions.find(
      (m) =>
        m.status === 'active' &&
        m.artistId === payload.artistId &&
        normalizeWordKey(m.prompt.title) === titleKey
    );

    const carriedTips =
      payload.geminiTips ?? payload.prompt.geminiTips ?? existingMission?.geminiTips ?? null;

    const savedMission: AcceptedMission = existingMission
      ? {
          ...existingMission,
          acceptedAtIso: nowIso,
          artistName: payload.artistName,
          participantArtistIds,
          gameType: payload.gameType,
          themeMode: settings.mode,
          durationMinutes: settings.defaultDurationMinutes,
          intensity: settings.intensity,
          graphicStyle: payload.drawSnapshot.graphicStyle ?? null,
          prompt: payload.prompt,
          challenges: payload.challenges,
          expectedSummary,
          geminiTips: carriedTips,
          referenceImages: refs.length > 0 ? refs : existingMission.referenceImages ?? [],
          drawSnapshot: payload.drawSnapshot,
          syncedToFirestore: false,
        }
      : {
          id: sanitizeFirestoreId(
            `mission_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`,
            'mission'
          ),
          acceptedAtIso: nowIso,
          artistId: payload.artistId,
          artistName: payload.artistName,
          participantArtistIds,
          gameType: payload.gameType,
          themeMode: settings.mode,
          durationMinutes: settings.defaultDurationMinutes,
          intensity: settings.intensity,
          graphicStyle: payload.drawSnapshot.graphicStyle ?? null,
          prompt: payload.prompt,
          challenges: payload.challenges,
          expectedSummary,
          geminiTips: carriedTips,
          referenceImages: refs,
          status: 'active',
          drawSnapshot: payload.drawSnapshot,
          syncedToFirestore: false,
        };

    setAcceptedMissions((prev) => {
      const idx = prev.findIndex((m) => m.id === savedMission.id);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = savedMission;
        return next;
      }
      return [savedMission, ...prev];
    });

    const pushToCloudWithUid = (uid: string) => {
      if (syncingMissionIdsRef.current.has(savedMission.id)) return;
      syncingMissionIdsRef.current.add(savedMission.id);
      void upsertMissionToFirestore(uid, savedMission)
        .then(() => {
          syncingMissionIdsRef.current.delete(savedMission.id);
          setCloudSyncError(null);
          setAcceptedMissions((prev) =>
            prev.map((m) => (m.id === savedMission.id ? { ...m, syncedToFirestore: true } : m))
          );
        })
        .catch((err) => {
          syncingMissionIdsRef.current.delete(savedMission.id);
          console.error('[Firestore] Save mission failed:', err);
          setCloudSyncError(
            'La fiche mission est enregistrée localement mais n’a pas encore pu être envoyée sur le cloud.'
          );
        });
    };

    if (firebaseUid) {
      pushToCloudWithUid(firebaseUid);
    } else {
      // Silently try bridging the active Google token to Firebase before falling back to local notice
      void trySilentFirebaseCloudBridge().then((bridgedUid) => {
        if (bridgedUid) {
          setFirebaseUid(bridgedUid);
          pushToCloudWithUid(bridgedUid);
        } else {
          setCloudSyncError(
            'Connecté en mode local uniquement : active la connexion Google pour synchroniser entre PC et téléphone.'
          );
        }
      });
    }

    if (payload.openBrief !== false) {
      setActiveBriefMissionId(savedMission.id);
    }

    playDrawSound(settings.soundEnabled);
    return savedMission;
  };

  const handleSyncPendingMissions = useCallback(async () => {
    setCloudSyncError(null);
    let uid = firebaseUid;
    if (!uid) {
      uid = await trySilentFirebaseCloudBridge();
      if (!uid) {
        const res = await ensureFirebaseCloudAuth(true);
        if (res.ok && auth.currentUser?.uid) {
          uid = auth.currentUser.uid;
        }
      }
      if (uid) setFirebaseUid(uid);
    }
    if (!uid) {
      setCloudSyncError(
        'Reconnecte ton compte Google pour envoyer les fiches en attente sur le cloud.'
      );
      return;
    }
    const pending = acceptedMissions.filter((m) => !m.syncedToFirestore);
    if (pending.length === 0) return;

    for (const mission of pending) {
      const safeId = sanitizeFirestoreId(mission.id, 'mission');
      try {
        await upsertMissionToFirestore(uid, { ...mission, id: safeId });
        setAcceptedMissions((prev) =>
          prev.map((m) =>
            m.id === mission.id || sanitizeFirestoreId(m.id, 'mission') === safeId
              ? { ...m, id: safeId, syncedToFirestore: true }
              : m
          )
        );
      } catch (err) {
        console.error('[Firestore] Manual sync pending mission failed:', err);
        setCloudSyncError(
          'Impossible d’envoyer une fiche sur le cloud. Reconnecte Google puis réessaie.'
        );
      }
    }
  }, [firebaseUid, acceptedMissions]);

  const handleReconnectCloud = useCallback(async () => {
    if (isReconnectingCloud) return;
    setIsReconnectingCloud(true);
    setCloudSyncError(null);
    setCatalogFeedback(null);
    try {
      const res = await ensureFirebaseCloudAuth();
      if (res.ok) {
        if (auth.currentUser?.uid) {
          setFirebaseUid(auth.currentUser.uid);
        }
        setCatalogFeedback({
          type: 'success',
          message: 'Synchro Firebase activée ! Tes fiches et ta base familiale sont reliées au cloud.',
        });
        return;
      }

      // If Firebase Auth popup failed for a domain/popup reason, surface the exact message clearly
      if (res.error && res.error.includes('non autorisé')) {
        setCloudSyncError(res.error);
        return;
      }

      await handleGoogleLogin();
      if (auth.currentUser?.uid && auth.currentUser.emailVerified) {
        setFirebaseUid(auth.currentUser.uid);
        setCatalogFeedback({
          type: 'success',
          message: 'Synchro Firebase activée ! Tes fiches sont maintenant partagées entre tes appareils.',
        });
      } else {
        setCloudSyncError(
          res.error ||
            'Connexion Google Drive réussie, mais Firebase Auth n’a pas pu s’activer sur cet appareil. Vérifie que les pop-ups sont autorisés.'
        );
      }
    } finally {
      setIsReconnectingCloud(false);
    }
  }, [handleGoogleLogin, isReconnectingCloud]);

  const handleUpdateMissionTips = (missionId: string, tips: MissionGeminiTips) => {
    const currentMission = acceptedMissions.find((m) => m.id === missionId);
    setAcceptedMissions((prev) =>
      prev.map((m) => (m.id === missionId ? { ...m, geminiTips: tips } : m))
    );
    if (firebaseUid) {
      void updateMissionTipsInFirestore(
        firebaseUid,
        missionId,
        tips,
        undefined,
        currentMission
      ).catch((err) => {
        console.error('[Firestore] Update tips failed:', err);
      });
    }
  };

  const handleUpdateMissionReferences = (
    missionId: string,
    referenceImages: ReferenceImageItem[]
  ) => {
    const currentMission = acceptedMissions.find((m) => m.id === missionId);
    setAcceptedMissions((prev) =>
      prev.map((m) => (m.id === missionId ? { ...m, referenceImages } : m))
    );
    setDraftReferenceImages(referenceImages);
    if (firebaseUid) {
      void updateMissionReferencesInFirestore(
        firebaseUid,
        missionId,
        referenceImages,
        currentMission
      ).catch((err) => {
        console.error('[Firestore] Update references failed:', err);
      });
    }
  };

  const handleResumeMission = (mission: AcceptedMission) => {
    const nextSettings: GeneratorSettings = {
      ...settings,
      gameType: mission.gameType,
      mode: mission.themeMode ?? settings.mode,
      defaultDurationMinutes: mission.durationMinutes ?? settings.defaultDurationMinutes,
      intensity: mission.intensity ?? settings.intensity,
    };
    setSettings(nextSettings);
    setDraftReferenceImages(mission.referenceImages ?? []);

    // Restore exact participating player(s) in order
    let restoredArtists = artists;
    const targetIds =
      mission.participantArtistIds && mission.participantArtistIds.length > 0
        ? mission.participantArtistIds
        : mission.artistId !== 'all'
          ? [mission.artistId]
          : [];

    if (targetIds.length > 0) {
      const byId = new Map(artists.map((a) => [a.id, a]));
      const orderedActive: Artist[] = [];
      const seen = new Set<string>();
      for (const id of targetIds) {
        const found = byId.get(id);
        if (found && !seen.has(id)) {
          seen.add(id);
          orderedActive.push({ ...found, active: true });
        }
      }
      if (orderedActive.length > 0) {
        const inactiveRest = artists
          .filter((a) => !seen.has(a.id))
          .map((a) => ({ ...a, active: false }));
        restoredArtists = [...orderedActive, ...inactiveRest];
        setArtists(restoredArtists);
      }
    }

    if (mission.drawSnapshot) {
      setDraw(mission.drawSnapshot);
    } else {
      const activeForDraw = restoredArtists.filter((a) => a.active);
      const effectiveList = activeForDraw.length > 0 ? activeForDraw : restoredArtists.slice(0, 1);
      setDraw((prev) => ({
        ...prev,
        id: `resumed-${mission.id}`,
        distributionMode: 'shared_identical',
        sharedPrompt: mission.prompt,
        sharedPromptChoices: [mission.prompt],
        lockedSharedPrompt: true,
        sharedChallenges: mission.challenges,
        lockedSharedChallengeIds: mission.challenges.map((c) => c.id),
        graphicStyle: mission.graphicStyle ?? null,
        assignments: effectiveList.map((artist) => ({
          artistId: artist.id,
          prompt: mission.prompt,
          challenges: mission.challenges,
          lockedPrompt: true,
          lockedChallengeIds: mission.challenges.map((c) => c.id),
        })),
        createdAt: Date.now(),
      }));
    }
    playRerollSound(settings.soundEnabled);
  };

  const handleUploadDrawingForMission = (mission: AcceptedMission) => {
    setActiveBriefMissionId(null);
    setMissionUploadPrefill({
      missionId: mission.id,
      artistId:
        mission.artistId !== 'all'
          ? mission.artistId
          : mission.participantArtistIds?.[0] || undefined,
      title: mission.prompt.title,
      gameType: mission.gameType,
      referenceImages: mission.referenceImages ?? [],
      expectedSummary: mission.expectedSummary,
    });
    setView('archives');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkMissionCompleted = (
    missionId: string,
    driveLinks?: { driveRefFolderUrl?: string; driveDrawingUrl?: string }
  ) => {
    const completedAtIso = new Date().toISOString();
    setAcceptedMissions((prev) =>
      prev.map((m) =>
        m.id === missionId
          ? {
              ...m,
              status: 'completed',
              completedAtIso,
              driveRefFolderUrl: driveLinks?.driveRefFolderUrl || m.driveRefFolderUrl,
              driveDrawingUrl: driveLinks?.driveDrawingUrl || m.driveDrawingUrl,
            }
          : m
      )
    );
    if (firebaseUid) {
      void updateMissionStatusInFirestore(
        firebaseUid,
        missionId,
        'completed',
        completedAtIso,
        driveLinks
      ).catch(() => {});
    }
  };

  const handleToggleMissionCompleted = (missionId: string) => {
    const target = acceptedMissions.find((m) => m.id === missionId);
    const nextStatus: 'active' | 'completed' =
      target?.status === 'completed' ? 'active' : 'completed';
    const completedAtIso = nextStatus === 'completed' ? new Date().toISOString() : undefined;
    setAcceptedMissions((prev) =>
      prev.map((m) =>
        m.id === missionId ? { ...m, status: nextStatus, completedAtIso } : m
      )
    );
    if (firebaseUid) {
      void updateMissionStatusInFirestore(firebaseUid, missionId, nextStatus, completedAtIso).catch(
        () => {}
      );
    }
    playRerollSound(settings.soundEnabled);
  };

  const handleDeleteMission = (missionId: string) => {
    setAcceptedMissions((prev) => prev.filter((m) => m.id !== missionId));
    if (activeBriefMissionId === missionId) {
      setActiveBriefMissionId(null);
    }
    if (firebaseUid) {
      void deleteMissionFromFirestore(firebaseUid, missionId).catch(() => {});
    }
  };

  const handleSeedFullCatalog = useCallback(async () => {
    if (catalogMigrating) return;
    setCatalogMigrating(true);
    setCatalogFeedback(null);
    try {
      const authRes = await ensureFirebaseCloudAuth(true);
      const targetUid =
        authRes.ok && auth.currentUser?.uid && auth.currentUser.emailVerified
          ? auth.currentUser.uid
          : null;
      if (!targetUid) {
        setCatalogFeedback({
          type: 'error',
          message:
            authRes.error ||
            'Connecte d’abord ton compte Google pour enregistrer le catalogue sur Firebase.',
        });
        return;
      }
      if (targetUid !== firebaseUid) {
        setFirebaseUid(targetUid);
      }

      const mergedWordsByCategory = {} as Record<WordBankCategory, string[]>;
      for (const cat of WORD_BANK_CATEGORY_KEYS) {
        mergedWordsByCategory[cat] = getMergedCategoryWords(cat, customWords);
      }

      const customChallengeIds = new Set(customChallenges.map((c) => c.id));
      const existingCloudChallenges = catalogSyncStatus.challenges ? getActiveBaseChallenges() : [];
      const seenChallengeTitles = new Set<string>();
      const mergedChallenges: ChallengeCard[] = [];
      for (const ch of [...customChallenges, ...existingCloudChallenges, ...CHALLENGE_CARDS]) {
        const key = normalizeWordKey(ch.title);
        if (!key || seenChallengeTitles.has(key)) continue;
        seenChallengeTitles.add(key);
        mergedChallenges.push(ch);
      }

      const customPromptIds = new Set(customPrompts.map((p) => p.id));
      const existingCloudPrompts = catalogSyncStatus.prompts ? getActiveBasePrompts() : [];
      const seenPromptTitles = new Set<string>();
      const mergedPrompts: DrawingPrompt[] = [];
      for (const p of [
        ...customPrompts.filter((cp) => !cp.comicPanels),
        ...existingCloudPrompts,
        ...DRAWING_PROMPTS,
      ]) {
        const key = normalizeWordKey(p.title);
        if (!key || seenPromptTitles.has(key)) continue;
        seenPromptTitles.add(key);
        mergedPrompts.push(p);
      }

      const counts = await seedFullCatalogToFirestore(targetUid, {
        mergedWordsByCategory,
        mergedChallenges,
        customChallengeIds,
        mergedPrompts,
        customPromptIds,
      });

      setFirestoreWordCatalogOverride(mergedWordsByCategory);
      setFirestoreChallengesOverride(mergedChallenges);
      setFirestorePromptsOverride(mergedPrompts);
      setCatalogSyncStatus({ words: true, challenges: true, prompts: true });
      setCatalogRevision((r) => r + 1);
      setCatalogFeedback({
        type: 'success',
        message: `Enregistré sur Firebase : ${counts.wordsCount.toLocaleString('fr-FR')} mots, ${counts.challengesCount} défis et ${counts.promptsCount} sujets synchronisés !`,
      });
      playDrawSound(settings.soundEnabled);
    } catch (err) {
      console.error('[Firestore] Full catalog migration failed:', err);
      const rawMsg = err instanceof Error ? err.message : '';
      let detailTag = '';
      try {
        const parsed = JSON.parse(rawMsg) as { path?: string };
        if (parsed?.path) {
          const shortPath = parsed.path.split('/').slice(-2).join('/');
          detailTag = ` (${shortPath})`;
        }
      } catch {
        // Non-JSON error message
      }
      let readable = `Impossible d’enregistrer le catalogue sur Firebase pour le moment${detailTag}.`;
      if (rawMsg.toLowerCase().includes('permission') || rawMsg.toLowerCase().includes('denied')) {
        readable = `Accès refusé par les règles Firestore${detailTag}. Reconnecte ton compte Google puis réessaie.`;
      } else if (rawMsg.toLowerCase().includes('network') || rawMsg.toLowerCase().includes('unavailable')) {
        readable = 'Réseau indisponible : impossible de joindre Firebase pour l’instant.';
      }
      setCatalogFeedback({ type: 'error', message: readable });
    } finally {
      setCatalogMigrating(false);
    }
  }, [
    firebaseUid,
    catalogMigrating,
    catalogSyncStatus.challenges,
    catalogSyncStatus.prompts,
    customWords,
    customChallenges,
    customPrompts,
    settings.soundEnabled,
  ]);

  const handleAddCustomWord = (category: WordBankCategory, rawWord: string) => {
    const clean = rawWord.trim();
    if (!clean) return;
    const key = normalizeWordKey(clean);
    setCustomWords((prev) => {
      const existing = prev[category] ?? [];
      if (existing.some((w) => normalizeWordKey(w) === key)) return prev;
      return {
        ...prev,
        [category]: [clean, ...existing],
      };
    });
    if (firebaseUid) {
      void upsertCustomWordToFirestore(firebaseUid, category, clean).catch(() => {});
      if (catalogSyncStatus.words) {
        const currentBank = getActiveWordBanksByCategory();
        const catList = currentBank[category] ?? [];
        if (!catList.some((w) => normalizeWordKey(w) === key)) {
          const nextBank: Record<WordBankCategory, string[]> = {
            ...currentBank,
            [category]: [clean, ...catList],
          };
          setFirestoreWordCatalogOverride(nextBank);
          setCatalogRevision((r) => r + 1);
          void saveWordsCatalogToFirestore(firebaseUid, nextBank).catch(() => {});
        }
      }
    }
    playRerollSound(settings.soundEnabled);
  };

  const handleAddMultipleCustomWords = (items: SuggestedWordItem[]) => {
    if (items.length === 0) return;
    const toSync: SuggestedWordItem[] = [];
    setCustomWords((prev) => {
      const next: CustomWordBank = { ...prev };
      let changed = false;
      for (const item of items) {
        const clean = item.word.trim();
        if (clean.length < 2) continue;
        const key = normalizeWordKey(clean);
        const existing = next[item.category] ?? [];
        if (!existing.some((w) => normalizeWordKey(w) === key)) {
          next[item.category] = [clean, ...existing];
          toSync.push({ category: item.category, word: clean });
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    if (firebaseUid) {
      toSync.forEach((item) => {
        void upsertCustomWordToFirestore(firebaseUid, item.category, item.word).catch(() => {});
      });
      if (catalogSyncStatus.words && toSync.length > 0) {
        const nextBank: Record<WordBankCategory, string[]> = { ...getActiveWordBanksByCategory() };
        let bankChanged = false;
        for (const item of toSync) {
          const key = normalizeWordKey(item.word);
          const list = nextBank[item.category] ?? [];
          if (!list.some((w) => normalizeWordKey(w) === key)) {
            nextBank[item.category] = [item.word, ...list];
            bankChanged = true;
          }
        }
        if (bankChanged) {
          setFirestoreWordCatalogOverride(nextBank);
          setCatalogRevision((r) => r + 1);
          void saveWordsCatalogToFirestore(firebaseUid, nextBank).catch(() => {});
        }
      }
    }
    playDrawSound(settings.soundEnabled);
  };

  const handleRemoveCustomWord = (category: WordBankCategory, wordToRemove: string) => {
    const key = normalizeWordKey(wordToRemove);
    setCustomWords((prev) => {
      const existing = prev[category] ?? [];
      const next = existing.filter((w) => normalizeWordKey(w) !== key);
      if (next.length === 0) {
        const copy = { ...prev };
        delete copy[category];
        return copy;
      }
      return {
        ...prev,
        [category]: next,
      };
    });
    if (firebaseUid) {
      void deleteCustomWordFromFirestore(firebaseUid, category, wordToRemove).catch(() => {});
      if (catalogSyncStatus.words) {
        const currentBank = getActiveWordBanksByCategory();
        const filtered = (currentBank[category] ?? []).filter((w) => normalizeWordKey(w) !== key);
        const nextBank: Record<WordBankCategory, string[]> = {
          ...currentBank,
          [category]: filtered,
        };
        setFirestoreWordCatalogOverride(nextBank);
        setCatalogRevision((r) => r + 1);
        void saveWordsCatalogToFirestore(firebaseUid, nextBank).catch(() => {});
      }
    }
  };

  const handleSaveCustomPrompt = (prompt: DrawingPrompt) => {
    const comicTitles = COMIC_3_PANEL_PROMPTS.map((p) => p.title);
    if (isPromptTitleInBase(prompt.title, customPrompts, comicTitles)) return;
    const savedCopy: DrawingPrompt = {
      ...prompt,
      id: prompt.id.startsWith('custom-')
        ? sanitizeFirestoreId(prompt.id, 'custom')
        : sanitizeFirestoreId(`custom_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`, 'custom'),
    };
    setCustomPrompts((prev) => [savedCopy, ...prev]);
    if (firebaseUid) {
      void upsertCustomPromptToFirestore(firebaseUid, savedCopy).catch(() => {});
      if (catalogSyncStatus.prompts && !savedCopy.comicPanels) {
        const nextPrompts = [savedCopy, ...getActiveBasePrompts()];
        setFirestorePromptsOverride(nextPrompts);
        setCatalogRevision((r) => r + 1);
        void savePromptsCatalogToFirestore(firebaseUid, nextPrompts).catch(() => {});
      }
    }
    playRerollSound(settings.soundEnabled);
  };

  const handleRemoveCustomPrompt = (promptId: string) => {
    setCustomPrompts((prev) => prev.filter((p) => p.id !== promptId));
    if (firebaseUid) {
      void deleteCustomPromptFromFirestore(firebaseUid, promptId).catch(() => {});
      if (catalogSyncStatus.prompts) {
        const nextPrompts = getActiveBasePrompts().filter((p) => p.id !== promptId);
        setFirestorePromptsOverride(nextPrompts);
        setCatalogRevision((r) => r + 1);
        void savePromptsCatalogToFirestore(firebaseUid, nextPrompts).catch(() => {});
      }
    }
  };

  const handleAddCustomChallenge = (challenge: ChallengeCard) => {
    if (isChallengeTitleInBase(challenge.title, customChallenges)) return;
    const savedCopy: ChallengeCard = {
      ...challenge,
      id: challenge.id.startsWith('custom-ch-')
        ? sanitizeFirestoreId(challenge.id, 'custom_ch')
        : sanitizeFirestoreId(`custom_ch_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`, 'custom_ch'),
    };
    setCustomChallenges((prev) => [savedCopy, ...prev]);
    if (firebaseUid) {
      void upsertCustomChallengeToFirestore(firebaseUid, savedCopy).catch(() => {});
      if (catalogSyncStatus.challenges) {
        const nextChallenges = [savedCopy, ...getActiveBaseChallenges()];
        setFirestoreChallengesOverride(nextChallenges);
        setCatalogRevision((r) => r + 1);
        void saveChallengesCatalogToFirestore(firebaseUid, nextChallenges).catch(() => {});
      }
    }
    playRerollSound(settings.soundEnabled);
  };

  const handleAddMultipleCustomChallenges = (challenges: ChallengeCard[]) => {
    if (challenges.length === 0) return;
    const added: ChallengeCard[] = [];
    setCustomChallenges((prev) => {
      let next = [...prev];
      let changed = false;
      const stamp = Date.now().toString(36);
      challenges.forEach((ch, idx) => {
        if (!isChallengeTitleInBase(ch.title, next)) {
          const copy: ChallengeCard = {
            ...ch,
            id: sanitizeFirestoreId(
              ch.id.startsWith('custom-ch-') ? ch.id : `custom_ch_${stamp}_${idx}`,
              'custom_ch'
            ),
          };
          next = [copy, ...next];
          added.push(copy);
          changed = true;
        }
      });
      return changed ? next : prev;
    });
    if (firebaseUid) {
      added.forEach((ch) => {
        void upsertCustomChallengeToFirestore(firebaseUid, ch).catch(() => {});
      });
      if (catalogSyncStatus.challenges && added.length > 0) {
        const nextChallenges = [...added, ...getActiveBaseChallenges()];
        setFirestoreChallengesOverride(nextChallenges);
        setCatalogRevision((r) => r + 1);
        void saveChallengesCatalogToFirestore(firebaseUid, nextChallenges).catch(() => {});
      }
    }
    playDrawSound(settings.soundEnabled);
  };

  const handleRemoveCustomChallenge = (challengeId: string) => {
    setCustomChallenges((prev) => prev.filter((c) => c.id !== challengeId));
    if (firebaseUid) {
      void deleteCustomChallengeFromFirestore(firebaseUid, challengeId).catch(() => {});
      if (catalogSyncStatus.challenges) {
        const nextChallenges = getActiveBaseChallenges().filter((c) => c.id !== challengeId);
        setFirestoreChallengesOverride(nextChallenges);
        setCatalogRevision((r) => r + 1);
        void saveChallengesCatalogToFirestore(firebaseUid, nextChallenges).catch(() => {});
      }
    }
  };

  const triggerNewDraw = useCallback(
    (nextArtists = artists, nextSettings = settings, keepLocks = false) => {
      const activeList = nextArtists.filter((a) => a.active);
      const workingList = activeList.length > 0 ? activeList : nextArtists.slice(0, 1);
      const ages = workingList.map((a) => a.age);

      setDraw((prev) => {
        const baseDraw = createActiveDraw(nextArtists, nextSettings, keepLocks ? prev : null);
        const gameType = nextSettings.gameType ?? 'classic';

        if (gameType === 'comic_3_panels' && (!keepLocks || !prev.lockedSharedPrompt)) {
          const prevComicIds = prev.sharedPromptChoices.map((p) => p.id);
          const comicChoices = pickComicPromptsForAges(ages, 3, prevComicIds);
          if (comicChoices.length > 0) {
            const primary = comicChoices[0];
            return {
              ...baseDraw,
              distributionMode:
                baseDraw.distributionMode === 'custom_per_artist'
                  ? 'shared_adapted'
                  : baseDraw.distributionMode,
              sharedPrompt: primary,
              sharedPromptChoices: comicChoices,
              lockedSharedPrompt: false,
              graphicStyle: keepLocks ? prev.graphicStyle ?? null : null,
              assignments: baseDraw.assignments.map((a) => ({
                ...a,
                prompt: primary,
                lockedPrompt: false,
              })),
            };
          }
        }

        if (gameType === 'word_clash' && (!keepLocks || !prev.lockedSharedPrompt)) {
          const prevWords = prev.sharedPrompt?.twoWords ?? [];
          const picked1 = pickWordWithCategory('all', prevWords, customWords);
          const picked2 = pickWordWithCategory('all', [...prevWords, picked1.word], customWords);
          const words = [picked1.word, picked2.word];
          const entries = [
            {
              word: picked1.word,
              category: picked1.category,
              categoryLabel: picked1.category ? WORD_CATEGORY_LABELS[picked1.category] : undefined,
            },
            {
              word: picked2.word,
              category: picked2.category,
              categoryLabel: picked2.category ? WORD_CATEGORY_LABELS[picked2.category] : undefined,
            },
          ];
          const wordPrompt = createMultiWordPrompt(words, ages, entries);
          return {
            ...baseDraw,
            distributionMode:
              baseDraw.distributionMode === 'custom_per_artist'
                ? 'shared_adapted'
                : baseDraw.distributionMode,
            sharedPrompt: wordPrompt,
            sharedPromptChoices: [wordPrompt],
            lockedSharedPrompt: false,
            graphicStyle: keepLocks ? prev.graphicStyle ?? null : null,
            assignments: baseDraw.assignments.map((a) => ({
              ...a,
              prompt: wordPrompt,
              lockedPrompt: false,
            })),
          };
        }

        return {
          ...baseDraw,
          graphicStyle: keepLocks ? prev.graphicStyle ?? null : null,
        };
      });
      playDrawSound(nextSettings.soundEnabled);
    },
    [artists, settings, customWords]
  );

  const handleUpdateSettings = (patch: Partial<GeneratorSettings>) => {
    const updated = { ...settings, ...patch };
    setSettings(updated);

    const affectsDraw =
      patch.mode !== undefined ||
      patch.intensity !== undefined ||
      patch.challengeCount !== undefined ||
      patch.choiceCount !== undefined ||
      patch.distributionMode !== undefined;

    if (affectsDraw) {
      const keepLocks =
        patch.distributionMode === undefined &&
        patch.mode === undefined &&
        patch.choiceCount === undefined;
      setDraw((prev) => createActiveDraw(artists, updated, keepLocks ? prev : null));
      playRerollSound(updated.soundEnabled);
    }
  };

  const handleSelectSoloArtist = (artistId: string) => {
    if (!artists.some((a) => a.id === artistId)) return;
    const updated = artists.map((a) => ({ ...a, active: a.id === artistId }));
    const nextSettings =
      settings.gameType === 'rotating_sheet'
        ? { ...settings, gameType: 'classic' as GameModeType }
        : settings;
    if (nextSettings !== settings) {
      setSettings(nextSettings);
    }
    setArtists(updated);
    setDraw((prev) => createActiveDraw(updated, nextSettings, prev));
    if (firebaseUid) {
      void saveStudioArtistsToFirestore(firebaseUid, updated).catch(() => {});
    }
    playRerollSound(nextSettings.soundEnabled);
  };

  const handleSelectArtistsGroup = (orderedArtistIds: string[]) => {
    const byId = new Map(artists.map((a) => [a.id, a]));
    const selectedOrdered: Artist[] = [];
    const seen = new Set<string>();
    for (const id of orderedArtistIds) {
      const found = byId.get(id);
      if (found && !seen.has(id)) {
        seen.add(id);
        selectedOrdered.push({ ...found, active: true });
      }
    }
    if (selectedOrdered.length === 0) return;
    const inactiveRest = artists
      .filter((a) => !seen.has(a.id))
      .map((a) => ({ ...a, active: false }));
    const updated = [...selectedOrdered, ...inactiveRest];
    const nextSettings =
      selectedOrdered.length === 1 && settings.gameType === 'rotating_sheet'
        ? { ...settings, gameType: 'classic' as GameModeType }
        : settings;
    if (nextSettings !== settings) {
      setSettings(nextSettings);
    }
    setArtists(updated);
    setDraw((prev) => createActiveDraw(updated, nextSettings, prev));
    if (firebaseUid) {
      void saveStudioArtistsToFirestore(firebaseUid, updated).catch(() => {});
    }
    playRerollSound(nextSettings.soundEnabled);
  };

  const handleCreateArtistForSlot = (
    name: string,
    age: number,
    color: ArtistColorKey,
    slotIndex: number,
    currentSlotIds: (string | null)[]
  ): Artist => {
    const resolvedRole: 'child' | 'parent' = age >= 18 ? 'parent' : 'child';
    const newArtist: Artist = {
      id: `artist-${Date.now()}`,
      name,
      age,
      role: resolvedRole,
      color,
      active: true,
      totalPoints: 0,
      roundsPlayed: 0,
      trophies: { creativity: 0, laughter: 0, challenge: 0 },
    };

    const nextSlots = [...currentSlotIds];
    nextSlots[slotIndex] = newArtist.id;
    const allArtists = [...artists, newArtist];
    const byId = new Map(allArtists.map((a) => [a.id, a]));

    const selectedOrdered: Artist[] = [];
    const seen = new Set<string>();
    for (const id of nextSlots) {
      if (!id) continue;
      const found = byId.get(id);
      if (found && !seen.has(id)) {
        seen.add(id);
        selectedOrdered.push({ ...found, active: true });
      }
    }
    const inactiveRest = allArtists
      .filter((a) => !seen.has(a.id))
      .map((a) => ({ ...a, active: false }));

    const updated = [...selectedOrdered, ...inactiveRest];
    setArtists(updated);
    setDraw((prev) => createActiveDraw(updated, settings, prev));
    if (firebaseUid) {
      void saveStudioArtistsToFirestore(firebaseUid, updated).catch(() => {});
    }
    playDrawSound(settings.soundEnabled);
    return newArtist;
  };

  const handleToggleArtistActive = (artistId: string) => {
    const activeCount = artists.filter((a) => a.active).length;
    const target = artists.find((a) => a.id === artistId);
    if (!target) return;
    // Always keep at least one active artist
    if (target.active && activeCount <= 1) return;

    const updated = artists.map((a) => (a.id === artistId ? { ...a, active: !a.active } : a));
    setArtists(updated);
    setDraw((prev) => createActiveDraw(updated, settings, prev));
    if (firebaseUid) {
      void saveStudioArtistsToFirestore(firebaseUid, updated).catch(() => {});
    }
    playRerollSound(settings.soundEnabled);
  };

  const handleUpdateArtist = (id: string, patch: Partial<Artist>) => {
    const updated = artists.map((a) => (a.id === id ? { ...a, ...patch } : a));
    // Ensure at least one artist stays active
    if (!updated.some((a) => a.active) && updated.length > 0) {
      updated[0] = { ...updated[0], active: true };
    }
    setArtists(updated);
    if (firebaseUid) {
      void saveStudioArtistsToFirestore(firebaseUid, updated).catch(() => {});
    }
    if (patch.age !== undefined || patch.active !== undefined) {
      setDraw((prev) => createActiveDraw(updated, settings, prev));
    }
  };

  const handleAddArtist = (
    name: string,
    age: number,
    color: ArtistColorKey,
    access?: { pin?: string; password?: string },
    role?: 'child' | 'parent'
  ): Artist => {
    const resolvedRole: 'child' | 'parent' = role ?? (age >= 18 ? 'parent' : 'child');
    const newArtist: Artist = {
      id: `artist-${Date.now()}`,
      name,
      age,
      role: resolvedRole,
      color,
      active: resolvedRole === 'child',
      pin: access?.pin,
      password: access?.password,
      totalPoints: 0,
      roundsPlayed: 0,
      trophies: { creativity: 0, laughter: 0, challenge: 0 },
    };
    const updated = [...artists, newArtist];
    setArtists(updated);
    setDraw((prev) => createActiveDraw(updated, settings, prev));
    if (firebaseUid) {
      void saveStudioArtistsToFirestore(firebaseUid, updated).catch(() => {});
    }
    playDrawSound(settings.soundEnabled);
    return newArtist;
  };

  const handleRemoveArtist = (id: string) => {
    if (artists.length <= 1) return;
    let updated = artists.filter((a) => a.id !== id);
    if (!updated.some((a) => a.active)) {
      updated = updated.map((a, idx) => (idx === 0 ? { ...a, active: true } : a));
    }
    setArtists(updated);
    setDraw((prev) => createActiveDraw(updated, settings, prev));
    if (firebaseUid) {
      void saveStudioArtistsToFirestore(firebaseUid, updated).catch(() => {});
    }
  };

  const handleResetScores = () => {
    const updated = artists.map((a) => ({
      ...a,
      totalPoints: 0,
      roundsPlayed: 0,
      trophies: { creativity: 0, laughter: 0, challenge: 0 },
    }));
    setArtists(updated);
    if (firebaseUid) {
      void saveStudioArtistsToFirestore(firebaseUid, updated).catch(() => {});
    }
  };

  // Individual card lock / reroll handlers
  const handleToggleLockSharedPrompt = () => {
    setDraw((prev) => ({ ...prev, lockedSharedPrompt: !prev.lockedSharedPrompt }));
  };

  const handleSelectSharedPrompt = (prompt: DrawingPrompt) => {
    setDraw((prev) => ({
      ...prev,
      sharedPrompt: prompt,
      assignments: prev.assignments.map((a) => ({ ...a, prompt })),
    }));
    playRerollSound(settings.soundEnabled);
  };

  const handleApplyWordMashupChoices = (choices: DrawingPrompt[]) => {
    if (choices.length === 0) return;
    const primary = choices[0];

    // If user was in custom_per_artist mode, switch smoothly to shared_adapted so the shared word-mashup shines
    if (settings.distributionMode === 'custom_per_artist') {
      setSettings((prev) => ({ ...prev, distributionMode: 'shared_adapted' }));
    }

    setDraw((prev) => ({
      ...prev,
      distributionMode:
        prev.distributionMode === 'custom_per_artist' ? 'shared_adapted' : prev.distributionMode,
      sharedPrompt: primary,
      sharedPromptChoices: choices,
      lockedSharedPrompt: false,
      assignments: prev.assignments.map((a) => ({ ...a, prompt: primary })),
    }));
    playDrawSound(settings.soundEnabled);
  };

  const handleRerollSharedPrompt = () => {
    const activeList = artists.filter((a) => a.active);
    const workingList = activeList.length > 0 ? activeList : artists.slice(0, 1);
    const activeAges = workingList.map((a) => a.age);

    setDraw((prev) => {
      const excludeIds = [
        ...(prev.sharedPrompt ? [prev.sharedPrompt.id] : []),
        ...prev.sharedPromptChoices.map((p) => p.id),
      ];

      if (settings.gameType === 'comic_3_panels') {
        const comicChoices = pickComicPromptsForAges(activeAges, 3, excludeIds);
        if (comicChoices.length > 0) {
          const primary = comicChoices[0];
          return {
            ...prev,
            sharedPrompt: primary,
            sharedPromptChoices: comicChoices,
            lockedSharedPrompt: false,
            assignments: prev.assignments.map((a) => ({
              ...a,
              prompt: primary,
              lockedPrompt: false,
            })),
          };
        }
      }

      if (prev.distributionMode === 'custom_per_artist' && !prev.sharedPrompt) {
        const usedIds = prev.assignments.map((a) => a.prompt.id);
        return {
          ...prev,
          assignments: prev.assignments.map((a) => {
            const art = artists.find((x) => x.id === a.artistId);
            const nextPrompt = pickPromptForAges(
              [art?.age ?? 10],
              settings.mode,
              settings.allowMashups,
              usedIds
            );
            usedIds.push(nextPrompt.id);
            return { ...a, prompt: nextPrompt, lockedPrompt: false };
          }),
        };
      }

      const nextChoices = pickMultiplePromptsForAges(
        activeAges,
        settings.mode,
        settings.allowMashups,
        settings.choiceCount ?? 3,
        excludeIds
      );
      const nextPrompt =
        nextChoices[0] ??
        pickPromptForAges(activeAges, settings.mode, settings.allowMashups, excludeIds);

      return {
        ...prev,
        sharedPrompt: nextPrompt,
        sharedPromptChoices: nextChoices,
        lockedSharedPrompt: false,
        assignments: prev.assignments.map((a) => ({
          ...a,
          prompt: nextPrompt,
          lockedPrompt: false,
        })),
      };
    });
    playRerollSound(settings.soundEnabled);
  };

  const toggleSelectionIds = (
    pool: ChallengeCard[],
    currentIds: string[] | undefined,
    challengeId: string
  ): string[] => {
    const validCurrent = (currentIds ?? []).filter((id) => pool.some((c) => c.id === id));
    const base =
      validCurrent.length > 0
        ? validCurrent.slice(0, 2)
        : pool.slice(0, Math.min(2, pool.length)).map((c) => c.id);

    if (base.includes(challengeId)) {
      // Keep at least 1 challenge selected (user chooses 1 or 2)
      if (base.length <= 1) return base;
      return base.filter((id) => id !== challengeId);
    }
    if (base.length >= 2) {
      // Smooth swap: drop the oldest selected and add the newly clicked card
      return [base[1], challengeId];
    }
    return [...base, challengeId];
  };

  const handleToggleSelectSharedChallenge = (challengeId: string) => {
    setDraw((prev) => {
      const nextSelected = toggleSelectionIds(
        prev.sharedChallenges,
        prev.selectedSharedChallengeIds,
        challengeId
      );
      return {
        ...prev,
        selectedSharedChallengeIds: nextSelected,
        assignments: prev.assignments.map((a) => ({
          ...a,
          selectedChallengeIds: nextSelected,
        })),
      };
    });
  };

  const handleToggleSelectArtistChallenge = (artistId: string, challengeId: string) => {
    setDraw((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => {
        if (a.artistId !== artistId) return a;
        return {
          ...a,
          selectedChallengeIds: toggleSelectionIds(a.challenges, a.selectedChallengeIds, challengeId),
        };
      }),
    }));
  };

  const handleToggleLockSharedChallenge = (challengeId: string) => {
    setDraw((prev) => {
      const exists = prev.lockedSharedChallengeIds.includes(challengeId);
      const nextIds = exists
        ? prev.lockedSharedChallengeIds.filter((id) => id !== challengeId)
        : [...prev.lockedSharedChallengeIds, challengeId];
      return { ...prev, lockedSharedChallengeIds: nextIds };
    });
  };

  const handleRerollSharedChallenge = (challengeIndex: number) => {
    const activeAges = artists.filter((a) => a.active).map((a) => a.age);
    const youngest = activeAges.length > 0 ? Math.min(...activeAges) : 10;

    setDraw((prev) => {
      const current = prev.sharedChallenges[challengeIndex];
      const targetIntensity =
        current?.intensity ?? CHALLENGE_TRIO_TIERS[challengeIndex] ?? 'pimente';
      const excludeIds = prev.sharedChallenges.map((c) => c.id);
      const otherCats = prev.sharedChallenges
        .filter((_, idx) => idx !== challengeIndex)
        .map((c) => c.category);
      const replacement = pickChallengeForIntensity(
        youngest,
        targetIntensity,
        excludeIds,
        otherCats
      );
      if (!replacement) return prev;
      const nextShared = prev.sharedChallenges.map((c, idx) =>
        idx === challengeIndex ? replacement : c
      );
      const nextSelected = (prev.selectedSharedChallengeIds ?? []).map((id) =>
        id === current?.id ? replacement.id : id
      );
      return {
        ...prev,
        sharedChallenges: nextShared,
        selectedSharedChallengeIds:
          nextSelected.length > 0
            ? nextSelected
            : getDefaultSelectedChallengeIds(nextShared, settings.intensity),
        lockedSharedChallengeIds: prev.lockedSharedChallengeIds.filter(
          (id) => id !== current?.id
        ),
        assignments: prev.assignments.map((a) => ({
          ...a,
          challenges: nextShared,
          selectedChallengeIds:
            nextSelected.length > 0
              ? nextSelected
              : getDefaultSelectedChallengeIds(nextShared, settings.intensity),
        })),
      };
    });
    playRerollSound(settings.soundEnabled);
  };

  const handleToggleLockArtistPrompt = (artistId: string) => {
    setDraw((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.artistId === artistId ? { ...a, lockedPrompt: !a.lockedPrompt } : a
      ),
    }));
  };

  const handleRerollArtistPrompt = (artistId: string) => {
    const artist = artists.find((a) => a.id === artistId);
    if (!artist) return;

    setDraw((prev) => {
      const excludeIds = prev.assignments.map((a) => a.prompt.id);
      const nextPrompt = pickPromptForAges(
        [artist.age],
        settings.mode,
        settings.allowMashups,
        excludeIds
      );
      return {
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.artistId === artistId ? { ...a, prompt: nextPrompt, lockedPrompt: false } : a
        ),
      };
    });
    playRerollSound(settings.soundEnabled);
  };

  const handleToggleLockArtistChallenge = (artistId: string, challengeId: string) => {
    setDraw((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => {
        if (a.artistId !== artistId) return a;
        const exists = a.lockedChallengeIds.includes(challengeId);
        return {
          ...a,
          lockedChallengeIds: exists
            ? a.lockedChallengeIds.filter((id) => id !== challengeId)
            : [...a.lockedChallengeIds, challengeId],
        };
      }),
    }));
  };

  const handleRerollArtistChallenge = (artistId: string, challengeIndex: number) => {
    const artist = artists.find((a) => a.id === artistId);
    if (!artist) return;

    setDraw((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => {
        if (a.artistId !== artistId) return a;
        const current = a.challenges[challengeIndex];
        const targetIntensity =
          current?.intensity ?? CHALLENGE_TRIO_TIERS[challengeIndex] ?? 'pimente';
        const excludeIds = a.challenges.map((c) => c.id);
        const otherCats = a.challenges
          .filter((_, idx) => idx !== challengeIndex)
          .map((c) => c.category);
        const replacement = pickChallengeForIntensity(
          artist.age,
          targetIntensity,
          excludeIds,
          otherCats
        );
        if (!replacement) return a;
        const nextChallenges = a.challenges.map((c, idx) =>
          idx === challengeIndex ? replacement : c
        );
        const nextSelected = (a.selectedChallengeIds ?? []).map((id) =>
          id === current?.id ? replacement.id : id
        );
        return {
          ...a,
          challenges: nextChallenges,
          selectedChallengeIds:
            nextSelected.length > 0
              ? nextSelected
              : getDefaultSelectedChallengeIds(nextChallenges, settings.intensity),
          lockedChallengeIds: a.lockedChallengeIds.filter((id) => id !== current?.id),
        };
      }),
    }));
    playRerollSound(settings.soundEnabled);
  };

  const handleRerollAllChallenges = () => {
    const activeArtists = artists.filter((a) => a.active);
    const workingArtists = activeArtists.length > 0 ? activeArtists : artists.slice(0, 1);
    const youngest = Math.min(...workingArtists.map((a) => a.age));

    setDraw((prev) => {
      if (prev.distributionMode === 'shared_identical') {
        const rawKept = prev.sharedChallenges.filter((c) =>
          prev.lockedSharedChallengeIds.includes(c.id)
        );
        // If all 3 challenges were locked, unlock them so reroll visibly produces a fresh trio
        const keptLocked =
          rawKept.length >= prev.sharedChallenges.length && prev.sharedChallenges.length > 0
            ? []
            : rawKept;
        const nextShared = pickChallengeTrioForAge(
          youngest,
          prev.sharedChallenges.map((c) => c.id),
          keptLocked
        );
        const nextLockedIds = keptLocked
          .filter((c) => nextShared.some((s) => s.id === c.id))
          .map((c) => c.id);
        const preservedSelected = (prev.selectedSharedChallengeIds ?? []).filter((id) =>
          nextShared.some((c) => c.id === id)
        );
        const nextSelected =
          preservedSelected.length > 0
            ? preservedSelected.slice(0, 2)
            : getDefaultSelectedChallengeIds(nextShared, settings.intensity);
        return {
          ...prev,
          sharedChallenges: nextShared,
          selectedSharedChallengeIds: nextSelected,
          lockedSharedChallengeIds: nextLockedIds,
          assignments: prev.assignments.map((a) => ({
            ...a,
            challenges: nextShared,
            selectedChallengeIds: nextSelected,
            lockedChallengeIds: nextLockedIds,
          })),
        };
      }

      return {
        ...prev,
        assignments: prev.assignments.map((assignment) => {
          const artist = artists.find((a) => a.id === assignment.artistId);
          const age = artist?.age ?? 10;
          const rawKept = assignment.challenges.filter((c) =>
            assignment.lockedChallengeIds.includes(c.id)
          );
          const keptLocked =
            rawKept.length >= assignment.challenges.length && assignment.challenges.length > 0
              ? []
              : rawKept;
          const nextChallenges = pickChallengeTrioForAge(
            age,
            assignment.challenges.map((c) => c.id),
            keptLocked
          );
          const nextLockedIds = keptLocked
            .filter((c) => nextChallenges.some((s) => s.id === c.id))
            .map((c) => c.id);
          const preservedSelected = (assignment.selectedChallengeIds ?? []).filter((id) =>
            nextChallenges.some((c) => c.id === id)
          );
          const nextSelected =
            preservedSelected.length > 0
              ? preservedSelected.slice(0, 2)
              : getDefaultSelectedChallengeIds(nextChallenges, settings.intensity);
          return {
            ...assignment,
            challenges: nextChallenges,
            selectedChallengeIds: nextSelected,
            lockedChallengeIds: nextLockedIds,
          };
        }),
      };
    });
    playDrawSound(settings.soundEnabled);
  };

  const handleRegenerateSquiggle = () => {
    setDraw((prev) => ({ ...prev, squiggleSeed: Math.floor(Math.random() * 1000000) }));
    playRerollSound(settings.soundEnabled);
  };

  const handleSelectModeAndDraw = (mode: CarnageMode) => {
    const updated = { ...settings, mode };
    setSettings(updated);
    setDraw(createActiveDraw(artists, updated, null));
    playDrawSound(updated.soundEnabled);
  };

  const handleRollGraphicStyle = () => {
    setDraw((prev) => ({
      ...prev,
      graphicStyle: pickGraphicStyle(prev.graphicStyle?.id),
    }));
    playRerollSound(settings.soundEnabled);
  };

  const handleClearGraphicStyle = () => {
    setDraw((prev) => ({
      ...prev,
      graphicStyle: null,
    }));
  };

  const handleQuickExpressPlay = () => {
    const expressSettings: GeneratorSettings = {
      ...settings,
      gameType: 'classic',
      challengeCount: settings.challengeCount === 0 ? 1 : settings.challengeCount,
      distributionMode:
        settings.distributionMode === 'custom_per_artist'
          ? 'shared_adapted'
          : settings.distributionMode,
    };
    setSettings(expressSettings);
    const freshDraw = createActiveDraw(artists, expressSettings, null);
    setDraw(freshDraw);
    setExpressAutoStartNonce((n) => n + 1);
    setView('contest');
    playDrawSound(expressSettings.soundEnabled);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateRoundAiAwards = (roundId: string, aiPhotoAwards: AiPhotoAward[]) => {
    setArchives((prev) =>
      prev.map((round) =>
        round.id === roundId ? { ...round, aiPhotoAwards } : round
      )
    );
  };

  const handleSaveRound = (round: ContestRound) => {
    setArchives((prev) => [round, ...prev]);

    // Update participant rounds & trophy scores
    setArtists((prev) =>
      prev.map((artist) => {
        const participated = round.participantSummaries.some((p) => p.artistId === artist.id);
        if (!participated) return artist;

        const artistAwards = round.awards.filter((a) => a.artistId === artist.id);
        const addCreativity = artistAwards.filter((a) => a.type === 'creativity').length;
        const addLaughter = artistAwards.filter((a) => a.type === 'laughter').length;
        const addChallenge = artistAwards.filter((a) => a.type === 'challenge').length;
        const addedPoints = artistAwards.length * 2;

        return {
          ...artist,
          roundsPlayed: artist.roundsPlayed + 1,
          totalPoints: artist.totalPoints + addedPoints,
          trophies: {
            creativity: artist.trophies.creativity + addCreativity,
            laughter: artist.trophies.laughter + addLaughter,
            challenge: artist.trophies.challenge + addChallenge,
          },
        };
      })
    );
  };

  const handleSaveFreeDrawing = (round: ContestRound) => {
    setArchives((prev) => [round, ...prev]);
    playDrawSound(settings.soundEnabled);
  };

  const handleDeleteRound = (roundId: string) => {
    setArchives((prev) => prev.filter((r) => r.id !== roundId));
  };

  const handleMarkPhotoUploadedToDrive = (
    roundId: string,
    photoId: string,
    driveFileId: string,
    driveFileName?: string,
    driveFolderName?: string
  ) => {
    setArchives((prev) =>
      prev.map((round) =>
        round.id === roundId
          ? {
              ...round,
              photos: round.photos.map((photo) =>
                photo.id === photoId
                  ? { ...photo, driveFileId, driveFileName, driveFolderName }
                  : photo
              ),
            }
          : round
      )
    );
  };

  // Step 1 (Primary Google login) -> Step 2 (Player picker: Owen, Léonie, Papa, Maman...)
  const needsGooglePrimaryGate = !driveToken && !offlineMode;
  if (needsGooglePrimaryGate || !activeSession || showProfileSwitcher) {
    return (
      <FamilyLoginScreen
        artists={artists}
        security={security}
        canCancel={Boolean(activeSession) && !needsGooglePrimaryGate}
        onCancel={() => setShowProfileSwitcher(false)}
        onSelectSession={handleSelectSession}
        onAddPlayer={(name, age, color, role) =>
          handleAddArtist(name, age, color, undefined, role)
        }
        driveConnected={Boolean(driveToken)}
        driveUserEmail={driveUser?.email ?? null}
        isCheckingAuth={isCheckingAuth}
        isLoggingInGoogle={isLoggingIn}
        offlineMode={offlineMode}
        onContinueOffline={() => setOfflineMode(true)}
        authNotice={authNotice}
        onGoogleLogin={handleGoogleLogin}
        onGoogleLogout={handleGoogleLogout}
      />
    );
  }

  const isParent = activeSession.role === 'parent';
  const activePlayerArtist =
    activeSession.role === 'child'
      ? artists.find((a) => a.id === activeSession.artistId) ?? null
      : activeSession.artistId
        ? artists.find((a) => a.id === activeSession.artistId) ?? null
        : null;
  const activeChild = activeSession.role === 'child' ? activePlayerArtist : null;
  const activePlayerLabel = isParent
    ? activePlayerArtist?.name || activeSession.displayName || 'Parent'
    : activeChild?.name || 'Joueur';
  const activePlayerStyle = activePlayerArtist
    ? ARTIST_COLOR_STYLES[activePlayerArtist.color]
    : null;
  const activeArtistsList = artists.filter((a) => a.active);
  // 1 player -> save refs in that player's /réf; multiple players -> save in the user who opened the session at start
  const refOwnerArtistName =
    activeArtistsList.length === 1
      ? activeArtistsList[0].name
      : activePlayerArtist?.name ||
        (activeSession.role === 'parent' ? activeSession.displayName : undefined) ||
        activeArtistsList[0]?.name ||
        'Famille';

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white/95 backdrop-blur-xs border-b border-zinc-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('generator')}
            className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-zinc-950 whitespace-nowrap shrink-0 min-h-[44px] flex items-center cursor-pointer"
          >
            Atelier Carnage
          </button>

          {/* Zone 2: Clean Single-Line Nav Links (Tablet & Desktop) */}
          <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-5 lg:gap-7">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              const activeMissionsCount =
                item.id === 'missions'
                  ? acceptedMissions.filter((m) => m.status === 'active').length
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? 'text-zinc-950 border-blue-700'
                      : 'text-zinc-600 border-transparent hover:text-zinc-950 hover:border-zinc-300'
                  }`}
                >
                  <span>{item.label}</span>
                  {activeMissionsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-mono font-bold leading-none tabular-nums">
                      {activeMissionsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Active Player Switcher (with Drive status dot) + Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowProfileSwitcher(true)}
              title={
                driveToken
                  ? `${activePlayerLabel} · Google Drive actif — cliquer pour changer de joueur`
                  : `${activePlayerLabel} · Mode local — cliquer pour changer de joueur ou connecter Drive`
              }
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] md:min-h-[38px] text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activePlayerStyle ? (
                <span
                  className={`w-5 h-5 rounded-md ${activePlayerStyle.swatch} text-white text-[11px] font-bold flex items-center justify-center shrink-0`}
                >
                  {activePlayerLabel.slice(0, 1).toUpperCase()}
                </span>
              ) : (
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
              )}
              <span className="hidden sm:inline max-w-[96px] truncate">{activePlayerLabel}</span>
              {driveToken && (
                <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-label="Google Drive connecté" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {view === 'generator' && (
          <GeneratorView
            artists={artists}
            settings={settings}
            draw={draw}
            customWords={customWords}
            customPrompts={customPrompts}
            customChallenges={customChallenges}
            acceptedMissions={acceptedMissions}
            activeChildId={activeChild?.id ?? null}
            activeChildName={activeChild?.name ?? null}
            firestoreConnected={Boolean(firebaseUid)}
            catalogRevision={catalogRevision}
            fullCatalogSynced={fullCatalogSynced}
            pendingNewChallengesCount={pendingNewChallengesCount}
            catalogMigrating={catalogMigrating}
            catalogFeedback={catalogFeedback}
            onDismissCatalogFeedback={() => setCatalogFeedback(null)}
            isReconnectingCloud={isReconnectingCloud}
            cloudSyncError={cloudSyncError}
            onReconnectCloud={() => {
              void handleReconnectCloud();
            }}
            onSeedFullCatalog={() => {
              void handleSeedFullCatalog();
            }}
            draftReferenceImages={draftReferenceImages}
            onChangeDraftReferenceImages={setDraftReferenceImages}
            driveToken={driveToken}
            refOwnerArtistName={refOwnerArtistName}
            onAcceptMission={handleAcceptMission}
            onOpenMissionBrief={(mission) => setActiveBriefMissionId(mission.id)}
            onResumeMission={handleResumeMission}
            onUploadDrawingForMission={handleUploadDrawingForMission}
            onToggleMissionCompleted={handleToggleMissionCompleted}
            onDeleteMission={handleDeleteMission}
            onAddCustomWord={handleAddCustomWord}
            onAddMultipleCustomWords={handleAddMultipleCustomWords}
            onRemoveCustomWord={handleRemoveCustomWord}
            onSaveCustomPrompt={handleSaveCustomPrompt}
            onRemoveCustomPrompt={handleRemoveCustomPrompt}
            onAddCustomChallenge={handleAddCustomChallenge}
            onAddMultipleCustomChallenges={handleAddMultipleCustomChallenges}
            onRemoveCustomChallenge={handleRemoveCustomChallenge}
            onUpdateSettings={handleUpdateSettings}
            onToggleArtistActive={handleToggleArtistActive}
            onSelectSoloArtist={handleSelectSoloArtist}
            onSelectArtistsGroup={handleSelectArtistsGroup}
            onCreateArtistForSlot={handleCreateArtistForSlot}
            onUpdateArtist={handleUpdateArtist}
            onNewDraw={() => triggerNewDraw(artists, settings, false)}
            onSelectSharedPrompt={handleSelectSharedPrompt}
            onApplyWordMashupChoices={handleApplyWordMashupChoices}
            onToggleLockSharedPrompt={handleToggleLockSharedPrompt}
            onRerollSharedPrompt={handleRerollSharedPrompt}
            onToggleSelectSharedChallenge={handleToggleSelectSharedChallenge}
            onToggleLockSharedChallenge={handleToggleLockSharedChallenge}
            onRerollSharedChallenge={handleRerollSharedChallenge}
            onToggleLockArtistPrompt={handleToggleLockArtistPrompt}
            onRerollArtistPrompt={handleRerollArtistPrompt}
            onToggleSelectArtistChallenge={handleToggleSelectArtistChallenge}
            onToggleLockArtistChallenge={handleToggleLockArtistChallenge}
            onRerollArtistChallenge={handleRerollArtistChallenge}
            onRerollAllChallenges={handleRerollAllChallenges}
            onRegenerateSquiggle={handleRegenerateSquiggle}
            onRollGraphicStyle={handleRollGraphicStyle}
            onClearGraphicStyle={handleClearGraphicStyle}
            onQuickExpressPlay={handleQuickExpressPlay}
            onStartContest={() => setView('contest')}
            onGoToArtists={() => setView('artists')}
            onSelectModeAndDraw={handleSelectModeAndDraw}
            onQuickSaveDrawing={() => {
              setAutoOpenUploader(true);
              setView('archives');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenFamilyGames={() => {
              setView('family_games');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenMissionsView={() => {
              setView('missions');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSketchbook={() => {
              setView('book');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            totalDrawingsCount={archives.reduce((acc, r) => acc + r.photos.length, 0)}
          />
        )}

        {view === 'book' && (
          <SketchbookView
            archives={archives}
            acceptedMissions={acceptedMissions}
            artists={artists}
            activeSession={activeSession}
            driveToken={driveToken}
            firestoreConnected={Boolean(firebaseUid)}
            bookLinks={bookLinks}
            bookLayout={bookLayout}
            bookSaveStatus={bookSaveStatus}
            bookSaveError={bookSaveError}
            onForceSaveBook={handleForceSaveBook}
            onReconnectCloud={() => {
              void handleReconnectCloud();
            }}
            onUpdateBookLink={handleUpdateBookLink}
            onBatchUpdateBookLinks={handleBatchUpdateBookLinks}
            onUpdateBookLayout={handleUpdateBookLayout}
            isLoggingIn={isLoggingIn}
            onGoogleLogin={handleGoogleLogin}
            onDriveAuthExpired={handleDriveAuthExpired}
            onQuickSaveDrawing={() => {
              setAutoOpenUploader(true);
              setView('archives');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenArchives={() => {
              setView('archives');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoToGenerator={() => {
              setView('generator');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'missions' && (
          <MissionsResumeView
            missions={acceptedMissions}
            artists={artists}
            activeChildId={activeChild?.id ?? null}
            firestoreConnected={Boolean(firebaseUid)}
            isReconnectingCloud={isReconnectingCloud}
            cloudSyncError={cloudSyncError}
            onReconnectCloud={() => {
              void handleReconnectCloud();
            }}
            onSyncPendingMissions={() => {
              void handleSyncPendingMissions();
            }}
            onOpenMissionBrief={(mission) => setActiveBriefMissionId(mission.id)}
            onResumeToContest={(mission) => {
              handleResumeMission(mission);
              setView('contest');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onResumeToWorkshop={(mission) => {
              handleResumeMission(mission);
              setActiveBriefMissionId(mission.id);
              setView('generator');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onUploadDrawingForMission={handleUploadDrawingForMission}
            onToggleMissionCompleted={handleToggleMissionCompleted}
            onDeleteMission={handleDeleteMission}
            onCreateNewMission={() => {
              setView('generator');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'family_games' && (
          <FamilyGamesView
            defaultPlayerName={activePlayerLabel}
            familyArtists={artists}
            soundEnabled={settings.soundEnabled}
            isLoggingIn={isLoggingIn}
            onGoogleLogin={handleGoogleLogin}
            onToggleSound={() =>
              handleUpdateSettings({ soundEnabled: !settings.soundEnabled })
            }
            onBackHome={() => {
              setView('generator');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onQuickSaveDrawing={() => {
              setAutoOpenUploader(true);
              setView('archives');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'contest' && (
          <ContestView
            artists={artists}
            draw={draw}
            settings={settings}
            referenceImages={draftReferenceImages}
            onChangeReferenceImages={setDraftReferenceImages}
            autoStartNonce={expressAutoStartNonce}
            onConsumeAutoStart={() => setExpressAutoStartNonce(0)}
            driveToken={driveToken}
            driveUserEmail={driveUser?.email ?? null}
            refOwnerArtistName={refOwnerArtistName}
            isLoggingIn={isLoggingIn}
            onGoogleLogin={handleGoogleLogin}
            onDriveAuthExpired={handleDriveAuthExpired}
            onUpdateSettings={handleUpdateSettings}
            onRegenerateSquiggle={handleRegenerateSquiggle}
            onRollGraphicStyle={handleRollGraphicStyle}
            onClearGraphicStyle={handleClearGraphicStyle}
            onSaveRound={handleSaveRound}
            onGoToGenerator={() => setView('generator')}
            onNewDrawAndStay={() => triggerNewDraw(artists, settings, false)}
          />
        )}

        {view === 'artists' && (
          <ArtistsView
            artists={artists}
            isParent={isParent}
            security={security}
            onUpdateSecurity={handleUpdateSecurity}
            onOpenProfileSwitcher={() => setShowProfileSwitcher(true)}
            onUpdateArtist={handleUpdateArtist}
            onAddArtist={handleAddArtist}
            onRemoveArtist={handleRemoveArtist}
            onResetScores={handleResetScores}
            onGoToGenerator={() => setView('generator')}
          />
        )}

        {view === 'archives' && (
          <ArchivesView
            archives={archives}
            artists={artists}
            activeSession={activeSession}
            driveToken={driveToken}
            driveUserEmail={driveUser?.email ?? null}
            isCheckingAuth={isCheckingAuth}
            isLoggingIn={isLoggingIn}
            authNotice={authNotice}
            autoOpenUploader={autoOpenUploader}
            onAutoOpenUploaderConsumed={() => setAutoOpenUploader(false)}
            acceptedMissions={acceptedMissions}
            missionPrefill={missionUploadPrefill}
            onMissionPrefillConsumed={() => setMissionUploadPrefill(null)}
            onMissionDrawingUploaded={handleMarkMissionCompleted}
            onOpenProfileSwitcher={() => setShowProfileSwitcher(true)}
            onGoogleLogin={handleGoogleLogin}
            onGoogleLogout={handleGoogleLogout}
            onDriveAuthExpired={handleDriveAuthExpired}
            onSaveFreeDrawing={handleSaveFreeDrawing}
            onDeleteRound={handleDeleteRound}
            onMarkPhotoUploadedToDrive={handleMarkPhotoUploadedToDrive}
            onUpdateRoundAiAwards={handleUpdateRoundAiAwards}
            onOpenSketchbook={() => {
              setView('book');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoToGenerator={() => setView('generator')}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-zinc-200/80 bg-white/60 mt-10 pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
          <p>Atelier Carnage · Concours de dessin en famille, zéro gomme et 100 % lâcher-prise.</p>
          <p>Archives enregistrées localement et synchronisables dans Google Drive (« dessins »).</p>
        </div>
      </footer>

      {/* Mobile Thumb-Zone Bottom Tab Bar (< md, strictly under 15% viewport height) */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200 pb-safe"
      >
        <div className="grid grid-cols-6 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            const activeMissionsCount =
              item.id === 'missions'
                ? acceptedMissions.filter((m) => m.status === 'active').length
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setView(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-blue-700' : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                  {activeMissionsCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[16px] h-4 rounded-full bg-emerald-600 text-white text-[9px] font-mono font-bold flex items-center justify-center">
                      {activeMissionsCount}
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      {/* Mission Brief Modal (Expected Summary + Gemini Advice + Reference Images) */}
      {(() => {
        const activeBriefMission = activeBriefMissionId
          ? acceptedMissions.find((m) => m.id === activeBriefMissionId) ?? null
          : null;
        if (!activeBriefMission) return null;
        return (
          <MissionBriefPanel
            mission={activeBriefMission}
            artists={artists}
            firestoreConnected={Boolean(firebaseUid)}
            driveToken={driveToken}
            refOwnerArtistName={refOwnerArtistName}
            onClose={() => setActiveBriefMissionId(null)}
            onLaunchContest={(mission) => {
              handleResumeMission(mission);
              setActiveBriefMissionId(null);
              setView('contest');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onUploadDrawing={handleUploadDrawingForMission}
            onSaveMissionTips={handleUpdateMissionTips}
            onSaveMissionReferences={handleUpdateMissionReferences}
          />
        );
      })()}

      {/* Discreet Offline PWA Banner */}
      <OfflineIndicator />
    </div>
  );
}
