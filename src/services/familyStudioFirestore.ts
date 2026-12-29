import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  AcceptedMission,
  AgeTier,
  Artist,
  BookAspectRatio,
  BookDrawingLink,
  BookFontStyle,
  BookFrameStyle,
  BookFreeFrame,
  BookImageFilter,
  BookInkColor,
  BookLayoutConfig,
  BookLinksMap,
  BookPageSticker,
  BookPageTextNote,
  BookPaperTheme,
  BookPresentationStyle,
  BookSortMode,
  BookSpreadCustomization,
  BookSpreadEffect,
  BookSpreadLayout,
  BookStickerId,
  BookTapeStyle,
  BookTextBoxStyle,
  CarnageMode,
  ChallengeCard,
  ChallengeCategory,
  CustomWordBank,
  DrawingPrompt,
  GameModeType,
  IntensityLevel,
  MissionGeminiTips,
  ReferenceImageItem,
  WordBankCategory,
} from '../types';
import { MODE_LABELS } from '../data/carnageData';
import { db, handleFirestoreError, OperationType } from './firebaseClient';

const VALID_WORD_CATEGORIES = new Set<WordBankCategory>([
  'animal',
  'adjectif',
  'objet',
  'personnage',
  'celebrites',
  'tendances',
  'manga',
  'bd',
  'jeux_video',
  'cinema_series',
  'mythologie',
  'sport',
  'musique',
  'espace_scifi',
  'magie_fantasy',
  'maison_ecole',
  'emotions_expressions',
  'action',
  'nourriture',
  'lieu',
  'vehicule',
  'costume',
  'nature',
  'style',
]);

const VALID_CHALLENGE_CATEGORIES = new Set<ChallengeCategory>([
  'geste',
  'matiere',
  'secret',
  'style',
]);

const VALID_INTENSITIES = new Set<IntensityLevel>(['cool', 'pimente', 'carnage']);

const VALID_PROMPT_MODES = new Set<Exclude<CarnageMode, 'all'>>([
  'delire',
  'gribouillis',
  'detournement',
  'bd',
]);

const VALID_THEME_MODES = new Set<CarnageMode>([
  'all',
  'delire',
  'gribouillis',
  'detournement',
  'bd',
]);

const VALID_GAME_TYPES = new Set<GameModeType>([
  'classic',
  'rotating_sheet',
  'word_clash',
  'comic_3_panels',
]);

function computeTiers(minAge: number, maxAge: number): AgeTier[] {
  const tiers: AgeTier[] = [];
  if (minAge <= 9) tiers.push('6-9');
  if (minAge <= 12 && maxAge >= 10) tiers.push('10-12');
  if (minAge <= 15 && maxAge >= 13) tiers.push('13-15');
  if (maxAge >= 16) tiers.push('16+');
  return tiers.length > 0 ? tiers : ['10-12', '13-15'];
}

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  if (cleaned.length >= 1) return cleaned;
  return `${fallbackPrefix}_${Date.now().toString(36)}`;
}

function stableShortHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function makeCustomWordDocId(category: WordBankCategory, word: string): string {
  const normalized = word.trim().toLowerCase();
  const slug = sanitizeFirestoreId(normalized, 'w').slice(0, 26);
  const hash = stableShortHash(`${category}:${normalized}`);
  return `w_${category}_${slug}_${hash}`.slice(0, 64);
}

function clampInt(val: number, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function buildMissionExpectedSummary(params: {
  artistName: string;
  isSolo: boolean;
  promptTitle: string;
  themeMode?: CarnageMode;
  graphicStyleTitle?: string;
  challenges: { title: string }[];
  words?: string[];
}): string {
  const parts: string[] = [];
  parts.push(
    params.isSolo
      ? `Dessin solo pour ${params.artistName} : « ${params.promptTitle} »`
      : `Session ${params.artistName} : « ${params.promptTitle} »`
  );
  if (params.words && params.words.length > 0) {
    parts.push(`Mots à intégrer : ${params.words.join(' + ')}`);
  }
  if (params.themeMode && params.themeMode !== 'all') {
    parts.push(`Thème : ${MODE_LABELS[params.themeMode].label}`);
  }
  if (params.graphicStyleTitle) {
    parts.push(`Style : ${params.graphicStyleTitle}`);
  }
  if (params.challenges.length > 0) {
    parts.push(`Défi(s) : ${params.challenges.map((c) => c.title).join(', ')}`);
  } else {
    parts.push('Dessin libre sans contrainte');
  }
  return parts.join(' • ').slice(0, 590);
}

function sanitizeArtistForFirestore(artist: Artist) {
  const base: {
    id: string;
    name: string;
    age: number;
    role?: 'child' | 'parent';
    color: Artist['color'];
    active: boolean;
    totalPoints: number;
    roundsPlayed: number;
    trophies: { creativity: number; laughter: number; challenge: number };
  } = {
    id: sanitizeFirestoreId(artist.id, 'artist'),
    name: (artist.name || 'Artiste').trim().slice(0, 30) || 'Artiste',
    age: clampInt(artist.age, 3, 110, 10),
    color: artist.color || 'cobalt',
    active: Boolean(artist.active),
    totalPoints: clampInt(artist.totalPoints, 0, 100000, 0),
    roundsPlayed: clampInt(artist.roundsPlayed, 0, 10000, 0),
    trophies: {
      creativity: clampInt(artist.trophies?.creativity ?? 0, 0, 10000, 0),
      laughter: clampInt(artist.trophies?.laughter ?? 0, 0, 10000, 0),
      challenge: clampInt(artist.trophies?.challenge ?? 0, 0, 10000, 0),
    },
  };
  if (artist.role === 'child' || artist.role === 'parent') {
    base.role = artist.role;
  }
  return base;
}

function sanitizeTipsForFirestore(tips: MissionGeminiTips | null | undefined): MissionGeminiTips | null {
  if (!tips) return null;
  const steps: [string, string, string] = [
    String(tips.steps?.[0] ?? '').trim().slice(0, 290),
    String(tips.steps?.[1] ?? '').trim().slice(0, 290),
    String(tips.steps?.[2] ?? '').trim().slice(0, 290),
  ];
  const funnyDetails = Array.isArray(tips.funnyDetails)
    ? tips.funnyDetails
        .map((d) => String(d ?? '').trim().slice(0, 210))
        .filter(Boolean)
        .slice(0, 5)
    : [];
  return {
    sceneIdea: String(tips.sceneIdea ?? '').trim().slice(0, 490),
    steps,
    funnyDetails,
    carnageBoost: String(tips.carnageBoost ?? '').trim().slice(0, 290),
  };
}

function sanitizeReferencesForFirestore(
  refs: ReferenceImageItem[] | undefined
): ReferenceImageItem[] {
  if (!Array.isArray(refs)) return [];
  return refs.slice(0, 10).map((item, idx) => {
    const kind: ReferenceImageItem['kind'] =
      item.kind === 'image' || item.kind === 'pinterest' ? item.kind : 'url';
    const rawDataUrl = String(item.dataUrl || '').trim();
    // Never slice a base64 dataUrl in half (that corrupts the image). Keep intact if within limit.
    const safeDataUrl = rawDataUrl.length <= 136000 ? rawDataUrl : '';
    return {
      id: sanitizeFirestoreId(item.id || `ref_${idx}`, 'ref'),
      label: String(item.label || `Référence ${idx + 1}`).trim().slice(0, 78),
      kind,
      url: String(item.url || '').trim().slice(0, 990),
      dataUrl: safeDataUrl,
    };
  });
}

function sanitizeChallengesForMission(challenges: ChallengeCard[]) {
  return (Array.isArray(challenges) ? challenges : []).slice(0, 6).map((c, idx) => ({
    id: sanitizeFirestoreId(c.id || `ch_${idx}`, 'ch'),
    title: String(c.title || 'Défi').trim().slice(0, 98) || 'Défi',
    detail: String(c.detail || '').trim().slice(0, 295),
    category: VALID_CHALLENGE_CATEGORIES.has(c.category) ? c.category : 'secret',
    intensity: VALID_INTENSITIES.has(c.intensity) ? c.intensity : 'pimente',
  }));
}

export async function saveStudioArtistsToFirestore(
  uid: string,
  artists: Artist[]
): Promise<void> {
  if (!uid || artists.length === 0) return;
  const path = `users/${uid}/studio/profile`;
  const ref = doc(db, 'users', uid, 'studio', 'profile');
  const cleanArtists = artists.slice(0, 10).map(sanitizeArtistForFirestore);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        artists: cleanArtists,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerUid: uid,
        artists: cleanArtists,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

const VALID_TAPE_STYLES = new Set<BookTapeStyle>([
  'none',
  'top',
  'corners',
  'cross',
  'washi_kraft',
  'washi_blue',
  'washi_rose',
  'washi_sage',
  'washi_mustard',
  'washi_check',
  'pushpin_red',
  'pushpin_gold',
  'paperclip',
]);

const VALID_FRAME_STYLES = new Set<BookFrameStyle>([
  'photo_corners',
  'polaroid',
  'torn_paper',
  'minimal',
  'vintage_stamp',
  'kraft_mat',
  'comic_ink',
  'sketch_double',
  'manga_action',
  'comic_halftone',
]);

const VALID_ASPECT_RATIOS = new Set<BookAspectRatio>(['free', 'a4', '4/3', '1/1', '3/4', '16/9']);
const VALID_IMAGE_FILTERS = new Set<BookImageFilter>([
  'none',
  'crisp_ink',
  'warm_paper',
  'vintage',
  'bw_ink',
  'manga_ink',
  'manga_screentone',
  'comic_pop',
]);
const VALID_FONT_STYLES = new Set<BookFontStyle>([
  'display',
  'handwritten',
  'comic',
  'marker',
  'serif',
  'mono',
]);
const VALID_PAPER_THEMES = new Set<BookPaperTheme>([
  'cream',
  'dot_grid',
  'graph',
  'kraft',
  'charcoal',
  'manga_sheet',
  'comic_grid',
]);
const VALID_SPREAD_LAYOUTS = new Set<BookSpreadLayout>([
  'auto',
  'free_collage',
  'scrapbook',
  'hero_left',
  'magazine',
  'grid',
]);
const VALID_SPREAD_EFFECTS = new Set<BookSpreadEffect>([
  'none',
  'manga_speedlines',
  'manga_focus_burst',
  'comic_halftone',
  'manga_diagonal_slash',
  'sparkle_shoujo',
]);
const VALID_TEXT_BOX_STYLES = new Set<BookTextBoxStyle>([
  'plain',
  'ribbon',
  'postit',
  'speech_bubble',
  'thought_bubble',
  'shout_bubble',
  'narration_box',
  'comic_burst',
  'sfx_manga',
]);
const VALID_INK_COLORS = new Set<BookInkColor>([
  'ink',
  'cobalt',
  'crimson',
  'emerald',
  'amber',
  'violet',
  'white',
]);
const VALID_STICKER_IDS = new Set<BookStickerId>([
  'star_burst',
  'crown',
  'heart_doodle',
  'lightning',
  'pow_burst',
  'boom_burst',
  'top_badge',
  'woah_bubble',
  'pencil_tip',
  'paintbrush',
  'trophy',
  'flame',
  'paw_print',
  'stamp_carnage',
  'stamp_no_eraser',
  'sparkle_trio',
  'manga_sweat',
  'manga_anger',
  'manga_spark',
  'manga_shock',
  'sfx_bam',
  'sfx_whoosh',
  'sfx_zap',
  'sfx_crack',
  'speech_exclamation',
  'ribbon_banner',
  'tape_corner_deco',
  'star_manga',
]);

const VALID_BOOK_SORT_MODES = new Set<BookSortMode>(['newest', 'oldest', 'custom']);
const VALID_BOOK_STYLES = new Set<BookPresentationStyle>(['classic', 'collage']);

function clampFloat(val: unknown, min: number, max: number, decimals = 2): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  const clamped = Math.max(min, Math.min(max, val));
  const factor = Math.pow(10, decimals);
  return Math.round(clamped * factor) / factor;
}

function sanitizeBookLinksMap(links: BookLinksMap): BookLinksMap {
  const clean: BookLinksMap = {};
  const entries = Object.entries(links || {}).slice(0, 250);
  for (const [rawKey, rawVal] of entries) {
    const key = String(rawKey || '').trim().slice(0, 120);
    if (!key || !rawVal || typeof rawVal !== 'object') continue;
    const entry: BookDrawingLink = {};
    if (typeof rawVal.artistName === 'string' && rawVal.artistName.trim()) {
      entry.artistName = rawVal.artistName.trim().slice(0, 40);
    }
    if (typeof rawVal.missionId === 'string' && rawVal.missionId.trim()) {
      entry.missionId = sanitizeFirestoreId(rawVal.missionId.trim(), 'mission');
    }
    if (rawVal.refsManualOverride === true) {
      entry.refsManualOverride = true;
    }
    if (Array.isArray(rawVal.refDriveFileIds)) {
      const ids = Array.from(
        new Set(
          rawVal.refDriveFileIds
            .map((id) => String(id || '').trim().slice(0, 120))
            .filter(Boolean)
        )
      ).slice(0, 12);
      if (ids.length > 0 || entry.refsManualOverride) {
        entry.refDriveFileIds = ids;
      }
    }
    if (Array.isArray(rawVal.hiddenRefIds)) {
      const hidden = Array.from(
        new Set(
          rawVal.hiddenRefIds
            .map((id) => String(id || '').trim().slice(0, 120))
            .filter(Boolean)
        )
      ).slice(0, 24);
      if (hidden.length > 0) {
        entry.hiddenRefIds = hidden;
      }
    }
    if (typeof rawVal.tiltDeg === 'number' && Number.isFinite(rawVal.tiltDeg)) {
      entry.tiltDeg = Math.max(-35, Math.min(35, Math.round(rawVal.tiltDeg)));
    }
    if (typeof rawVal.tapeStyle === 'string' && VALID_TAPE_STYLES.has(rawVal.tapeStyle as BookTapeStyle)) {
      entry.tapeStyle = rawVal.tapeStyle as BookTapeStyle;
    }
    if (typeof rawVal.frameStyle === 'string' && VALID_FRAME_STYLES.has(rawVal.frameStyle as BookFrameStyle)) {
      entry.frameStyle = rawVal.frameStyle as BookFrameStyle;
    }
    if (rawVal.collageScale === 'md' || rawVal.collageScale === 'lg') {
      entry.collageScale = rawVal.collageScale;
    }
    if (typeof rawVal.pinnedSticker === 'string' && rawVal.pinnedSticker.trim()) {
      entry.pinnedSticker = rawVal.pinnedSticker.trim().slice(0, 28);
    }
    if (typeof rawVal.stickerId === 'string' && VALID_STICKER_IDS.has(rawVal.stickerId as BookStickerId)) {
      entry.stickerId = rawVal.stickerId as BookStickerId;
    }
    if (typeof rawVal.forceOwnSpread === 'boolean' && rawVal.forceOwnSpread) {
      entry.forceOwnSpread = true;
    }
    if (rawVal.imageFit === 'contain' || rawVal.imageFit === 'cover') {
      entry.imageFit = rawVal.imageFit;
    }
    const zoom = clampFloat(rawVal.imageZoom, 1, 3, 2);
    if (zoom !== undefined) {
      entry.imageZoom = zoom;
    }
    const posX = clampFloat(rawVal.imagePosX, 0, 100, 1);
    if (posX !== undefined) {
      entry.imagePosX = posX;
    }
    const posY = clampFloat(rawVal.imagePosY, 0, 100, 1);
    if (posY !== undefined) {
      entry.imagePosY = posY;
    }
    let cropLeft = clampFloat(rawVal.cropLeft, 0, 85, 1);
    let cropRight = clampFloat(rawVal.cropRight, 0, 85, 1);
    if (cropLeft !== undefined || cropRight !== undefined) {
      const l = cropLeft ?? 0;
      const r = cropRight ?? 0;
      if (l + r > 90) {
        const scale = 90 / (l + r);
        cropLeft = Math.round(l * scale * 10) / 10;
        cropRight = Math.round(r * scale * 10) / 10;
      }
      if (cropLeft !== undefined && cropLeft > 0) entry.cropLeft = cropLeft;
      if (cropRight !== undefined && cropRight > 0) entry.cropRight = cropRight;
    }
    let cropTop = clampFloat(rawVal.cropTop, 0, 85, 1);
    let cropBottom = clampFloat(rawVal.cropBottom, 0, 85, 1);
    if (cropTop !== undefined || cropBottom !== undefined) {
      const t = cropTop ?? 0;
      const b = cropBottom ?? 0;
      if (t + b > 90) {
        const scale = 90 / (t + b);
        cropTop = Math.round(t * scale * 10) / 10;
        cropBottom = Math.round(b * scale * 10) / 10;
      }
      if (cropTop !== undefined && cropTop > 0) entry.cropTop = cropTop;
      if (cropBottom !== undefined && cropBottom > 0) entry.cropBottom = cropBottom;
    }
    if (
      rawVal.imageRotate === 0 ||
      rawVal.imageRotate === 90 ||
      rawVal.imageRotate === 180 ||
      rawVal.imageRotate === 270
    ) {
      if (rawVal.imageRotate !== 0) {
        entry.imageRotate = rawVal.imageRotate;
      }
    }
    if (typeof rawVal.aspectRatio === 'string' && VALID_ASPECT_RATIOS.has(rawVal.aspectRatio as BookAspectRatio)) {
      entry.aspectRatio = rawVal.aspectRatio as BookAspectRatio;
    }
    if (typeof rawVal.imageFilter === 'string' && VALID_IMAGE_FILTERS.has(rawVal.imageFilter as BookImageFilter)) {
      entry.imageFilter = rawVal.imageFilter as BookImageFilter;
    }
    if (typeof rawVal.customTitle === 'string' && rawVal.customTitle.trim()) {
      entry.customTitle = rawVal.customTitle.trim().slice(0, 80);
    }
    if (typeof rawVal.characterName === 'string' && rawVal.characterName.trim()) {
      entry.characterName = rawVal.characterName.trim().slice(0, 48);
    }
    if (typeof rawVal.captionText === 'string' && rawVal.captionText.trim()) {
      entry.captionText = rawVal.captionText.trim().slice(0, 160);
    }
    if (typeof rawVal.titleFont === 'string' && VALID_FONT_STYLES.has(rawVal.titleFont as BookFontStyle)) {
      entry.titleFont = rawVal.titleFont as BookFontStyle;
    }
    if (typeof rawVal.updatedAtIso === 'string' && rawVal.updatedAtIso.trim()) {
      entry.updatedAtIso = rawVal.updatedAtIso.trim().slice(0, 40);
    }
    const hasMeaningfulField = Boolean(
      entry.artistName ||
        entry.missionId ||
        entry.refsManualOverride ||
        (entry.refDriveFileIds && entry.refDriveFileIds.length > 0) ||
        (entry.hiddenRefIds && entry.hiddenRefIds.length > 0) ||
        entry.tiltDeg !== undefined ||
        entry.tapeStyle !== undefined ||
        entry.frameStyle !== undefined ||
        entry.collageScale !== undefined ||
        entry.pinnedSticker ||
        entry.stickerId ||
        entry.forceOwnSpread ||
        entry.imageFit !== undefined ||
        entry.imageZoom !== undefined ||
        entry.imagePosX !== undefined ||
        entry.imagePosY !== undefined ||
        entry.cropLeft !== undefined ||
        entry.cropTop !== undefined ||
        entry.cropRight !== undefined ||
        entry.cropBottom !== undefined ||
        entry.imageRotate !== undefined ||
        entry.aspectRatio !== undefined ||
        entry.imageFilter !== undefined ||
        entry.customTitle ||
        entry.characterName ||
        entry.captionText ||
        entry.titleFont !== undefined
    );
    if (hasMeaningfulField) {
      clean[key] = entry;
    }
  }
  return clean;
}

function sanitizeSpreadStyles(
  raw: Record<string, BookSpreadCustomization> | null | undefined
): Record<string, BookSpreadCustomization> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, BookSpreadCustomization> = {};
  const entries = Object.entries(raw).slice(0, 80);
  for (const [rawKey, val] of entries) {
    const key = String(rawKey || '').trim().slice(0, 120);
    if (!key || !val || typeof val !== 'object') continue;
    const spread: BookSpreadCustomization = {};
    if (typeof val.paper === 'string' && VALID_PAPER_THEMES.has(val.paper as BookPaperTheme)) {
      spread.paper = val.paper as BookPaperTheme;
    }
    if (typeof val.layout === 'string' && VALID_SPREAD_LAYOUTS.has(val.layout as BookSpreadLayout)) {
      spread.layout = val.layout as BookSpreadLayout;
    }
    if (typeof val.fx === 'string' && VALID_SPREAD_EFFECTS.has(val.fx as BookSpreadEffect)) {
      spread.fx = val.fx as BookSpreadEffect;
    }
    if (typeof val.heading === 'string' && val.heading.trim()) {
      spread.heading = val.heading.trim().slice(0, 90);
    }
    if (typeof val.subtitle === 'string' && val.subtitle.trim()) {
      spread.subtitle = val.subtitle.trim().slice(0, 140);
    }
    if (typeof val.headingFont === 'string' && VALID_FONT_STYLES.has(val.headingFont as BookFontStyle)) {
      spread.headingFont = val.headingFont as BookFontStyle;
    }
    if (typeof val.headingColor === 'string' && VALID_INK_COLORS.has(val.headingColor as BookInkColor)) {
      spread.headingColor = val.headingColor as BookInkColor;
    }
    if (val.drawingFrames && typeof val.drawingFrames === 'object' && !Array.isArray(val.drawingFrames)) {
      const frames: Record<string, BookFreeFrame> = {};
      for (const [fKeyRaw, fVal] of Object.entries(val.drawingFrames).slice(0, 8)) {
        const fKey = String(fKeyRaw || '').trim().slice(0, 120);
        if (!fKey || !fVal || typeof fVal !== 'object') continue;
        const frame: BookFreeFrame = {
          x: clampFloat(fVal.x, 2, 98, 1) ?? 26,
          y: clampFloat(fVal.y, 4, 96, 1) ?? 52,
          w: clampFloat(fVal.w, 12, 94, 1) ?? 40,
          rotate: Math.max(-35, Math.min(35, Math.round(Number(fVal.rotate) || 0))),
          z: clampInt(Number(fVal.z) || 5, 1, 40, 5),
        };
        const h = clampFloat(fVal.h, 12, 94, 1);
        if (h !== undefined) {
          frame.h = h;
        }
        frames[fKey] = frame;
      }
      if (Object.keys(frames).length > 0) {
        spread.drawingFrames = frames;
      }
    }
    if (Array.isArray(val.notes) && val.notes.length > 0) {
      const notes: BookPageTextNote[] = [];
      for (const n of val.notes.slice(0, 16)) {
        if (!n || typeof n !== 'object') continue;
        const text = String(n.text || '').trim().slice(0, 140);
        if (!text) continue;
        const noteItem: BookPageTextNote = {
          id: sanitizeFirestoreId(String(n.id || `note_${notes.length}`), 'note'),
          text,
          font: VALID_FONT_STYLES.has(n.font as BookFontStyle) ? (n.font as BookFontStyle) : 'handwritten',
          color: VALID_INK_COLORS.has(n.color as BookInkColor) ? (n.color as BookInkColor) : 'ink',
          style: VALID_TEXT_BOX_STYLES.has(n.style as BookTextBoxStyle)
            ? (n.style as BookTextBoxStyle)
            : 'ribbon',
          size: n.size === 'sm' || n.size === 'lg' ? n.size : 'md',
          x: clampFloat(n.x, 3, 97, 1) ?? 50,
          y: clampFloat(n.y, 3, 97, 1) ?? 18,
          rotate: Math.max(-35, Math.min(35, Math.round(Number(n.rotate) || 0))),
        };
        if (typeof n.z === 'number' && Number.isFinite(n.z)) {
          noteItem.z = clampInt(n.z, 1, 50, 22);
        }
        notes.push(noteItem);
      }
      if (notes.length > 0) {
        spread.notes = notes;
      }
    }
    if (Array.isArray(val.stickers) && val.stickers.length > 0) {
      const stickers: BookPageSticker[] = [];
      for (const st of val.stickers.slice(0, 24)) {
        if (!st || typeof st !== 'object') continue;
        if (typeof st.stickerId !== 'string' || !VALID_STICKER_IDS.has(st.stickerId as BookStickerId)) {
          continue;
        }
        const stickerItem: BookPageSticker = {
          id: sanitizeFirestoreId(String(st.id || `st_${stickers.length}`), 'st'),
          stickerId: st.stickerId as BookStickerId,
          x: clampFloat(st.x, 3, 97, 1) ?? 80,
          y: clampFloat(st.y, 3, 97, 1) ?? 20,
          scale: clampFloat(st.scale, 0.5, 2.2, 2) ?? 1,
          rotate: Math.max(-35, Math.min(35, Math.round(Number(st.rotate) || 0))),
        };
        if (typeof st.z === 'number' && Number.isFinite(st.z)) {
          stickerItem.z = clampInt(st.z, 1, 50, 25);
        }
        stickers.push(stickerItem);
      }
      if (stickers.length > 0) {
        spread.stickers = stickers;
      }
    }
    const hasContent = Boolean(
      spread.paper ||
        spread.layout ||
        (spread.fx && spread.fx !== 'none') ||
        spread.heading ||
        spread.subtitle ||
        spread.headingFont ||
        spread.headingColor ||
        (spread.drawingFrames && Object.keys(spread.drawingFrames).length > 0) ||
        (spread.notes && spread.notes.length > 0) ||
        (spread.stickers && spread.stickers.length > 0)
    );
    if (hasContent) {
      result[key] = spread;
    }
  }
  return result;
}

export function sanitizeBookLayoutConfig(raw: Partial<BookLayoutConfig> | null | undefined): BookLayoutConfig {
  const sortMode: BookSortMode =
    raw?.sortMode && VALID_BOOK_SORT_MODES.has(raw.sortMode) ? raw.sortMode : 'newest';
  const bookStyle: BookPresentationStyle =
    raw?.bookStyle && VALID_BOOK_STYLES.has(raw.bookStyle) ? raw.bookStyle : 'collage';
  const customOrder = Array.isArray(raw?.customOrder)
    ? Array.from(
        new Set(
          raw.customOrder
            .map((k) => String(k || '').trim().slice(0, 120))
            .filter(Boolean)
        )
      ).slice(0, 250)
    : [];
  const pageBreakBeforeKeys = Array.isArray(raw?.pageBreakBeforeKeys)
    ? Array.from(
        new Set(
          raw.pageBreakBeforeKeys
            .map((k) => String(k || '').trim().slice(0, 120))
            .filter(Boolean)
        )
      ).slice(0, 120)
    : [];
  const spreadStyles = sanitizeSpreadStyles(raw?.spreadStyles);
  return {
    sortMode,
    bookStyle,
    customOrder,
    pageBreakBeforeKeys,
    spreadStyles,
  };
}

const knownStudioDocs = new Set<string>();

export async function saveBookLinksToFirestore(
  uid: string,
  links: BookLinksMap
): Promise<void> {
  if (!uid) return;
  const path = `users/${uid}/studio/bookLinks`;
  const ref = doc(db, 'users', uid, 'studio', 'bookLinks');
  const cleanLinks = sanitizeBookLinksMap(links);
  try {
    if (knownStudioDocs.has(path)) {
      try {
        await updateDoc(ref, {
          links: cleanLinks,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (updateErr) {
        const code = (updateErr as { code?: string })?.code;
        if (code !== 'not-found') throw updateErr;
        knownStudioDocs.delete(path);
      }
    }
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        links: cleanLinks,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerUid: uid,
        links: cleanLinks,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    knownStudioDocs.add(path);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveBookLayoutToFirestore(
  uid: string,
  layout: BookLayoutConfig
): Promise<void> {
  if (!uid) return;
  const path = `users/${uid}/studio/bookLayout`;
  const ref = doc(db, 'users', uid, 'studio', 'bookLayout');
  const clean = sanitizeBookLayoutConfig(layout);
  const updatePayload = {
    sortMode: clean.sortMode,
    bookStyle: clean.bookStyle,
    customOrder: clean.customOrder,
    pageBreakBeforeKeys: clean.pageBreakBeforeKeys,
    spreadStyles: clean.spreadStyles ?? {},
    updatedAt: serverTimestamp(),
  };
  try {
    if (knownStudioDocs.has(path)) {
      try {
        await updateDoc(ref, updatePayload);
        return;
      } catch (updateErr) {
        const code = (updateErr as { code?: string })?.code;
        if (code !== 'not-found') throw updateErr;
        knownStudioDocs.delete(path);
      }
    }
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, updatePayload);
    } else {
      await setDoc(ref, {
        ownerUid: uid,
        ...updatePayload,
        createdAt: serverTimestamp(),
      });
    }
    knownStudioDocs.add(path);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function upsertCustomWordToFirestore(
  uid: string,
  category: WordBankCategory,
  word: string
): Promise<void> {
  const cleanWord = word.trim().slice(0, 60);
  if (!uid || !cleanWord || !VALID_WORD_CATEGORIES.has(category)) return;
  const wordId = makeCustomWordDocId(category, cleanWord);
  const path = `users/${uid}/customWords/${wordId}`;
  const ref = doc(db, 'users', uid, 'customWords', wordId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        word: cleanWord,
        category,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: wordId,
        ownerUid: uid,
        word: cleanWord,
        category,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCustomWordFromFirestore(
  uid: string,
  category: WordBankCategory,
  word: string
): Promise<void> {
  const cleanWord = word.trim().slice(0, 60);
  if (!uid || !cleanWord) return;
  const wordId = makeCustomWordDocId(category, cleanWord);
  const path = `users/${uid}/customWords/${wordId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customWords', wordId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertCustomChallengeToFirestore(
  uid: string,
  challenge: ChallengeCard
): Promise<void> {
  if (!uid || !challenge.title.trim()) return;
  const challengeId = sanitizeFirestoreId(challenge.id, 'challenge');
  const path = `users/${uid}/customChallenges/${challengeId}`;
  const ref = doc(db, 'users', uid, 'customChallenges', challengeId);
  const payload = {
    title: challenge.title.trim().slice(0, 100),
    detail: (challenge.detail || challenge.title).trim().slice(0, 300),
    category: VALID_CHALLENGE_CATEGORIES.has(challenge.category)
      ? challenge.category
      : 'secret',
    intensity: VALID_INTENSITIES.has(challenge.intensity) ? challenge.intensity : 'pimente',
    minAge: clampInt(challenge.minAge, 4, 99, 6),
    maxAge: clampInt(challenge.maxAge, 4, 120, 99),
  };
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: challengeId,
        ownerUid: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCustomChallengeFromFirestore(
  uid: string,
  challengeIdRaw: string
): Promise<void> {
  if (!uid || !challengeIdRaw) return;
  const challengeId = sanitizeFirestoreId(challengeIdRaw, 'challenge');
  const path = `users/${uid}/customChallenges/${challengeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customChallenges', challengeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertCustomPromptToFirestore(
  uid: string,
  prompt: DrawingPrompt
): Promise<void> {
  if (!uid || !prompt.title.trim()) return;
  const promptId = sanitizeFirestoreId(prompt.id, 'prompt');
  const path = `users/${uid}/customPrompts/${promptId}`;
  const ref = doc(db, 'users', uid, 'customPrompts', promptId);
  const mode: Exclude<CarnageMode, 'all'> = VALID_PROMPT_MODES.has(prompt.mode)
    ? prompt.mode
    : 'delire';
  const payload = {
    title: prompt.title.trim().slice(0, 180),
    spark: (prompt.spark || '').trim().slice(0, 450),
    carnageTip: (prompt.carnageTip || '').trim().slice(0, 320),
    mode,
    minAge: clampInt(prompt.minAge, 4, 99, 6),
    maxAge: clampInt(prompt.maxAge, 4, 120, 99),
  };
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: promptId,
        ownerUid: uid,
        ...payload,
        isMashup: Boolean(prompt.isMashup),
        isAiGenerated: Boolean(prompt.isAiGenerated),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCustomPromptFromFirestore(
  uid: string,
  promptIdRaw: string
): Promise<void> {
  if (!uid || !promptIdRaw) return;
  const promptId = sanitizeFirestoreId(promptIdRaw, 'prompt');
  const path = `users/${uid}/customPrompts/${promptId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customPrompts', promptId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertMissionToFirestore(
  uid: string,
  mission: AcceptedMission
): Promise<void> {
  if (!uid || !mission.id) return;
  const missionId = sanitizeFirestoreId(mission.id, 'mission');
  const path = `users/${uid}/missions/${missionId}`;
  const ref = doc(db, 'users', uid, 'missions', missionId);

  const gameType: GameModeType = VALID_GAME_TYPES.has(mission.gameType)
    ? mission.gameType
    : 'classic';
  const themeMode: CarnageMode =
    mission.themeMode && VALID_THEME_MODES.has(mission.themeMode)
      ? mission.themeMode
      : 'all';
  const promptMode: Exclude<CarnageMode, 'all'> = VALID_PROMPT_MODES.has(mission.prompt.mode)
    ? mission.prompt.mode
    : 'delire';

  const promptWords = Array.isArray(mission.prompt.twoWords)
    ? mission.prompt.twoWords
        .map((w) => String(w || '').trim().slice(0, 78))
        .filter(Boolean)
        .slice(0, 8)
    : [];

  const promptComicPanels = Array.isArray(mission.prompt.comicPanels)
    ? mission.prompt.comicPanels
        .map((p) => String(p || '').trim().slice(0, 235))
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const cleanChallenges = sanitizeChallengesForMission(mission.challenges);
  const cleanTips = sanitizeTipsForFirestore(mission.geminiTips);
  const cleanRefs = sanitizeReferencesForFirestore(mission.referenceImages);
  const expectedSummary = (
    mission.expectedSummary ||
    buildMissionExpectedSummary({
      artistName: mission.artistName,
      isSolo: mission.artistId !== 'all',
      promptTitle: mission.prompt.title,
      themeMode,
      graphicStyleTitle: mission.graphicStyle?.title,
      challenges: cleanChallenges,
      words: promptWords,
    })
  ).slice(0, 595);

  const participantArtistIds = Array.isArray(mission.participantArtistIds)
    ? mission.participantArtistIds
        .map((id) => sanitizeFirestoreId(String(id || ''), 'artist'))
        .filter(Boolean)
        .slice(0, 10)
    : [];
  const durationMinutes = clampInt(mission.durationMinutes ?? 15, 1, 180, 15);
  const intensity: IntensityLevel =
    mission.intensity && VALID_INTENSITIES.has(mission.intensity)
      ? mission.intensity
      : 'pimente';
  const driveRefFolderUrl = String(mission.driveRefFolderUrl || '').trim().slice(0, 495);
  const driveDrawingUrl = String(mission.driveDrawingUrl || '').trim().slice(0, 495);

  const updatableActiveFields = {
    acceptedAtIso: (mission.acceptedAtIso || new Date().toISOString()).trim().slice(0, 40) || new Date().toISOString(),
    artistId: (String(mission.artistId || 'all').trim().slice(0, 64)) || 'all',
    artistName: (mission.artistName || 'Famille').trim().slice(0, 80) || 'Famille',
    participantArtistIds,
    gameType,
    themeMode,
    durationMinutes,
    intensity,
    graphicStyleTitle: (mission.graphicStyle?.title || '').trim().slice(0, 80),
    graphicStyleInstruction: (mission.graphicStyle?.instruction || '').trim().slice(0, 240),
    promptTitle: (mission.prompt.title || 'Dessin libre').trim().slice(0, 200) || 'Dessin libre',
    promptSpark: (mission.prompt.spark || '').trim().slice(0, 500),
    promptCarnageTip: (mission.prompt.carnageTip || '').trim().slice(0, 320),
    promptMode,
    promptWords,
    promptComicPanels,
    challenges: cleanChallenges,
    expectedSummary,
    geminiTips: cleanTips,
    referenceImages: cleanRefs,
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existingStatus = snap.data()?.status;
      if (existingStatus === 'active') {
        await updateDoc(ref, {
          ...updatableActiveFields,
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      await setDoc(ref, {
        id: missionId,
        ownerUid: uid,
        ...updatableActiveFields,
        status: mission.status === 'completed' ? 'completed' : 'active',
        completedAtIso:
          mission.status === 'completed'
            ? (mission.completedAtIso || new Date().toISOString()).slice(0, 40)
            : '',
        driveRefFolderUrl,
        driveDrawingUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateMissionStatusInFirestore(
  uid: string,
  missionIdRaw: string,
  status: 'active' | 'completed',
  completedAtIso?: string,
  driveLinks?: { driveRefFolderUrl?: string; driveDrawingUrl?: string }
): Promise<void> {
  if (!uid || !missionIdRaw) return;
  const missionId = sanitizeFirestoreId(missionIdRaw, 'mission');
  const path = `users/${uid}/missions/${missionId}`;
  const patch: Record<string, unknown> = {
    status,
    completedAtIso:
      status === 'completed' ? (completedAtIso || new Date().toISOString()).slice(0, 40) : '',
    updatedAt: serverTimestamp(),
  };
  if (driveLinks?.driveRefFolderUrl !== undefined) {
    patch.driveRefFolderUrl = String(driveLinks.driveRefFolderUrl || '').trim().slice(0, 495);
  }
  if (driveLinks?.driveDrawingUrl !== undefined) {
    patch.driveDrawingUrl = String(driveLinks.driveDrawingUrl || '').trim().slice(0, 495);
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'missions', missionId), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateMissionTipsInFirestore(
  uid: string,
  missionIdRaw: string,
  geminiTips: MissionGeminiTips,
  expectedSummary?: string,
  fallbackMission?: AcceptedMission
): Promise<void> {
  if (!uid || !missionIdRaw) return;
  const missionId = sanitizeFirestoreId(missionIdRaw, 'mission');
  const path = `users/${uid}/missions/${missionId}`;
  const cleanTips = sanitizeTipsForFirestore(geminiTips);
  const patch: Record<string, unknown> = {
    geminiTips: cleanTips,
    updatedAt: serverTimestamp(),
  };
  if (typeof expectedSummary === 'string' && expectedSummary.trim().length > 0) {
    patch.expectedSummary = expectedSummary.trim().slice(0, 595);
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'missions', missionId), patch);
  } catch (err) {
    if (fallbackMission) {
      await upsertMissionToFirestore(uid, {
        ...fallbackMission,
        id: missionId,
        geminiTips,
        expectedSummary:
          typeof expectedSummary === 'string' && expectedSummary.trim().length > 0
            ? expectedSummary.trim()
            : fallbackMission.expectedSummary,
      });
      return;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateMissionReferencesInFirestore(
  uid: string,
  missionIdRaw: string,
  referenceImages: ReferenceImageItem[],
  fallbackMission?: AcceptedMission
): Promise<void> {
  if (!uid || !missionIdRaw) return;
  const missionId = sanitizeFirestoreId(missionIdRaw, 'mission');
  const path = `users/${uid}/missions/${missionId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'missions', missionId), {
      referenceImages: sanitizeReferencesForFirestore(referenceImages),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (fallbackMission) {
      await upsertMissionToFirestore(uid, {
        ...fallbackMission,
        id: missionId,
        referenceImages,
      });
      return;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMissionFromFirestore(
  uid: string,
  missionIdRaw: string
): Promise<void> {
  if (!uid || !missionIdRaw) return;
  const missionId = sanitizeFirestoreId(missionIdRaw, 'mission');
  const path = `users/${uid}/missions/${missionId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'missions', missionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface FamilyStudioSyncCallbacks {
  onArtists?: (artists: Artist[]) => void;
  onBookLinks?: (links: BookLinksMap) => void;
  onBookLayout?: (layout: BookLayoutConfig) => void;
  onCustomWords?: (wordBank: CustomWordBank) => void;
  onCustomChallenges?: (challenges: ChallengeCard[]) => void;
  onCustomPrompts?: (prompts: DrawingPrompt[]) => void;
  onMissions?: (missions: AcceptedMission[]) => void;
  onError?: (section: string, error: unknown) => void;
}

export function subscribeFamilyStudioData(
  uid: string,
  callbacks: FamilyStudioSyncCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  // 1. Studio profile (artists)
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'studio', 'profile'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (Array.isArray(data.artists) && data.artists.length > 0 && callbacks.onArtists) {
          const parsed: Artist[] = data.artists.map((a: Record<string, unknown>) => ({
            id: String(a.id || ''),
            name: String(a.name || 'Artiste'),
            age: Number(a.age) || 10,
            role: a.role === 'parent' || a.role === 'child' ? a.role : undefined,
            color: (a.color as Artist['color']) || 'cobalt',
            active: Boolean(a.active),
            totalPoints: Number(a.totalPoints) || 0,
            roundsPlayed: Number(a.roundsPlayed) || 0,
            trophies: {
              creativity: Number((a.trophies as Record<string, unknown>)?.creativity) || 0,
              laughter: Number((a.trophies as Record<string, unknown>)?.laughter) || 0,
              challenge: Number((a.trophies as Record<string, unknown>)?.challenge) || 0,
            },
          }));
          callbacks.onArtists(parsed);
        }
      },
      (err) => {
        console.warn('[Firestore] studio/profile listener error:', err);
        callbacks.onError?.('profile', err);
      }
    )
  );

  // 1b. Studio book links (drawing -> artist, references & collage styling mapping)
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'studio', 'bookLinks'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data?.links && typeof data.links === 'object' && callbacks.onBookLinks) {
          callbacks.onBookLinks(sanitizeBookLinksMap(data.links as BookLinksMap));
        }
      },
      (err) => {
        console.warn('[Firestore] studio/bookLinks listener error:', err);
        callbacks.onError?.('bookLinks', err);
      }
    )
  );

  // 1c. Studio book layout (sort mode, classic/collage style, custom page order & page breaks)
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'studio', 'bookLayout'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data && callbacks.onBookLayout) {
          callbacks.onBookLayout(
            sanitizeBookLayoutConfig({
              sortMode: data.sortMode as BookSortMode,
              bookStyle: data.bookStyle as BookPresentationStyle,
              customOrder: Array.isArray(data.customOrder) ? (data.customOrder as string[]) : [],
              pageBreakBeforeKeys: Array.isArray(data.pageBreakBeforeKeys)
                ? (data.pageBreakBeforeKeys as string[])
                : [],
              spreadStyles:
                data.spreadStyles && typeof data.spreadStyles === 'object'
                  ? (data.spreadStyles as Record<string, BookSpreadCustomization>)
                  : {},
            })
          );
        }
      },
      (err) => {
        console.warn('[Firestore] studio/bookLayout listener error:', err);
        callbacks.onError?.('bookLayout', err);
      }
    )
  );

  // 2. Custom words (bounded query, owner-scoped)
  const wordsQuery = query(
    collection(db, 'users', uid, 'customWords'),
    where('ownerUid', '==', uid),
    limit(400)
  );
  unsubs.push(
    onSnapshot(
      wordsQuery,
      (snap) => {
        const bank: CustomWordBank = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          const cat = data.category as WordBankCategory;
          const word = typeof data.word === 'string' ? data.word.trim() : '';
          if (word && VALID_WORD_CATEGORIES.has(cat)) {
            const list = bank[cat] ?? [];
            if (!list.some((w) => w.toLowerCase() === word.toLowerCase())) {
              list.push(word);
              bank[cat] = list;
            }
          }
        });
        callbacks.onCustomWords?.(bank);
      },
      (err) => {
        console.warn('[Firestore] customWords listener error:', err);
        callbacks.onError?.('customWords', err);
      }
    )
  );

  // 3. Custom challenges
  const challengesQuery = query(
    collection(db, 'users', uid, 'customChallenges'),
    where('ownerUid', '==', uid),
    limit(200)
  );
  unsubs.push(
    onSnapshot(
      challengesQuery,
      (snap) => {
        const list: ChallengeCard[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const minAge = clampInt(Number(d.minAge), 4, 99, 6);
          const maxAge = clampInt(Number(d.maxAge), 4, 120, 99);
          list.push({
            id: String(d.id || docSnap.id),
            title: String(d.title || 'Défi'),
            detail: String(d.detail || ''),
            category: VALID_CHALLENGE_CATEGORIES.has(d.category) ? d.category : 'secret',
            intensity: VALID_INTENSITIES.has(d.intensity) ? d.intensity : 'pimente',
            minAge,
            maxAge,
            tiers: computeTiers(minAge, maxAge),
          });
        });
        callbacks.onCustomChallenges?.(list);
      },
      (err) => {
        console.warn('[Firestore] customChallenges listener error:', err);
        callbacks.onError?.('customChallenges', err);
      }
    )
  );

  // 4. Custom prompts
  const promptsQuery = query(
    collection(db, 'users', uid, 'customPrompts'),
    where('ownerUid', '==', uid),
    limit(200)
  );
  unsubs.push(
    onSnapshot(
      promptsQuery,
      (snap) => {
        const list: DrawingPrompt[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const minAge = clampInt(Number(d.minAge), 4, 99, 6);
          const maxAge = clampInt(Number(d.maxAge), 4, 120, 99);
          list.push({
            id: String(d.id || docSnap.id),
            title: String(d.title || 'Idée personnalisée'),
            spark: String(d.spark || ''),
            carnageTip: String(d.carnageTip || ''),
            mode: VALID_PROMPT_MODES.has(d.mode) ? d.mode : 'delire',
            minAge,
            maxAge,
            tiers: computeTiers(minAge, maxAge),
            isMashup: Boolean(d.isMashup),
            isAiGenerated: Boolean(d.isAiGenerated),
          });
        });
        callbacks.onCustomPrompts?.(list);
      },
      (err) => {
        console.warn('[Firestore] customPrompts listener error:', err);
        callbacks.onError?.('customPrompts', err);
      }
    )
  );

  // 5. Missions
  const missionsQuery = query(
    collection(db, 'users', uid, 'missions'),
    where('ownerUid', '==', uid),
    limit(60)
  );
  unsubs.push(
    onSnapshot(
      missionsQuery,
      (snap) => {
        const list: AcceptedMission[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const promptMode: Exclude<CarnageMode, 'all'> = VALID_PROMPT_MODES.has(d.promptMode)
            ? d.promptMode
            : 'delire';
          const promptWords = Array.isArray(d.promptWords)
            ? d.promptWords.map((w: unknown) => String(w || '')).filter(Boolean)
            : [];
          const comicPanelsRaw = Array.isArray(d.promptComicPanels)
            ? d.promptComicPanels.map((p: unknown) => String(p || '')).filter(Boolean)
            : [];

          const prompt: DrawingPrompt = {
            id: `mission-prompt-${docSnap.id}`,
            title: String(d.promptTitle || 'Dessin libre'),
            spark: String(d.promptSpark || ''),
            carnageTip: String(d.promptCarnageTip || ''),
            mode: promptMode,
            minAge: 6,
            maxAge: 99,
            tiers: ['6-9', '10-12', '13-15', '16+'],
            isMashup: promptWords.length > 0,
            twoWords: promptWords.length > 0 ? promptWords : undefined,
            comicPanels:
              comicPanelsRaw.length === 3
                ? [comicPanelsRaw[0], comicPanelsRaw[1], comicPanelsRaw[2]]
                : undefined,
          };

          const challenges: ChallengeCard[] = Array.isArray(d.challenges)
            ? d.challenges.map((c: Record<string, unknown>, idx: number) => ({
                id: String(c.id || `ch-${idx}`),
                title: String(c.title || 'Défi'),
                detail: String(c.detail || ''),
                category: VALID_CHALLENGE_CATEGORIES.has(c.category as ChallengeCategory)
                  ? (c.category as ChallengeCategory)
                  : 'secret',
                intensity: VALID_INTENSITIES.has(c.intensity as IntensityLevel)
                  ? (c.intensity as IntensityLevel)
                  : 'pimente',
                minAge: 6,
                maxAge: 99,
                tiers: ['6-9', '10-12', '13-15', '16+'],
              }))
            : [];

          const graphicStyleTitle = String(d.graphicStyleTitle || '').trim();
          const graphicStyleInstruction = String(d.graphicStyleInstruction || '').trim();

          const rawTips = d.geminiTips as Record<string, unknown> | null | undefined;
          const geminiTips: MissionGeminiTips | null =
            rawTips && typeof rawTips === 'object' && typeof rawTips.sceneIdea === 'string'
              ? {
                  sceneIdea: String(rawTips.sceneIdea),
                  steps: [
                    String((rawTips.steps as unknown[])?.[0] ?? ''),
                    String((rawTips.steps as unknown[])?.[1] ?? ''),
                    String((rawTips.steps as unknown[])?.[2] ?? ''),
                  ],
                  funnyDetails: Array.isArray(rawTips.funnyDetails)
                    ? rawTips.funnyDetails.map((x) => String(x || '')).filter(Boolean)
                    : [],
                  carnageBoost: String(rawTips.carnageBoost || ''),
                }
              : null;

          const referenceImages: ReferenceImageItem[] = Array.isArray(d.referenceImages)
            ? d.referenceImages.map((r: Record<string, unknown>, idx: number) => ({
                id: String(r.id || `ref_${idx}`),
                label: String(r.label || `Référence ${idx + 1}`),
                kind:
                  r.kind === 'image' || r.kind === 'pinterest'
                    ? r.kind
                    : ('url' as const),
                url: String(r.url || ''),
                dataUrl: String(r.dataUrl || ''),
              }))
            : [];

          const participantArtistIds = Array.isArray(d.participantArtistIds)
            ? d.participantArtistIds.map((id: unknown) => String(id || '')).filter(Boolean)
            : undefined;
          const durationMinutes =
            typeof d.durationMinutes === 'number' && Number.isFinite(d.durationMinutes)
              ? clampInt(d.durationMinutes, 1, 180, 15)
              : undefined;
          const intensity: IntensityLevel | undefined = VALID_INTENSITIES.has(d.intensity)
            ? d.intensity
            : undefined;

          list.push({
            id: String(d.id || docSnap.id),
            acceptedAtIso: String(d.acceptedAtIso || new Date().toISOString()),
            artistId: String(d.artistId || 'all'),
            artistName: String(d.artistName || 'Famille'),
            participantArtistIds,
            gameType: VALID_GAME_TYPES.has(d.gameType) ? d.gameType : 'classic',
            themeMode: VALID_THEME_MODES.has(d.themeMode) ? d.themeMode : 'all',
            durationMinutes,
            intensity,
            graphicStyle: graphicStyleTitle
              ? {
                  id: `style-${docSnap.id}`,
                  title: graphicStyleTitle,
                  badge: 'Style',
                  instruction: graphicStyleInstruction,
                }
              : null,
            prompt,
            challenges,
            expectedSummary: String(d.expectedSummary || ''),
            geminiTips,
            referenceImages,
            status: d.status === 'completed' ? 'completed' : 'active',
            completedAtIso: String(d.completedAtIso || '') || undefined,
            driveRefFolderUrl: String(d.driveRefFolderUrl || '') || undefined,
            driveDrawingUrl: String(d.driveDrawingUrl || '') || undefined,
            syncedToFirestore: true,
          });
        });

        list.sort((a, b) => b.acceptedAtIso.localeCompare(a.acceptedAtIso));
        callbacks.onMissions?.(list);
      },
      (err) => {
        console.warn('[Firestore] missions listener error:', err);
        callbacks.onError?.('missions', err);
      }
    )
  );

  return () => {
    unsubs.forEach((unsub) => {
      try {
        unsub();
      } catch {
        // ignore
      }
    });
  };
}

// =============================================================================
// FULL FAMILY CATALOG IN FIRESTORE (/users/{uid}/catalog/{words|challenges|prompts})
// =============================================================================

export const CATALOG_SCHEMA_VERSION = 1;

const ALL_WORD_CATEGORIES_ORDERED: WordBankCategory[] = [
  'animal',
  'adjectif',
  'objet',
  'personnage',
  'celebrites',
  'tendances',
  'manga',
  'bd',
  'jeux_video',
  'cinema_series',
  'mythologie',
  'sport',
  'musique',
  'espace_scifi',
  'magie_fantasy',
  'maison_ecole',
  'emotions_expressions',
  'action',
  'nourriture',
  'lieu',
  'vehicule',
  'costume',
  'nature',
  'style',
];

function sanitizeCatalogWordsMap(
  raw: Partial<Record<WordBankCategory, string[]>>
): Record<WordBankCategory, string[]> {
  const result = {} as Record<WordBankCategory, string[]>;
  for (const cat of ALL_WORD_CATEGORIES_ORDERED) {
    const source = Array.isArray(raw[cat]) ? raw[cat] ?? [] : [];
    const seen = new Set<string>();
    const clean: string[] = [];
    for (const item of source) {
      if (clean.length >= 800) break;
      const trimmed = String(item || '').trim().slice(0, 60);
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      clean.push(trimmed);
    }
    result[cat] = clean;
  }
  return result;
}

function sanitizeCatalogChallengeItem(ch: ChallengeCard, isCustom: boolean) {
  const category: ChallengeCategory = VALID_CHALLENGE_CATEGORIES.has(ch.category)
    ? ch.category
    : 'secret';
  const intensity: IntensityLevel = VALID_INTENSITIES.has(ch.intensity)
    ? ch.intensity
    : 'pimente';
  return {
    id: sanitizeFirestoreId(ch.id || ch.title, 'ch'),
    title: (ch.title || 'Défi').trim().slice(0, 100) || 'Défi',
    detail: (ch.detail || ch.title || 'Défi créatif').trim().slice(0, 300) || 'Défi créatif',
    category,
    intensity,
    minAge: clampInt(ch.minAge ?? 6, 4, 99, 6),
    maxAge: clampInt(ch.maxAge ?? 99, 4, 120, 99),
    isCustom: Boolean(isCustom),
  };
}

function sanitizeCatalogPromptItem(p: DrawingPrompt, isCustom: boolean) {
  const mode: Exclude<CarnageMode, 'all'> = VALID_PROMPT_MODES.has(p.mode)
    ? p.mode
    : 'delire';
  return {
    id: sanitizeFirestoreId(p.id || p.title, 'prompt'),
    title: (p.title || 'Sujet libre').trim().slice(0, 180) || 'Sujet libre',
    spark: (p.spark || '').trim().slice(0, 450),
    carnageTip: (p.carnageTip || '').trim().slice(0, 320),
    mode,
    minAge: clampInt(p.minAge ?? 6, 4, 99, 6),
    maxAge: clampInt(p.maxAge ?? 99, 4, 120, 99),
    isMashup: Boolean(p.isMashup),
    isAiGenerated: Boolean(p.isAiGenerated),
    isCustom: Boolean(isCustom),
  };
}

export async function saveWordsCatalogToFirestore(
  uid: string,
  categories: Partial<Record<WordBankCategory, string[]>>
): Promise<void> {
  const path = `users/${uid}/catalog/words`;
  const ref = doc(db, 'users', uid, 'catalog', 'words');
  const cleanCategories = sanitizeCatalogWordsMap(categories);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerUid: uid,
        version: CATALOG_SCHEMA_VERSION,
        categories: cleanCategories,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        categories: cleanCategories,
        version: CATALOG_SCHEMA_VERSION,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveChallengesCatalogToFirestore(
  uid: string,
  challenges: ChallengeCard[],
  customIdSet?: Set<string>
): Promise<void> {
  const path = `users/${uid}/catalog/challenges`;
  const ref = doc(db, 'users', uid, 'catalog', 'challenges');
  const seen = new Set<string>();
  const items: ReturnType<typeof sanitizeCatalogChallengeItem>[] = [];
  for (const ch of challenges) {
    if (items.length >= 800) break;
    const item = sanitizeCatalogChallengeItem(
      ch,
      customIdSet ? customIdSet.has(ch.id) : ch.id.startsWith('custom')
    );
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    items.push(item);
  }
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerUid: uid,
        version: CATALOG_SCHEMA_VERSION,
        items,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        items,
        version: CATALOG_SCHEMA_VERSION,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function savePromptsCatalogToFirestore(
  uid: string,
  prompts: DrawingPrompt[],
  customIdSet?: Set<string>
): Promise<void> {
  const path = `users/${uid}/catalog/prompts`;
  const ref = doc(db, 'users', uid, 'catalog', 'prompts');
  const seen = new Set<string>();
  const items: ReturnType<typeof sanitizeCatalogPromptItem>[] = [];
  for (const p of prompts) {
    if (items.length >= 800) break;
    const item = sanitizeCatalogPromptItem(
      p,
      customIdSet ? customIdSet.has(p.id) : p.id.startsWith('custom')
    );
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    items.push(item);
  }
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerUid: uid,
        version: CATALOG_SCHEMA_VERSION,
        items,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        items,
        version: CATALOG_SCHEMA_VERSION,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function seedFullCatalogToFirestore(
  uid: string,
  params: {
    mergedWordsByCategory: Record<WordBankCategory, string[]>;
    mergedChallenges: ChallengeCard[];
    customChallengeIds: Set<string>;
    mergedPrompts: DrawingPrompt[];
    customPromptIds: Set<string>;
  }
): Promise<{ wordsCount: number; challengesCount: number; promptsCount: number }> {
  await Promise.all([
    saveWordsCatalogToFirestore(uid, params.mergedWordsByCategory),
    saveChallengesCatalogToFirestore(uid, params.mergedChallenges, params.customChallengeIds),
    savePromptsCatalogToFirestore(uid, params.mergedPrompts, params.customPromptIds),
  ]);
  const wordsCount = Object.values(params.mergedWordsByCategory).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0
  );
  return {
    wordsCount,
    challengesCount: Math.min(800, params.mergedChallenges.length),
    promptsCount: Math.min(800, params.mergedPrompts.length),
  };
}

export interface FamilyCatalogCallbacks {
  onWordsCatalog?: (catalog: Record<WordBankCategory, string[]> | null) => void;
  onChallengesCatalog?: (challenges: ChallengeCard[] | null) => void;
  onPromptsCatalog?: (prompts: DrawingPrompt[] | null) => void;
  onError?: (source: string, error: unknown) => void;
}

export function subscribeFamilyFullCatalog(
  uid: string,
  callbacks: FamilyCatalogCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  // 1. /users/{uid}/catalog/words (single doc GET — no list scraping)
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'catalog', 'words'),
      (snap) => {
        if (!snap.exists()) {
          callbacks.onWordsCatalog?.(null);
          return;
        }
        const data = snap.data();
        if (data?.categories && typeof data.categories === 'object') {
          callbacks.onWordsCatalog?.(
            sanitizeCatalogWordsMap(data.categories as Partial<Record<WordBankCategory, string[]>>)
          );
        } else {
          callbacks.onWordsCatalog?.(null);
        }
      },
      (err) => {
        console.warn('[Firestore] catalog/words listener error:', err);
        callbacks.onError?.('catalog/words', err);
      }
    )
  );

  // 2. /users/{uid}/catalog/challenges (single doc GET)
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'catalog', 'challenges'),
      (snap) => {
        if (!snap.exists()) {
          callbacks.onChallengesCatalog?.(null);
          return;
        }
        const data = snap.data();
        if (Array.isArray(data?.items)) {
          const parsed: ChallengeCard[] = data.items.map((raw: Record<string, unknown>, idx: number) => {
            const minAge = clampInt(Number(raw.minAge ?? 6), 4, 99, 6);
            const maxAge = clampInt(Number(raw.maxAge ?? 99), 4, 120, 99);
            return {
              id: String(raw.id || `cat_ch_${idx}`),
              title: String(raw.title || 'Défi'),
              detail: String(raw.detail || ''),
              category: VALID_CHALLENGE_CATEGORIES.has(raw.category as ChallengeCategory)
                ? (raw.category as ChallengeCategory)
                : 'secret',
              intensity: VALID_INTENSITIES.has(raw.intensity as IntensityLevel)
                ? (raw.intensity as IntensityLevel)
                : 'pimente',
              minAge,
              maxAge,
              tiers: computeTiers(minAge, maxAge),
            };
          });
          callbacks.onChallengesCatalog?.(parsed);
        } else {
          callbacks.onChallengesCatalog?.(null);
        }
      },
      (err) => {
        console.warn('[Firestore] catalog/challenges listener error:', err);
        callbacks.onError?.('catalog/challenges', err);
      }
    )
  );

  // 3. /users/{uid}/catalog/prompts (single doc GET)
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'catalog', 'prompts'),
      (snap) => {
        if (!snap.exists()) {
          callbacks.onPromptsCatalog?.(null);
          return;
        }
        const data = snap.data();
        if (Array.isArray(data?.items)) {
          const parsed: DrawingPrompt[] = data.items.map((raw: Record<string, unknown>, idx: number) => {
            const minAge = clampInt(Number(raw.minAge ?? 6), 4, 99, 6);
            const maxAge = clampInt(Number(raw.maxAge ?? 99), 4, 120, 99);
            const mode: Exclude<CarnageMode, 'all'> = VALID_PROMPT_MODES.has(
              raw.mode as Exclude<CarnageMode, 'all'>
            )
              ? (raw.mode as Exclude<CarnageMode, 'all'>)
              : 'delire';
            return {
              id: String(raw.id || `cat_pr_${idx}`),
              title: String(raw.title || 'Sujet libre'),
              spark: String(raw.spark || ''),
              carnageTip: String(raw.carnageTip || ''),
              mode,
              minAge,
              maxAge,
              tiers: computeTiers(minAge, maxAge),
              isMashup: Boolean(raw.isMashup),
              isAiGenerated: Boolean(raw.isAiGenerated),
            };
          });
          callbacks.onPromptsCatalog?.(parsed);
        } else {
          callbacks.onPromptsCatalog?.(null);
        }
      },
      (err) => {
        console.warn('[Firestore] catalog/prompts listener error:', err);
        callbacks.onError?.('catalog/prompts', err);
      }
    )
  );

  return () => {
    unsubs.forEach((unsub) => {
      try {
        unsub();
      } catch {
        // ignore
      }
    });
  };
}

