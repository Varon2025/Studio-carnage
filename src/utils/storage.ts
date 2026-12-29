import {
  AcceptedMission,
  ActiveDraw,
  Artist,
  BookLayoutConfig,
  BookLinksMap,
  ChallengeCard,
  ContestRound,
  CustomWordBank,
  DrawingPrompt,
  FamilyProfileSession,
  FamilySecurityConfig,
  GeneratorSettings,
} from '../types';

const KEYS = {
  artists: 'atelier_carnage_artists_v1',
  archives: 'atelier_carnage_archives_v1',
  settings: 'atelier_carnage_settings_v1',
  security: 'atelier_carnage_security_v1',
  activeProfile: 'atelier_carnage_active_profile_v1',
  customWords: 'atelier_carnage_custom_words_v1',
  customPrompts: 'atelier_carnage_custom_prompts_v1',
  customChallenges: 'atelier_carnage_custom_challenges_v1',
  acceptedMissions: 'atelier_carnage_accepted_missions_v1',
  activeDraw: 'atelier_carnage_active_draw_v1',
  bookLinks: 'atelier_carnage_book_links_v1',
  bookLayout: 'atelier_carnage_book_layout_v1',
  bookPendingSync: 'atelier_carnage_book_pending_sync_v1',
  parentsMigrated: 'atelier_carnage_parents_migrated_v1',
};

export const DEFAULT_BOOK_LAYOUT: BookLayoutConfig = {
  sortMode: 'newest',
  bookStyle: 'collage',
  customOrder: [],
  pageBreakBeforeKeys: [],
};

export const DEFAULT_SECURITY: FamilySecurityConfig = {
  parentPin: '0000',
  parentPinCustomized: false,
  requireLoginOnStart: true,
};

export const DEFAULT_ARTISTS: Artist[] = [
  {
    id: 'artist-10',
    name: 'Owen',
    age: 10,
    role: 'child',
    color: 'cobalt',
    active: true,
    totalPoints: 0,
    roundsPlayed: 0,
    trophies: { creativity: 0, laughter: 0, challenge: 0 },
  },
  {
    id: 'artist-13',
    name: 'Léonie',
    age: 13,
    role: 'child',
    color: 'crimson',
    active: true,
    totalPoints: 0,
    roundsPlayed: 0,
    trophies: { creativity: 0, laughter: 0, challenge: 0 },
  },
  {
    id: 'artist-papa',
    name: 'Papa',
    age: 40,
    role: 'parent',
    color: 'emerald',
    active: false,
    totalPoints: 0,
    roundsPlayed: 0,
    trophies: { creativity: 0, laughter: 0, challenge: 0 },
  },
  {
    id: 'artist-maman',
    name: 'Maman',
    age: 38,
    role: 'parent',
    color: 'violet',
    active: false,
    totalPoints: 0,
    roundsPlayed: 0,
    trophies: { creativity: 0, laughter: 0, challenge: 0 },
  },
];

export const DEFAULT_SETTINGS: GeneratorSettings = {
  mode: 'all',
  intensity: 'pimente',
  challengeCount: 2,
  choiceCount: 3,
  distributionMode: 'shared_adapted',
  allowMashups: true,
  soundEnabled: true,
  midRoundAlertsEnabled: true,
  defaultDurationMinutes: 3,
  defaultDurationSeconds: 180,
};

export function loadArtists(): Artist[] {
  try {
    const raw = localStorage.getItem(KEYS.artists);
    if (!raw) {
      localStorage.setItem(KEYS.parentsMigrated, '1');
      return DEFAULT_ARTISTS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ARTISTS;

    // Migrate untouched starter placeholders to Owen & Léonie
    let list: Artist[] = parsed.map((artist: Artist) => {
      let next = artist;
      if (next.id === 'artist-10' && next.name === 'Artiste 1') {
        next = { ...next, name: 'Owen' };
      }
      if (next.id === 'artist-13' && next.name === 'Artiste 2') {
        next = { ...next, name: 'Léonie' };
      }
      if (!next.role) {
        const lower = next.name.trim().toLowerCase();
        next = {
          ...next,
          role: lower === 'papa' || lower === 'maman' || next.age >= 18 ? 'parent' : 'child',
        };
      }
      return next;
    });

    // One-time migration: add Papa & Maman if not yet present
    if (!localStorage.getItem(KEYS.parentsMigrated)) {
      const names = new Set(list.map((a) => a.name.trim().toLowerCase()));
      const additions: Artist[] = [];
      if (!names.has('papa')) {
        additions.push(DEFAULT_ARTISTS[2]);
      }
      if (!names.has('maman')) {
        additions.push(DEFAULT_ARTISTS[3]);
      }
      if (additions.length > 0) {
        list = [...list, ...additions];
      }
      localStorage.setItem(KEYS.parentsMigrated, '1');
    }

    return list;
  } catch {
    return DEFAULT_ARTISTS;
  }
}

export function saveArtists(artists: Artist[]): void {
  try {
    localStorage.setItem(KEYS.artists, JSON.stringify(artists));
  } catch {
    // Ignore storage quota issues silently
  }
}

export function loadArchives(): ContestRound[] {
  try {
    const raw = localStorage.getItem(KEYS.archives);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveArchives(archives: ContestRound[]): void {
  try {
    localStorage.setItem(KEYS.archives, JSON.stringify(archives));
  } catch {
    // If quota exceeded due to photos, trim oldest photos and retry
    try {
      const trimmed = archives.map((item, idx) => (idx > 6 ? { ...item, photos: [] } : item));
      localStorage.setItem(KEYS.archives, JSON.stringify(trimmed));
    } catch {
      // Ignore
    }
  }
}

export function loadSettings(): GeneratorSettings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GeneratorSettings): void {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadSecurityConfig(): FamilySecurityConfig {
  try {
    const raw = localStorage.getItem(KEYS.security);
    if (!raw) return DEFAULT_SECURITY;
    const parsed = JSON.parse(raw);
    return {
      parentPin:
        typeof parsed.parentPin === 'string' && /^\d{4}$/.test(parsed.parentPin)
          ? parsed.parentPin
          : DEFAULT_SECURITY.parentPin,
      parentPinCustomized: Boolean(parsed.parentPinCustomized),
      requireLoginOnStart:
        parsed.requireLoginOnStart !== undefined
          ? Boolean(parsed.requireLoginOnStart)
          : DEFAULT_SECURITY.requireLoginOnStart,
    };
  } catch {
    return DEFAULT_SECURITY;
  }
}

export function saveSecurityConfig(config: FamilySecurityConfig): void {
  try {
    localStorage.setItem(KEYS.security, JSON.stringify(config));
  } catch {
    // Ignore
  }
}

export function loadActiveProfileSession(): FamilyProfileSession | null {
  try {
    const raw = sessionStorage.getItem(KEYS.activeProfile);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.role === 'parent') {
      return {
        role: 'parent',
        artistId: typeof parsed.artistId === 'string' ? parsed.artistId : undefined,
        displayName: typeof parsed.displayName === 'string' ? parsed.displayName : undefined,
      };
    }
    if (parsed?.role === 'child' && typeof parsed.artistId === 'string') {
      return { role: 'child', artistId: parsed.artistId };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveActiveProfileSession(session: FamilyProfileSession | null): void {
  try {
    if (!session) {
      sessionStorage.removeItem(KEYS.activeProfile);
    } else {
      sessionStorage.setItem(KEYS.activeProfile, JSON.stringify(session));
    }
  } catch {
    // Ignore
  }
}

export function loadCustomWords(): CustomWordBank {
  try {
    const raw = localStorage.getItem(KEYS.customWords);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const cleaned: CustomWordBank = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(val)) {
        const list = val
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim());
        if (list.length > 0) {
          cleaned[key as keyof CustomWordBank] = list;
        }
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

export function saveCustomWords(customWords: CustomWordBank): void {
  try {
    localStorage.setItem(KEYS.customWords, JSON.stringify(customWords));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadCustomPrompts(): DrawingPrompt[] {
  try {
    const raw = localStorage.getItem(KEYS.customPrompts);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DrawingPrompt =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as DrawingPrompt).id === 'string' &&
        typeof (item as DrawingPrompt).title === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomPrompts(prompts: DrawingPrompt[]): void {
  try {
    localStorage.setItem(KEYS.customPrompts, JSON.stringify(prompts));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadCustomChallenges(): ChallengeCard[] {
  try {
    const raw = localStorage.getItem(KEYS.customChallenges);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ChallengeCard =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ChallengeCard).id === 'string' &&
        typeof (item as ChallengeCard).title === 'string' &&
        typeof (item as ChallengeCard).detail === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomChallenges(challenges: ChallengeCard[]): void {
  try {
    localStorage.setItem(KEYS.customChallenges, JSON.stringify(challenges));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadAcceptedMissions(): AcceptedMission[] {
  try {
    const raw = localStorage.getItem(KEYS.acceptedMissions);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AcceptedMission =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as AcceptedMission).id === 'string' &&
        typeof (item as AcceptedMission).acceptedAtIso === 'string' &&
        Boolean((item as AcceptedMission).prompt?.title)
    );
  } catch {
    return [];
  }
}

export function saveAcceptedMissions(missions: AcceptedMission[]): void {
  try {
    localStorage.setItem(KEYS.acceptedMissions, JSON.stringify(missions));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadSavedActiveDraw(): ActiveDraw | null {
  try {
    const raw = localStorage.getItem(KEYS.activeDraw);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveDraw;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.assignments)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveDraw(draw: ActiveDraw): void {
  try {
    localStorage.setItem(KEYS.activeDraw, JSON.stringify(draw));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadBookLinks(): BookLinksMap {
  try {
    const raw = localStorage.getItem(KEYS.bookLinks);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as BookLinksMap;
  } catch {
    return {};
  }
}

export function saveBookLinks(links: BookLinksMap): void {
  try {
    localStorage.setItem(KEYS.bookLinks, JSON.stringify(links));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadBookLayout(): BookLayoutConfig {
  try {
    const raw = localStorage.getItem(KEYS.bookLayout);
    if (!raw) return DEFAULT_BOOK_LAYOUT;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return DEFAULT_BOOK_LAYOUT;
    }
    const spreadStyles =
      parsed.spreadStyles &&
      typeof parsed.spreadStyles === 'object' &&
      !Array.isArray(parsed.spreadStyles)
        ? parsed.spreadStyles
        : {};
    return {
      sortMode:
        parsed.sortMode === 'oldest' || parsed.sortMode === 'custom' ? parsed.sortMode : 'newest',
      bookStyle: parsed.bookStyle === 'classic' ? 'classic' : 'collage',
      customOrder: Array.isArray(parsed.customOrder)
        ? parsed.customOrder.filter((k: unknown): k is string => typeof k === 'string')
        : [],
      pageBreakBeforeKeys: Array.isArray(parsed.pageBreakBeforeKeys)
        ? parsed.pageBreakBeforeKeys.filter((k: unknown): k is string => typeof k === 'string')
        : [],
      spreadStyles,
    };
  } catch {
    return DEFAULT_BOOK_LAYOUT;
  }
}

export function saveBookLayout(layout: BookLayoutConfig): void {
  try {
    localStorage.setItem(KEYS.bookLayout, JSON.stringify(layout));
  } catch {
    // Ignore storage quota issues
  }
}

export interface BookPendingSyncFlags {
  links: boolean;
  layout: boolean;
}

export function loadBookPendingSync(): BookPendingSyncFlags {
  try {
    const raw = localStorage.getItem(KEYS.bookPendingSync);
    if (!raw) return { links: false, layout: false };
    const parsed = JSON.parse(raw);
    return {
      links: Boolean(parsed?.links),
      layout: Boolean(parsed?.layout),
    };
  } catch {
    return { links: false, layout: false };
  }
}

export function saveBookPendingSync(flags: BookPendingSyncFlags): void {
  try {
    if (!flags.links && !flags.layout) {
      localStorage.removeItem(KEYS.bookPendingSync);
    } else {
      localStorage.setItem(KEYS.bookPendingSync, JSON.stringify(flags));
    }
  } catch {
    // Ignore storage quota issues
  }
}

export async function compressImageFile(file: File, maxDim = 540): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format image non reconnu.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponible.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
