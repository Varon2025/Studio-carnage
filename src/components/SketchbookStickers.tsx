import React from 'react';
import {
  BookAspectRatio,
  BookFontStyle,
  BookImageFilter,
  BookInkColor,
  BookPaperTheme,
  BookSpreadEffect,
  BookSpreadLayout,
  BookStickerId,
  BookTextBoxStyle,
} from '../types';

export interface BookStickerMeta {
  id: BookStickerId;
  label: string;
  category: 'bd' | 'atelier' | 'tampon';
}

export const BOOK_STICKERS: BookStickerMeta[] = [
  { id: 'pow_burst', label: 'POW!', category: 'bd' },
  { id: 'boom_burst', label: 'BOOM!', category: 'bd' },
  { id: 'sfx_bam', label: 'BAM!', category: 'bd' },
  { id: 'sfx_whoosh', label: 'WHOOSH!', category: 'bd' },
  { id: 'sfx_zap', label: 'ZAP!', category: 'bd' },
  { id: 'sfx_crack', label: 'KRAK!', category: 'bd' },
  { id: 'woah_bubble', label: 'WOAH!', category: 'bd' },
  { id: 'speech_exclamation', label: 'Choc ?!', category: 'bd' },
  { id: 'manga_sweat', label: 'Goutte Manga', category: 'bd' },
  { id: 'manga_anger', label: 'Colère Manga', category: 'bd' },
  { id: 'manga_spark', label: 'Éclat Impact', category: 'bd' },
  { id: 'manga_shock', label: 'Ondes Choc', category: 'bd' },
  { id: 'star_manga', label: 'Étoile Shōjo', category: 'bd' },
  { id: 'lightning', label: 'Éclair', category: 'bd' },
  { id: 'flame', label: 'Flamme', category: 'bd' },
  { id: 'star_burst', label: 'Étoile', category: 'atelier' },
  { id: 'crown', label: 'Couronne', category: 'atelier' },
  { id: 'heart_doodle', label: 'Cœur croquis', category: 'atelier' },
  { id: 'pencil_tip', label: 'Crayon', category: 'atelier' },
  { id: 'paintbrush', label: 'Pinceau', category: 'atelier' },
  { id: 'trophy', label: 'Trophée', category: 'atelier' },
  { id: 'paw_print', label: 'Patte', category: 'atelier' },
  { id: 'sparkle_trio', label: 'Éclats', category: 'atelier' },
  { id: 'ribbon_banner', label: 'Ruban', category: 'atelier' },
  { id: 'tape_corner_deco', label: 'Croix Washi', category: 'atelier' },
  { id: 'top_badge', label: 'TOP!', category: 'tampon' },
  { id: 'stamp_carnage', label: 'Tampon Carnage', category: 'tampon' },
  { id: 'stamp_no_eraser', label: 'Tampon 0 Gomme', category: 'tampon' },
];

export const FONT_OPTIONS: { id: BookFontStyle; label: string; sample: string; className: string }[] = [
  { id: 'display', label: 'Atelier', sample: 'Super Héros', className: 'book-font-display' },
  { id: 'handwritten', label: 'Carnet', sample: 'Croquis du soir', className: 'book-font-handwritten' },
  { id: 'comic', label: 'BD / Manga', sample: 'CAPITAINE ZAP!', className: 'book-font-comic' },
  { id: 'marker', label: 'Feutre', sample: 'MEGA DESSIN', className: 'book-font-marker' },
  { id: 'serif', label: 'Galerie', sample: 'Portrait royal', className: 'book-font-serif' },
  { id: 'mono', label: 'Machine', sample: 'ARCHIVES #04', className: 'book-font-mono' },
];

export const INK_COLOR_OPTIONS: {
  id: BookInkColor;
  label: string;
  swatchClass: string;
  textClass: string;
}[] = [
  { id: 'ink', label: 'Encre noire', swatchClass: 'bg-stone-900', textClass: 'text-stone-900' },
  { id: 'cobalt', label: 'Bleu cobalt', swatchClass: 'bg-blue-700', textClass: 'text-blue-700' },
  { id: 'crimson', label: 'Rouge carmin', swatchClass: 'bg-rose-700', textClass: 'text-rose-700' },
  { id: 'emerald', label: 'Vert forêt', swatchClass: 'bg-emerald-700', textClass: 'text-emerald-700' },
  { id: 'amber', label: 'Ocre doré', swatchClass: 'bg-amber-700', textClass: 'text-amber-700' },
  { id: 'violet', label: 'Prune', swatchClass: 'bg-violet-700', textClass: 'text-violet-700' },
  { id: 'white', label: 'Craie blanche', swatchClass: 'bg-white border border-stone-300', textClass: 'text-stone-50' },
];

export const PAPER_THEME_OPTIONS: {
  id: BookPaperTheme;
  label: string;
  hint: string;
  swatchClass: string;
}[] = [
  { id: 'cream', label: 'Crème A4', hint: 'Papier ivoire doux', swatchClass: 'bg-[#fdfaf2]' },
  { id: 'manga_sheet', label: 'Planche Manga', hint: 'Repères cyan B4/A4', swatchClass: 'book-paper-manga-sheet' },
  { id: 'comic_grid', label: 'Feuille BD', hint: 'Trame légère & cases', swatchClass: 'book-paper-comic-grid' },
  { id: 'dot_grid', label: 'Points', hint: 'Carnet bullet', swatchClass: 'book-paper-dot' },
  { id: 'graph', label: 'Carreaux', hint: 'Cahier scolaire', swatchClass: 'book-paper-graph' },
  { id: 'kraft', label: 'Kraft', hint: 'Carton chaud', swatchClass: 'book-paper-kraft' },
  { id: 'charcoal', label: 'Ardoise', hint: 'Carnet noir', swatchClass: 'book-paper-charcoal' },
];

export const SPREAD_LAYOUT_OPTIONS: { id: BookSpreadLayout; label: string; hint: string }[] = [
  { id: 'free_collage', label: 'Collage libre A4', hint: 'Déplace & redimensionne où tu veux' },
  { id: 'auto', label: 'Auto', hint: 'Équilibré sur 2 pages A4' },
  { id: 'scrapbook', label: 'Scrapbook', hint: 'Décalé & vivant' },
  { id: 'hero_left', label: '1 Grand + Mini', hint: 'Dessin star à gauche' },
  { id: 'magazine', label: 'Magazine', hint: 'Mise en page éditoriale' },
  { id: 'grid', label: 'Grille nette', hint: 'Alignement propre' },
];

export const SPREAD_EFFECT_OPTIONS: { id: BookSpreadEffect; label: string; hint: string }[] = [
  { id: 'none', label: 'Aucun effet', hint: 'Papier pur' },
  { id: 'manga_speedlines', label: 'Lignes vitesse', hint: 'Action shōnen' },
  { id: 'manga_focus_burst', label: 'Impact radial', hint: 'Zoom dramatique' },
  { id: 'comic_halftone', label: 'Trame BD', hint: 'Points Ben-Day' },
  { id: 'manga_diagonal_slash', label: 'Traits diagonaux', hint: 'Dynamique anime' },
  { id: 'sparkle_shoujo', label: 'Éclats Shōjo', hint: 'Étoiles & brillances' },
];

export const TEXT_BOX_STYLE_OPTIONS: { id: BookTextBoxStyle; label: string }[] = [
  { id: 'speech_bubble', label: 'Bulle BD' },
  { id: 'thought_bubble', label: 'Nuage pensée' },
  { id: 'shout_bubble', label: 'Bulle cri !' },
  { id: 'narration_box', label: 'Récitatif BD' },
  { id: 'sfx_manga', label: 'Onomatopée' },
  { id: 'comic_burst', label: 'Éclat BD' },
  { id: 'ribbon', label: 'Étiquette' },
  { id: 'postit', label: 'Post-it' },
  { id: 'plain', label: 'Texte libre' },
];

export const ASPECT_RATIO_OPTIONS: { id: BookAspectRatio; label: string; className: string }[] = [
  { id: 'free', label: 'Libre (recadrage)', className: '' },
  { id: 'a4', label: 'A4 Feuille', className: 'aspect-[210/297]' },
  { id: '4/3', label: '4:3 Paysage', className: 'aspect-[4/3]' },
  { id: '1/1', label: '1:1 Carré', className: 'aspect-square' },
  { id: '3/4', label: '3:4 Portrait', className: 'aspect-[3/4]' },
  { id: '16/9', label: '16:9 Cinéma', className: 'aspect-video' },
];

export const IMAGE_FILTER_OPTIONS: { id: BookImageFilter; label: string; cssFilter: string }[] = [
  { id: 'none', label: 'Original', cssFilter: 'none' },
  { id: 'crisp_ink', label: 'Encre nette', cssFilter: 'contrast(1.18) saturate(1.1) brightness(1.03)' },
  { id: 'manga_ink', label: 'Manga Encré', cssFilter: 'grayscale(1) contrast(1.85) brightness(1.14)' },
  { id: 'manga_screentone', label: 'Trame Manga', cssFilter: 'grayscale(1) contrast(1.55) brightness(1.08)' },
  { id: 'comic_pop', label: 'BD Pop', cssFilter: 'contrast(1.28) saturate(1.52) brightness(1.03)' },
  { id: 'warm_paper', label: 'Papier chaud', cssFilter: 'sepia(0.16) saturate(1.08) brightness(1.02)' },
  { id: 'vintage', label: 'Vintage', cssFilter: 'sepia(0.32) contrast(0.96) brightness(0.98)' },
  { id: 'bw_ink', label: 'Noir & Blanc', cssFilter: 'grayscale(1) contrast(1.24) brightness(1.04)' },
];

export function getFontClass(font?: BookFontStyle): string {
  switch (font) {
    case 'handwritten':
      return 'book-font-handwritten';
    case 'comic':
      return 'book-font-comic';
    case 'marker':
      return 'book-font-marker';
    case 'serif':
      return 'book-font-serif';
    case 'mono':
      return 'book-font-mono';
    default:
      return 'book-font-display';
  }
}

export function getInkColorClass(color?: BookInkColor, darkPaper = false): string {
  switch (color) {
    case 'cobalt':
      return darkPaper ? 'text-sky-300' : 'text-blue-700';
    case 'crimson':
      return darkPaper ? 'text-rose-300' : 'text-rose-700';
    case 'emerald':
      return darkPaper ? 'text-emerald-300' : 'text-emerald-700';
    case 'amber':
      return darkPaper ? 'text-amber-300' : 'text-amber-700';
    case 'violet':
      return darkPaper ? 'text-violet-300' : 'text-violet-700';
    case 'white':
      return 'text-stone-50';
    default:
      return darkPaper ? 'text-stone-100' : 'text-stone-900';
  }
}

export function getAspectRatioClass(ratio?: BookAspectRatio): string {
  switch (ratio) {
    case 'free':
      return '';
    case 'a4':
      return 'aspect-[210/297]';
    case '1/1':
      return 'aspect-square';
    case '3/4':
      return 'aspect-[3/4]';
    case '16/9':
      return 'aspect-video';
    default:
      return 'aspect-[4/3]';
  }
}

export function getImageFilterCss(filter?: BookImageFilter): string {
  const found = IMAGE_FILTER_OPTIONS.find((f) => f.id === filter);
  return found ? found.cssFilter : 'none';
}

export function getPaperThemeClass(paper?: BookPaperTheme): string {
  switch (paper) {
    case 'dot_grid':
      return 'book-paper-dot';
    case 'graph':
      return 'book-paper-graph';
    case 'kraft':
      return 'book-paper-kraft';
    case 'charcoal':
      return 'book-paper-charcoal';
    case 'manga_sheet':
      return 'book-paper-manga-sheet';
    case 'comic_grid':
      return 'book-paper-comic-grid';
    default:
      return '';
  }
}

interface BookStickerGraphicProps {
  stickerId: BookStickerId;
  size?: number;
  className?: string;
}

export const BookStickerGraphic: React.FC<BookStickerGraphicProps> = ({
  stickerId,
  size = 56,
  className = '',
}) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 80 80',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className: `drop-shadow-[0_3px_5px_rgba(24,24,27,0.22)] select-none ${className}`,
  };

  switch (stickerId) {
    case 'star_burst':
      return (
        <svg {...common}>
          <path
            d="M40 6L48.5 26.5L70 28.5L53.5 43L58.5 64.5L40 53L21.5 64.5L26.5 43L10 28.5L31.5 26.5L40 6Z"
            fill="#FACC15"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M40 9L48 27.5L67.5 29.5L52.5 42.5L57 62L40 51.5L23 62L27.5 42.5L12.5 29.5L32 27.5L40 9Z"
            fill="#FDE047"
            stroke="#1C1917"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="34" cy="37" r="2.2" fill="#1C1917" />
          <circle cx="46" cy="37" r="2.2" fill="#1C1917" />
          <path d="M35 43C37.5 45.8 42.5 45.8 45 43" stroke="#1C1917" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'crown':
      return (
        <svg {...common}>
          <path
            d="M12 56L16 24L31 37L40 16L49 37L64 24L68 56H12Z"
            fill="#F59E0B"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M12 56L16 24L31 37L40 16L49 37L64 24L68 56H12Z"
            fill="#FBBF24"
            stroke="#1C1917"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect x="14" y="56" width="52" height="8" rx="3" fill="#EA580C" stroke="#1C1917" strokeWidth="2.4" />
          <circle cx="40" cy="44" r="4" fill="#E11D48" stroke="#1C1917" strokeWidth="2" />
          <circle cx="24" cy="46" r="3" fill="#2563EB" stroke="#1C1917" strokeWidth="1.8" />
          <circle cx="56" cy="46" r="3" fill="#10B981" stroke="#1C1917" strokeWidth="1.8" />
        </svg>
      );

    case 'heart_doodle':
      return (
        <svg {...common}>
          <path
            d="M40 66C40 66 13 49 13 30.5C13 21.5 20 15 28.5 15C33.8 15 38 18 40 22C42 18 46.2 15 51.5 15C60 15 67 21.5 67 30.5C67 49 40 66 40 66Z"
            fill="#FB7185"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M40 66C40 66 13 49 13 30.5C13 21.5 20 15 28.5 15C33.8 15 38 18 40 22C42 18 46.2 15 51.5 15C60 15 67 21.5 67 30.5C67 49 40 66 40 66Z"
            fill="#F43F5E"
            stroke="#1C1917"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M24 27C25.5 23.5 29 22 32 22.5" stroke="#FFF1F2" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'lightning':
      return (
        <svg {...common}>
          <path
            d="M45 8L18 44H37L31 72L62 34H42L45 8Z"
            fill="#38BDF8"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M45 8L18 44H37L31 72L62 34H42L45 8Z"
            fill="#FDE047"
            stroke="#1C1917"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'pow_burst':
      return (
        <svg {...common}>
          <polygon
            points="40,5 48,19 64,11 60,27 75,34 61,44 71,59 54,57 52,73 39,62 26,72 25,56 9,58 19,44 6,33 21,27 17,11 33,19"
            fill="#EF4444"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon
            points="40,7 48,20 63,13 59,28 73,34 60,44 69,58 53,56 51,71 39,60 27,70 26,55 11,57 20,44 8,33 22,28 18,13 33,20"
            fill="#FDE047"
            stroke="#1C1917"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <text
            x="40"
            y="47"
            textAnchor="middle"
            fill="#DC2626"
            stroke="#1C1917"
            strokeWidth="1.2"
            fontFamily="Bangers, sans-serif"
            fontSize="24"
            letterSpacing="1.5"
          >
            POW!
          </text>
        </svg>
      );

    case 'boom_burst':
      return (
        <svg {...common}>
          <polygon
            points="40,6 50,18 66,13 61,28 75,38 60,47 68,62 52,59 46,74 37,61 22,70 24,54 8,51 19,39 10,24 26,25 27,10 38,18"
            fill="#F97316"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon
            points="40,8 49,19 64,15 60,29 73,38 59,47 66,60 51,58 46,71 37,59 24,68 25,53 10,50 20,39 12,26 27,26 28,12 38,19"
            fill="#FB923C"
            stroke="#1C1917"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <text
            x="40"
            y="46"
            textAnchor="middle"
            fill="#FFFFFF"
            stroke="#1C1917"
            strokeWidth="1.2"
            fontFamily="Bangers, sans-serif"
            fontSize="21"
            letterSpacing="1.2"
          >
            BOOM!
          </text>
        </svg>
      );

    case 'woah_bubble':
      return (
        <svg {...common}>
          <path
            d="M12 24C12 16.5 18.5 11 27 11H55C63.5 11 70 16.5 70 24V44C70 51.5 63.5 57 55 57H34L20 68L23 57H27C18.5 57 12 51.5 12 44V24Z"
            fill="#38BDF8"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M12 24C12 16.5 18.5 11 27 11H55C63.5 11 70 16.5 70 24V44C70 51.5 63.5 57 55 57H34L20 68L23 57H27C18.5 57 12 51.5 12 44V24Z"
            fill="#FFFFFF"
            stroke="#1C1917"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <text
            x="41"
            y="41"
            textAnchor="middle"
            fill="#1D4ED8"
            fontFamily="Bangers, sans-serif"
            fontSize="21"
            letterSpacing="1.4"
          >
            WOAH!
          </text>
        </svg>
      );

    case 'top_badge':
      return (
        <svg {...common}>
          <circle cx="40" cy="40" r="30" fill="#10B981" stroke="#FFFFFF" strokeWidth="5" />
          <circle cx="40" cy="40" r="28" fill="#10B981" stroke="#1C1917" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="22" stroke="#D1FAE5" strokeWidth="1.6" strokeDasharray="3 3" />
          <text
            x="40"
            y="47"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Bangers, sans-serif"
            fontSize="24"
            letterSpacing="1.8"
          >
            TOP!
          </text>
        </svg>
      );

    case 'pencil_tip':
      return (
        <svg {...common}>
          <g transform="rotate(-35 40 40)">
            <rect x="30" y="12" width="20" height="42" rx="3" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="30" y="12" width="20" height="42" rx="2" fill="#FACC15" stroke="#1C1917" strokeWidth="2.4" />
            <rect x="30" y="10" width="20" height="10" rx="2" fill="#FB7185" stroke="#1C1917" strokeWidth="2.4" />
            <rect x="30" y="18" width="20" height="5" fill="#D4D4D8" stroke="#1C1917" strokeWidth="2" />
            <polygon points="30,54 50,54 40,72" fill="#FDE68A" stroke="#1C1917" strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="36.5,65 43.5,65 40,72" fill="#1C1917" />
          </g>
        </svg>
      );

    case 'paintbrush':
      return (
        <svg {...common}>
          <g transform="rotate(30 40 40)">
            <rect x="35" y="8" width="10" height="36" rx="5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="35" y="8" width="10" height="36" rx="5" fill="#3B82F6" stroke="#1C1917" strokeWidth="2.4" />
            <rect x="33" y="40" width="14" height="9" rx="2" fill="#E4E4E7" stroke="#1C1917" strokeWidth="2.2" />
            <path
              d="M33 49H47C47 60 44 68 40 72C34 68 33 58 33 49Z"
              fill="#EC4899"
              stroke="#1C1917"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case 'trophy':
      return (
        <svg {...common}>
          <path
            d="M22 14H58V28C58 40 50 48 40 48C30 48 22 40 22 28V14Z"
            fill="#FACC15"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M22 18H13C13 29 17 34 23 34" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M58 18H67C67 29 63 34 57 34" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path
            d="M22 14H58V28C58 40 50 48 40 48C30 48 22 40 22 28V14Z"
            fill="#FBBF24"
            stroke="#1C1917"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect x="36" y="48" width="8" height="11" fill="#F59E0B" stroke="#1C1917" strokeWidth="2.2" />
          <rect x="25" y="59" width="30" height="8" rx="2" fill="#1C1917" />
        </svg>
      );

    case 'flame':
      return (
        <svg {...common}>
          <path
            d="M42 8C42 8 60 22 60 44C60 58 51 69 39 69C27 69 19 60 19 47C19 36 27 28 29 22C31 28 33 30 33 30C33 21 38 13 42 8Z"
            fill="#F97316"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M42 8C42 8 60 22 60 44C60 58 51 69 39 69C27 69 19 60 19 47C19 36 27 28 29 22C31 28 33 30 33 30C33 21 38 13 42 8Z"
            fill="#F97316"
            stroke="#1C1917"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M40 36C40 36 50 44 50 54C50 61 45 66 39.5 66C34 66 30 61 30 55C30 49 35 43 40 36Z"
            fill="#FDE047"
          />
        </svg>
      );

    case 'paw_print':
      return (
        <svg {...common}>
          <g stroke="#FFFFFF" strokeWidth="5" fill="#A855F7">
            <ellipse cx="21" cy="30" rx="7" ry="9" transform="rotate(-18 21 30)" />
            <ellipse cx="34" cy="21" rx="7" ry="9.5" transform="rotate(-6 34 21)" />
            <ellipse cx="48" cy="21" rx="7" ry="9.5" transform="rotate(8 48 21)" />
            <ellipse cx="60" cy="31" rx="7" ry="9" transform="rotate(20 60 31)" />
            <path d="M23 50C23 41 31 35 40 35C49 35 57 41 57 50C57 59 49 63 40 61C31 63 23 59 23 50Z" />
          </g>
          <g stroke="#1C1917" strokeWidth="2.3" fill="#C084FC">
            <ellipse cx="21" cy="30" rx="6.5" ry="8.5" transform="rotate(-18 21 30)" />
            <ellipse cx="34" cy="21" rx="6.5" ry="9" transform="rotate(-6 34 21)" />
            <ellipse cx="48" cy="21" rx="6.5" ry="9" transform="rotate(8 48 21)" />
            <ellipse cx="60" cy="31" rx="6.5" ry="8.5" transform="rotate(20 60 31)" />
            <path d="M23 50C23 41 31 35 40 35C49 35 57 41 57 50C57 59 49 63 40 61C31 63 23 59 23 50Z" />
          </g>
        </svg>
      );

    case 'sparkle_trio':
      return (
        <svg {...common}>
          <path
            d="M44 10L49 28L67 33L49 38L44 56L39 38L21 33L39 28L44 10Z"
            fill="#FDE047"
            stroke="#1C1917"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M21 44L24 53L33 56L24 59L21 68L18 59L9 56L18 53L21 44Z"
            fill="#38BDF8"
            stroke="#1C1917"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M61 52L63 58L69 60L63 62L61 68L59 62L53 60L59 58L61 52Z"
            fill="#FB7185"
            stroke="#1C1917"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'stamp_carnage':
      return (
        <svg {...common}>
          <g transform="rotate(-10 40 40)">
            <rect x="6" y="21" width="68" height="38" rx="5" fill="#FEF2F2" stroke="#DC2626" strokeWidth="3.5" />
            <rect x="10" y="25" width="60" height="30" rx="3" stroke="#DC2626" strokeWidth="1.4" strokeDasharray="3 2" />
            <text
              x="40"
              y="46"
              textAnchor="middle"
              fill="#DC2626"
              fontFamily="Bangers, sans-serif"
              fontSize="19"
              letterSpacing="1.6"
            >
              CARNAGE!
            </text>
          </g>
        </svg>
      );

    case 'stamp_no_eraser':
      return (
        <svg {...common}>
          <g transform="rotate(8 40 40)">
            <circle cx="40" cy="40" r="30" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="3.2" />
            <circle cx="40" cy="40" r="25" stroke="#1D4ED8" strokeWidth="1.4" strokeDasharray="3 2" />
            <text
              x="40"
              y="36"
              textAnchor="middle"
              fill="#1D4ED8"
              fontFamily="Bangers, sans-serif"
              fontSize="16"
              letterSpacing="1"
            >
              ZERO
            </text>
            <text
              x="40"
              y="52"
              textAnchor="middle"
              fill="#1D4ED8"
              fontFamily="Bangers, sans-serif"
              fontSize="16"
              letterSpacing="1"
            >
              GOMME
            </text>
          </g>
        </svg>
      );

    case 'manga_sweat':
      return (
        <svg {...common}>
          <path
            d="M40 8C40 8 61 36 61 50C61 62 51.6 71 40 71C28.4 71 19 62 19 50C19 36 40 8 40 8Z"
            fill="#38BDF8"
            stroke="#FFFFFF"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path
            d="M40 10C40 10 59 36.5 59 50C59 61 50.5 69 40 69C29.5 69 21 61 21 50C21 36.5 40 10 40 10Z"
            fill="#7DD3FC"
            stroke="#0F172A"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M32 45C31 51 33 57 38 60"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'manga_anger':
      return (
        <svg {...common}>
          <g stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 32C28 32 32 28 32 18" />
            <path d="M62 32C52 32 48 28 48 18" />
            <path d="M18 48C28 48 32 52 32 62" />
            <path d="M62 48C52 48 48 52 48 62" />
          </g>
          <g stroke="#DC2626" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 32C28 32 32 28 32 18" />
            <path d="M62 32C52 32 48 28 48 18" />
            <path d="M18 48C28 48 32 52 32 62" />
            <path d="M62 48C52 48 48 52 48 62" />
          </g>
        </svg>
      );

    case 'manga_spark':
      return (
        <svg {...common}>
          <path
            d="M40 4L46 31L74 40L46 49L40 76L34 49L6 40L34 31L40 4Z"
            fill="#18181B"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M40 8L45 32L70 40L45 48L40 72L35 48L10 40L35 32L40 8Z"
            fill="#FFFFFF"
            stroke="#09090B"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="40" r="6" fill="#09090B" />
        </svg>
      );

    case 'manga_shock':
      return (
        <svg {...common}>
          <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 26L28 18L24 34L38 25" />
            <path d="M44 16L58 10L53 26L68 19" />
            <path d="M22 58L38 46L35 63L54 50L52 67L68 56" />
          </g>
          <g stroke="#09090B" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 26L28 18L24 34L38 25" />
            <path d="M44 16L58 10L53 26L68 19" />
            <path d="M22 58L38 46L35 63L54 50L52 67L68 56" />
          </g>
        </svg>
      );

    case 'sfx_bam':
      return (
        <svg {...common}>
          <g transform="rotate(-8 40 40)">
            <polygon
              points="40,6 52,18 70,12 63,31 76,43 59,51 64,69 46,61 36,74 30,57 12,62 20,45 6,34 23,27 21,10 36,19"
              fill="#F43F5E"
              stroke="#FFFFFF"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <polygon
              points="40,8 51,19 68,14 61,31 74,42 58,50 62,66 46,59 36,71 31,55 15,60 22,44 9,34 24,28 23,12 36,20"
              fill="#F43F5E"
              stroke="#09090B"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <text
              x="41"
              y="49"
              textAnchor="middle"
              fill="#FEF08A"
              stroke="#09090B"
              strokeWidth="1.5"
              fontFamily="Bangers, sans-serif"
              fontSize="26"
              letterSpacing="1.6"
            >
              BAM!
            </text>
          </g>
        </svg>
      );

    case 'sfx_whoosh':
      return (
        <svg {...common}>
          <g transform="rotate(-10 40 40)">
            <path d="M8 28H64M14 40H72M8 52H58" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
            <text
              x="41"
              y="48"
              textAnchor="middle"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth="4"
              paintOrder="stroke"
              fontFamily="Bangers, sans-serif"
              fontSize="21"
              letterSpacing="1.2"
            >
              WHOOSH!
            </text>
          </g>
        </svg>
      );

    case 'sfx_zap':
      return (
        <svg {...common}>
          <polygon
            points="10,28 38,14 35,28 70,22 45,46 66,54 22,68 30,48 8,44"
            fill="#FACC15"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon
            points="12,28 38,16 35,29 68,23 44,46 63,54 24,66 31,47 10,43"
            fill="#FDE047"
            stroke="#09090B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <text
            x="40"
            y="47"
            textAnchor="middle"
            fill="#1D4ED8"
            stroke="#09090B"
            strokeWidth="1.2"
            fontFamily="Bangers, sans-serif"
            fontSize="23"
            letterSpacing="1.6"
          >
            ZAP!
          </text>
        </svg>
      );

    case 'sfx_crack':
      return (
        <svg {...common}>
          <path
            d="M16 14L35 32L24 41L46 53L38 69L64 46L50 38L66 20L42 26L30 9L16 14Z"
            fill="#FFFFFF"
            stroke="#09090B"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <text
            x="41"
            y="47"
            textAnchor="middle"
            fill="#09090B"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            paintOrder="stroke"
            fontFamily="Bangers, sans-serif"
            fontSize="23"
            letterSpacing="1.4"
          >
            KRAK!
          </text>
        </svg>
      );

    case 'speech_exclamation':
      return (
        <svg {...common}>
          <polygon
            points="40,7 48,17 62,12 60,26 73,34 61,44 67,58 52,55 43,66 33,57 20,71 23,54 9,49 18,37 9,24 23,23 26,10 37,17"
            fill="#FFFFFF"
            stroke="#09090B"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <text
            x="40"
            y="49"
            textAnchor="middle"
            fill="#DC2626"
            fontFamily="Bangers, sans-serif"
            fontSize="30"
            letterSpacing="1.5"
          >
            ?!
          </text>
        </svg>
      );

    case 'ribbon_banner':
      return (
        <svg {...common}>
          <g transform="rotate(-6 40 40)">
            <path
              d="M8 26H72L64 40L72 54H8L16 40L8 26Z"
              fill="#2563EB"
              stroke="#FFFFFF"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path
              d="M10 28H70L63 40L70 52H10L17 40L10 28Z"
              fill="#3B82F6"
              stroke="#0F172A"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <text
              x="40"
              y="45"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Bangers, sans-serif"
              fontSize="16"
              letterSpacing="1.8"
            >
              STAR
            </text>
          </g>
        </svg>
      );

    case 'tape_corner_deco':
      return (
        <svg {...common}>
          <g transform="rotate(-35 40 40)">
            <rect x="12" y="31" width="56" height="18" rx="2" fill="#FDE68A" fillOpacity="0.88" stroke="#D97706" strokeWidth="1.6" />
          </g>
          <g transform="rotate(35 40 40)">
            <rect x="12" y="31" width="56" height="18" rx="2" fill="#93C5FD" fillOpacity="0.82" stroke="#2563EB" strokeWidth="1.6" />
          </g>
        </svg>
      );

    case 'star_manga':
      return (
        <svg {...common}>
          <path
            d="M12 62C22 50 32 42 42 36"
            stroke="#09090B"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="4 4"
          />
          <path
            d="M46 10L53 27L71 29L57 41L61 59L46 50L31 59L35 41L21 29L39 27L46 10Z"
            fill="#F472B6"
            stroke="#FFFFFF"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <path
            d="M46 12L52.5 28L69 29.5L56 41L59.5 57L46 48.5L32.5 57L36 41L23 29.5L39.5 28L46 12Z"
            fill="#F9A8D4"
            stroke="#09090B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

interface BookSpreadEffectOverlayProps {
  fx?: BookSpreadEffect;
  darkPaper?: boolean;
}

export const BookSpreadEffectOverlay: React.FC<BookSpreadEffectOverlayProps> = ({
  fx,
  darkPaper = false,
}) => {
  if (!fx || fx === 'none') return null;

  const inkStroke = darkPaper ? 'rgba(255,255,255,0.22)' : 'rgba(24,24,27,0.16)';
  const inkStrong = darkPaper ? 'rgba(255,255,255,0.34)' : 'rgba(24,24,27,0.26)';

  if (fx === 'manga_speedlines') {
    const rays = Array.from({ length: 48 }, (_, i) => {
      const angle = (i / 48) * Math.PI * 2;
      const innerR = 34 + (i % 4) * 5;
      const outerR = 78;
      const x1 = 50 + Math.cos(angle) * innerR;
      const y1 = 50 + Math.sin(angle) * innerR;
      const x2 = 50 + Math.cos(angle) * outerR;
      const y2 = 50 + Math.sin(angle) * outerR;
      const sw = i % 3 === 0 ? 0.55 : 0.25;
      return { x1, y1, x2, y2, sw };
    });
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-[1]"
      >
        {rays.map((r, i) => (
          <line
            key={i}
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            stroke={i % 3 === 0 ? inkStrong : inkStroke}
            strokeWidth={r.sw}
          />
        ))}
      </svg>
    );
  }

  if (fx === 'manga_focus_burst') {
    const wedges = Array.from({ length: 32 }, (_, i) => {
      const a1 = (i / 32) * Math.PI * 2;
      const a2 = a1 + 0.032 + (i % 3) * 0.015;
      const innerR = 30 + (i % 5) * 4;
      const outerR = 82;
      const px1 = 50 + Math.cos((a1 + a2) / 2) * innerR;
      const py1 = 50 + Math.sin((a1 + a2) / 2) * innerR;
      const px2 = 50 + Math.cos(a1) * outerR;
      const py2 = 50 + Math.sin(a1) * outerR;
      const px3 = 50 + Math.cos(a2) * outerR;
      const py3 = 50 + Math.sin(a2) * outerR;
      return `${px1},${py1} ${px2},${py2} ${px3},${py3}`;
    });
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-[1]"
      >
        {wedges.map((pts, i) => (
          <polygon key={i} points={pts} fill={i % 2 === 0 ? inkStrong : inkStroke} />
        ))}
      </svg>
    );
  }

  if (fx === 'comic_halftone') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] overflow-hidden"
      >
        <div
          className="absolute -top-6 -left-6 w-52 h-52 opacity-40"
          style={{
            backgroundImage: `radial-gradient(${darkPaper ? '#38bdf8' : '#2563eb'} 2.2px, transparent 2.2px)`,
            backgroundSize: '10px 10px',
            maskImage: 'radial-gradient(circle at top left, black 10%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(circle at top left, black 10%, transparent 72%)',
          }}
        />
        <div
          className="absolute -bottom-6 -right-6 w-56 h-56 opacity-40"
          style={{
            backgroundImage: `radial-gradient(${darkPaper ? '#fb7185' : '#e11d48'} 2.2px, transparent 2.2px)`,
            backgroundSize: '10px 10px',
            maskImage: 'radial-gradient(circle at bottom right, black 10%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(circle at bottom right, black 10%, transparent 72%)',
          }}
        />
        <div
          className="absolute top-0 right-0 w-44 h-44 opacity-30"
          style={{
            backgroundImage: `radial-gradient(${darkPaper ? '#facc15' : '#d97706'} 2px, transparent 2px)`,
            backgroundSize: '9px 9px',
            maskImage: 'radial-gradient(circle at top right, black 5%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(circle at top right, black 5%, transparent 70%)',
          }}
        />
      </div>
    );
  }

  if (fx === 'manga_diagonal_slash') {
    const lines = [8, 13, 18, 26, 33, 68, 75, 81, 86, 92];
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-[1]"
      >
        {lines.map((pos, idx) => (
          <line
            key={idx}
            x1={pos - 18}
            y1={0}
            x2={pos + 18}
            y2={100}
            stroke={idx % 2 === 0 ? inkStrong : inkStroke}
            strokeWidth={idx % 3 === 0 ? 0.65 : 0.25}
          />
        ))}
      </svg>
    );
  }

  if (fx === 'sparkle_shoujo') {
    const stars = [
      { x: 9, y: 14, s: 1.2 },
      { x: 90, y: 16, s: 1.4 },
      { x: 14, y: 84, s: 1.1 },
      { x: 88, y: 82, s: 1.3 },
      { x: 48, y: 10, s: 0.9 },
      { x: 52, y: 90, s: 1.0 },
      { x: 6, y: 50, s: 0.9 },
      { x: 94, y: 48, s: 0.9 },
    ];
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-[1]"
      >
        {stars.map((st, idx) => (
          <g
            key={idx}
            transform={`translate(${st.x} ${st.y}) scale(${st.s * 0.48})`}
            fill={darkPaper ? 'rgba(253, 224, 71, 0.52)' : 'rgba(245, 158, 11, 0.42)'}
          >
            <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" />
          </g>
        ))}
      </svg>
    );
  }

  return null;
};
