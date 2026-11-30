import React from 'react';
import { BadgeIconId } from '../types/game';

interface IconProps {
  size?: number;
  className?: string;
}

export const PresetAvatarSvg: React.FC<{ id: string } & IconProps> = ({
  id,
  size = 28,
  className = '',
}) => {
  switch (id) {
    case 'fox_spirit':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          {/* Ears */}
          <path d="M12 30 L16 8 L29 21 Z" fill="#ea580c" stroke="#fed7aa" strokeWidth="2" strokeLinejoin="round" />
          <path d="M52 30 L48 8 L35 21 Z" fill="#ea580c" stroke="#fed7aa" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 25 L18 13 L26 21 Z" fill="#fde68a" />
          <path d="M48 25 L46 13 L38 21 Z" fill="#fde68a" />
          {/* Head */}
          <ellipse cx="32" cy="36" rx="20" ry="17" fill="#fb923c" stroke="#ffedd5" strokeWidth="2" />
          {/* Cream cheeks */}
          <path d="M13 38 Q22 33 32 45 Q42 33 51 38 Q48 52 32 53 Q16 52 13 38 Z" fill="#fff7ed" />
          {/* Eyes & blush */}
          <circle cx="24" cy="35" r="2.8" fill="#1e1b4b" />
          <circle cx="40" cy="35" r="2.8" fill="#1e1b4b" />
          <circle cx="23" cy="34" r="1" fill="#ffffff" />
          <circle cx="39" cy="34" r="1" fill="#ffffff" />
          <ellipse cx="19" cy="40" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.55" />
          <ellipse cx="45" cy="40" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.55" />
          {/* Cute nose */}
          <ellipse cx="32" cy="42" rx="3" ry="2.2" fill="#1e1b4b" />
          <path d="M29 46 Q32 49 35 46" fill="none" stroke="#9a3412" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'moon_cat':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          {/* Ears */}
          <path d="M14 29 L16 10 L30 22 Z" fill="#6366f1" stroke="#e0e7ff" strokeWidth="2" strokeLinejoin="round" />
          <path d="M50 29 L48 10 L34 22 Z" fill="#6366f1" stroke="#e0e7ff" strokeWidth="2" strokeLinejoin="round" />
          <path d="M18 25 L19 14 L27 21 Z" fill="#f9a8d4" />
          <path d="M46 25 L45 14 L37 21 Z" fill="#f9a8d4" />
          {/* Head */}
          <ellipse cx="32" cy="37" rx="19" ry="16" fill="#818cf8" stroke="#e0e7ff" strokeWidth="2" />
          {/* Crescent moon */}
          <path d="M35 24 A5 5 0 1 0 35 32 A3.7 3.7 0 1 1 35 24 Z" fill="#fde047" />
          {/* Eyes & blush */}
          <circle cx="24" cy="37" r="3" fill="#0f172a" />
          <circle cx="40" cy="37" r="3" fill="#0f172a" />
          <circle cx="23" cy="35.8" r="1.1" fill="#ffffff" />
          <circle cx="39" cy="35.8" r="1.1" fill="#ffffff" />
          <ellipse cx="19" cy="42" rx="3" ry="1.8" fill="#f472b6" opacity="0.6" />
          <ellipse cx="45" cy="42" rx="3" ry="1.8" fill="#f472b6" opacity="0.6" />
          {/* Whiskers & smile */}
          <path d="M30 43 L32 45 L34 43" fill="none" stroke="#312e81" strokeWidth="2" strokeLinecap="round" />
          <path d="M10 37 L18 39 M10 42 L18 42 M54 37 L46 39 M54 42 L46 42" stroke="#e0e7ff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'star_knight':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          {/* Shield */}
          <path
            d="M32 10 L50 17 V32 C50 44 41 52 32 56 C23 52 14 44 14 32 V17 Z"
            fill="#10b981"
            stroke="#d1fae5"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 15 L45 20 V32 C45 41 38 47 32 50 C26 47 19 41 19 32 V20 Z"
            fill="#047857"
          />
          {/* Golden Star */}
          <path
            d="M32 21 L35.2 28.2 L43 29 L37.1 34.3 L38.8 42 L32 37.9 L25.2 42 L26.9 34.3 L21 29 L28.8 28.2 Z"
            fill="#fde047"
            stroke="#fef9c3"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'rose_mage':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          {/* Stem & leaves */}
          <path d="M32 36 V55" stroke="#4ade80" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 47 C24 46 20 40 22 36 C27 36 31 41 32 47 Z" fill="#22c55e" />
          <path d="M32 49 C40 48 44 42 42 38 C37 38 33 43 32 49 Z" fill="#4ade80" />
          {/* Rose bloom */}
          <circle cx="32" cy="25" r="15" fill="#e11d48" stroke="#fecdd3" strokeWidth="2" />
          <path d="M22 23 C25 14 39 14 42 23 C39 32 25 32 22 23 Z" fill="#fb7185" />
          <path d="M26 22 C28 17 36 17 38 22 C36 27 28 27 26 22 Z" fill="#fda4af" />
          <circle cx="32" cy="22" r="3" fill="#fff1f2" />
          {/* Sparkle dots */}
          <circle cx="15" cy="17" r="2" fill="#fde047" />
          <circle cx="49" cy="19" r="2" fill="#fde047" />
        </svg>
      );

    case 'dragon_heart':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          {/* Horns */}
          <path d="M20 22 L14 10 L26 17 Z" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M44 22 L50 10 L38 17 Z" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Cute chibi dragon head */}
          <ellipse cx="32" cy="34" rx="19" ry="17" fill="#22d3ee" stroke="#cffafe" strokeWidth="2" />
          <ellipse cx="32" cy="42" rx="13" ry="8" fill="#a5f3fc" />
          {/* Eyes & blush */}
          <circle cx="24" cy="31" r="3" fill="#0f172a" />
          <circle cx="40" cy="31" r="3" fill="#0f172a" />
          <circle cx="23" cy="29.8" r="1.1" fill="#ffffff" />
          <circle cx="39" cy="29.8" r="1.1" fill="#ffffff" />
          <ellipse cx="18" cy="36" rx="3" ry="1.6" fill="#fb7185" opacity="0.6" />
          <ellipse cx="46" cy="36" rx="3" ry="1.6" fill="#fb7185" opacity="0.6" />
          {/* Tiny nostrils & smile */}
          <circle cx="29" cy="39" r="1.2" fill="#0e7490" />
          <circle cx="35" cy="39" r="1.2" fill="#0e7490" />
          <path d="M27 44 Q32 48 37 44" fill="none" stroke="#0e7490" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'crown_girl':
    default:
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          {/* Crown */}
          <path
            d="M12 46 L10 22 L23 32 L32 15 L41 32 L54 22 L52 46 Z"
            fill="#fbbf24"
            stroke="#fef3c7"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="13" y="45" width="38" height="7" rx="3.5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.5" />
          {/* Gems */}
          <circle cx="32" cy="34" r="4" fill="#fb7185" stroke="#ffe4e6" strokeWidth="1.2" />
          <circle cx="20" cy="38" r="2.6" fill="#38bdf8" />
          <circle cx="44" cy="38" r="2.6" fill="#38bdf8" />
          <circle cx="32" cy="14" r="2.8" fill="#fef08a" />
          <circle cx="10" cy="21" r="2.2" fill="#fef08a" />
          <circle cx="54" cy="21" r="2.2" fill="#fef08a" />
        </svg>
      );
  }
};

export function normalizeBadgeId(raw: string): BadgeIconId {
  const legacyMap: Record<string, BadgeIconId> = {
    '❤️': 'heart',
    '⚡': 'lightning',
    '🔥': 'flame',
    '✨': 'sparkles',
    '🛡️': 'shield',
    '🗡️': 'sword',
    '🌸': 'blossom',
    '🏆': 'trophy',
  };
  if (legacyMap[raw]) return legacyMap[raw];
  const valid: BadgeIconId[] = [
    'heart',
    'lightning',
    'flame',
    'sparkles',
    'shield',
    'sword',
    'blossom',
    'trophy',
  ];
  return valid.includes(raw as BadgeIconId) ? (raw as BadgeIconId) : 'heart';
}

export const BadgeSvg: React.FC<{ id: string } & IconProps> = ({
  id,
  size = 18,
  className = '',
}) => {
  const badge = normalizeBadgeId(id);
  switch (badge) {
    case 'lightning':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M13 2 L4 14 H11 L10 22 L20 10 H13 Z" fill="#fde047" stroke="#f59e0b" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'flame':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M12 2 C15 6 19 9 19 14 A7 7 0 1 1 5 14 C5 10 8 7 10 5 C10 8 12 9 12 2 Z" fill="#fb923c" stroke="#fef3c7" strokeWidth="1.2" />
          <path d="M12 11 C14 13 15 15 15 17 A3 3 0 1 1 9 17 C9 15 10 13 12 11 Z" fill="#fde047" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z" fill="#fde047" />
          <circle cx="19" cy="5" r="2" fill="#f9a8d4" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M12 3 L19 6 V12 C19 16.5 15.8 19.8 12 21 C8.2 19.8 5 16.5 5 12 V6 Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.4" />
        </svg>
      );
    case 'sword':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M19 3 L21 5 L11 15 L9 13 Z" fill="#e2e8f0" />
          <path d="M7 11 L13 17 M6 18 L9 15" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'blossom':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <circle cx="12" cy="6.5" r="3.5" fill="#f9a8d4" />
          <circle cx="17.2" cy="10.2" r="3.5" fill="#f9a8d4" />
          <circle cx="15.2" cy="16.2" r="3.5" fill="#f9a8d4" />
          <circle cx="8.8" cy="16.2" r="3.5" fill="#f9a8d4" />
          <circle cx="6.8" cy="10.2" r="3.5" fill="#f9a8d4" />
          <circle cx="12" cy="12" r="3" fill="#fde047" />
        </svg>
      );
    case 'trophy':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M7 4 H17 V10 C17 13 14.8 15 12 15 C9.2 15 7 13 7 10 Z" fill="#fbbf24" />
          <path d="M7 6 H4 V9 C4 10.5 5.3 11.5 7 11.5 M17 6 H20 V9 C20 10.5 18.7 11.5 17 11.5" fill="none" stroke="#f59e0b" strokeWidth="1.8" />
          <path d="M12 15 V19 M8 19 H16" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'heart':
    default:
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path
            d="M12 20.5 C12 20.5 4 15.2 4 9.2 C4 6.5 6.2 4.5 8.8 4.5 C10.4 4.5 11.5 5.4 12 6.4 C12.5 5.4 13.6 4.5 15.2 4.5 C17.8 4.5 20 6.5 20 9.2 C20 15.2 12 20.5 12 20.5 Z"
            fill="#fb7185"
            stroke="#ffe4e6"
            strokeWidth="1.2"
          />
        </svg>
      );
  }
};
