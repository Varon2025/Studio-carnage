import React from 'react';
import {
  BookAspectRatio,
  BookFontStyle,
  BookImageFilter,
  BookInkColor,
  BookPaperTheme,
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
  { id: 'star_burst', label: 'Étoile', category: 'atelier' },
  { id: 'crown', label: 'Couronne', category: 'atelier' },
  { id: 'heart_doodle', label: 'Cœur croquis', category: 'atelier' },
  { id: 'lightning', label: 'Éclair', category: 'bd' },
  { id: 'pow_burst', label: 'POW!', category: 'bd' },
  { id: 'boom_burst', label: 'BOOM!', category: 'bd' },
  { id: 'woah_bubble', label: 'WOAH!', category: 'bd' },
  { id: 'top_badge', label: 'TOP!', category: 'tampon' },
  { id: 'pencil_tip', label: 'Crayon', category: 'atelier' },
  { id: 'paintbrush', label: 'Pinceau', category: 'atelier' },
  { id: 'trophy', label: 'Trophée', category: 'atelier' },
  { id: 'flame', label: 'Flamme', category: 'bd' },
  { id: 'paw_print', label: 'Patte', category: 'atelier' },
  { id: 'sparkle_trio', label: 'Éclats', category: 'atelier' },
  { id: 'stamp_carnage', label: 'Tampon Carnage', category: 'tampon' },
  { id: 'stamp_no_eraser', label: 'Tampon 0 Gomme', category: 'tampon' },
];

export const FONT_OPTIONS: { id: BookFontStyle; label: string; sample: string; className: string }[] = [
  { id: 'display', label: 'Atelier', sample: 'Super Héros', className: 'book-font-display' },
  { id: 'handwritten', label: 'Carnet', sample: 'Croquis du soir', className: 'book-font-handwritten' },
  { id: 'comic', label: 'BD / Comics', sample: 'CAPITAINE ZAP!', className: 'book-font-comic' },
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
  { id: 'cream', label: 'Crème', hint: 'Papier ivoire doux', swatchClass: 'bg-[#fdfaf2]' },
  { id: 'dot_grid', label: 'Points', hint: 'Carnet bullet', swatchClass: 'book-paper-dot' },
  { id: 'graph', label: 'Carreaux', hint: 'Cahier scolaire', swatchClass: 'book-paper-graph' },
  { id: 'kraft', label: 'Kraft', hint: 'Carton chaud', swatchClass: 'book-paper-kraft' },
  { id: 'charcoal', label: 'Ardoise', hint: 'Carnet noir', swatchClass: 'book-paper-charcoal' },
];

export const SPREAD_LAYOUT_OPTIONS: { id: BookSpreadLayout; label: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', hint: 'Équilibré' },
  { id: 'scrapbook', label: 'Scrapbook', hint: 'Décalé & vivant' },
  { id: 'hero_left', label: '1 Grand + Mini', hint: 'Dessin star à gauche' },
  { id: 'magazine', label: 'Magazine', hint: 'Mise en page éditoriale' },
  { id: 'grid', label: 'Grille nette', hint: 'Alignement propre' },
];

export const TEXT_BOX_STYLE_OPTIONS: { id: BookTextBoxStyle; label: string }[] = [
  { id: 'ribbon', label: 'Étiquette' },
  { id: 'postit', label: 'Post-it' },
  { id: 'speech_bubble', label: 'Bulle BD' },
  { id: 'comic_burst', label: 'Éclat BD' },
  { id: 'plain', label: 'Texte libre' },
];

export const ASPECT_RATIO_OPTIONS: { id: BookAspectRatio; label: string; className: string }[] = [
  { id: '4/3', label: '4:3 Paysage', className: 'aspect-[4/3]' },
  { id: '1/1', label: '1:1 Carré', className: 'aspect-square' },
  { id: '3/4', label: '3:4 Portrait', className: 'aspect-[3/4]' },
  { id: '16/9', label: '16:9 Cinéma', className: 'aspect-video' },
];

export const IMAGE_FILTER_OPTIONS: { id: BookImageFilter; label: string; cssFilter: string }[] = [
  { id: 'none', label: 'Original', cssFilter: 'none' },
  { id: 'crisp_ink', label: 'Encre nette', cssFilter: 'contrast(1.16) saturate(1.08) brightness(1.03)' },
  { id: 'warm_paper', label: 'Papier chaud', cssFilter: 'sepia(0.16) saturate(1.08) brightness(1.02)' },
  { id: 'vintage', label: 'Vintage', cssFilter: 'sepia(0.32) contrast(0.96) brightness(0.98)' },
  { id: 'bw_ink', label: 'Noir & Blanc', cssFilter: 'grayscale(1) contrast(1.22) brightness(1.04)' },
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
  }
};
