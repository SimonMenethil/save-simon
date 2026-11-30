import {
  BadgeIconId,
  FrameStyleId,
  GameSaveData,
  PlayerProfile,
} from '../types/game';

export const STORAGE_KEY = 'simon_rescue_quest_save_v1';

export const PRESET_AVATARS = [
  { id: 'crown_girl', label: 'Принцесса', bg: '#b86b8d' },
  { id: 'fox_spirit', label: 'Лисичка', bg: '#d97b2c' },
  { id: 'moon_cat', label: 'Лунная кошка', bg: '#8a6b9e' },
  { id: 'star_knight', label: 'Рыцарь света', bg: '#4e8a66' },
  { id: 'rose_mage', label: 'Алая чародейка', bg: '#cf536a' },
  { id: 'dragon_heart', label: 'Хранительница', bg: '#d96b38' },
];

export const FRAME_STYLES: Record<
  FrameStyleId,
  { name: string; border: string; glow: string; ringHex: string }
> = {
  gold: {
    name: 'Золото короны',
    border: 'border-amber-400',
    glow: 'shadow-amber-500/40',
    ringHex: '#fbbf24',
  },
  royal: {
    name: 'Аметист',
    border: 'border-rose-300',
    glow: 'shadow-rose-400/40',
    ringHex: '#fda4af',
  },
  emerald: {
    name: 'Шалфей леса',
    border: 'border-emerald-300',
    glow: 'shadow-emerald-400/40',
    ringHex: '#6ee7b7',
  },
  crimson: {
    name: 'Пламя сердца',
    border: 'border-rose-400',
    glow: 'shadow-rose-500/40',
    ringHex: '#fb7185',
  },
  starlight: {
    name: 'Персиковый свет',
    border: 'border-orange-300',
    glow: 'shadow-orange-400/40',
    ringHex: '#fdba74',
  },
  obsidian: {
    name: 'Жемчуг',
    border: 'border-amber-100',
    glow: 'shadow-amber-200/30',
    ringHex: '#fef3c7',
  },
};

export const CARD_COLORS = [
  { id: '#593334', name: 'Тёплое какао' },
  { id: '#733b45', name: 'Чайная роза' },
  { id: '#6e492c', name: 'Карамельный мёд' },
  { id: '#3f5946', name: 'Тёплый шалфей' },
  { id: '#5e3c4d', name: 'Сливовый джем' },
];

export const BADGE_ICON_IDS: BadgeIconId[] = [
  'heart',
  'lightning',
  'flame',
  'sparkles',
  'shield',
  'sword',
  'blossom',
  'trophy',
];

export const PLAYER_TITLES = [
  'Спасительница Симона',
  'Искательница рун',
  'Покорительница башен',
  'Гроза Мыши',
  'Королева арены',
  'Хранительница сердца',
];

export function createDefaultSaveData(): GameSaveData {
  return {
    introCompleted: false,
    profileOnboarded: false,
    unlockedLevel: 1,
    simonRescued: false,
    muted: false,
    profile: {
      nickname: 'Героиня',
      avatarId: 'crown_girl',
      customAvatarDataUrl: null,
      frameStyle: 'gold',
      cardColor: '#593334',
      badgeEmoji: 'heart',
      title: 'Спасительница Симона',
    },
    levels: {},
    stats: {
      totalWins: 0,
      totalLosses: 0,
      totalPlayTimeSec: 0,
      currentStreak: 0,
      bestStreak: 0,
    },
  };
}

export function loadSaveData(): GameSaveData {
  const fallback = createDefaultSaveData();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GameSaveData>;
    const mergedProfile = {
      ...fallback.profile,
      ...(parsed.profile ?? {}),
    };
    const validCardColors = new Set(CARD_COLORS.map((c) => c.id));
    if (!validCardColors.has(mergedProfile.cardColor)) {
      mergedProfile.cardColor = fallback.profile.cardColor;
    }
    return {
      ...fallback,
      ...parsed,
      unlockedLevel: Math.max(1, Math.min(20, parsed.unlockedLevel ?? 1)),
      profile: mergedProfile,
      levels: parsed.levels ?? {},
      stats: {
        ...fallback.stats,
        ...(parsed.stats ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function persistSaveData(data: GameSaveData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function applyLevelWin(
  data: GameSaveData,
  levelId: number,
  score: number,
  durationSec = 0
): GameSaveData {
  const prev = data.levels[levelId];
  const nextUnlocked = Math.min(20, Math.max(data.unlockedLevel, levelId + 1));
  const nextStreak = (data.stats?.currentStreak ?? 0) + 1;
  const bestTimeSec =
    durationSec > 0
      ? prev?.bestTimeSec
        ? Math.min(prev.bestTimeSec, Math.round(durationSec))
        : Math.round(durationSec)
      : prev?.bestTimeSec;

  const updated: GameSaveData = {
    ...data,
    unlockedLevel: nextUnlocked,
    simonRescued: data.simonRescued || levelId === 20,
    levels: {
      ...data.levels,
      [levelId]: {
        completed: true,
        bestScore: Math.max(prev?.bestScore ?? 0, Math.round(score)),
        stars: 3,
        attempts: (prev?.attempts ?? 0) + 1,
        bestTimeSec,
      },
    },
    stats: {
      totalWins: (data.stats?.totalWins ?? 0) + 1,
      totalLosses: data.stats?.totalLosses ?? 0,
      totalPlayTimeSec:
        (data.stats?.totalPlayTimeSec ?? 0) + Math.max(0, Math.round(durationSec)),
      currentStreak: nextStreak,
      bestStreak: Math.max(data.stats?.bestStreak ?? 0, nextStreak),
    },
  };
  return updated;
}

export function applyLevelAttempt(
  data: GameSaveData,
  levelId: number,
  score: number,
  durationSec = 0
): GameSaveData {
  const prev = data.levels[levelId];
  return {
    ...data,
    levels: {
      ...data.levels,
      [levelId]: {
        completed: prev?.completed ?? false,
        bestScore: Math.max(prev?.bestScore ?? 0, Math.round(score)),
        stars: prev?.stars ?? 0,
        attempts: (prev?.attempts ?? 0) + 1,
        bestTimeSec: prev?.bestTimeSec,
      },
    },
    stats: {
      totalWins: data.stats?.totalWins ?? 0,
      totalLosses: (data.stats?.totalLosses ?? 0) + 1,
      totalPlayTimeSec:
        (data.stats?.totalPlayTimeSec ?? 0) + Math.max(0, Math.round(durationSec)),
      currentStreak: 0,
      bestStreak: data.stats?.bestStreak ?? 0,
    },
  };
}

export function updatePlayerProfile(
  data: GameSaveData,
  patch: Partial<PlayerProfile>
): GameSaveData {
  return {
    ...data,
    profile: {
      ...data.profile,
      ...patch,
    },
  };
}
