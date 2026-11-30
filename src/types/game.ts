export type AppPhase = 'intro' | 'map' | 'playing';
export type NavTab = 'map' | 'profile' | 'heroes';
export type PlayState = 'playing' | 'paused' | 'victory' | 'gameover';

export type FrameStyleId =
  | 'gold'
  | 'royal'
  | 'emerald'
  | 'crimson'
  | 'starlight'
  | 'obsidian';

export type BadgeIconId =
  | 'heart'
  | 'lightning'
  | 'flame'
  | 'sparkles'
  | 'shield'
  | 'sword'
  | 'blossom'
  | 'trophy';

export interface PlayerProfile {
  nickname: string;
  avatarId: string; // preset ID or 'custom'
  customAvatarDataUrl: string | null;
  frameStyle: FrameStyleId;
  cardColor: string;
  badgeEmoji: BadgeIconId | string;
  title: string;
}

export interface LevelProgress {
  completed: boolean;
  bestScore: number;
  stars: number;
  attempts: number;
  bestTimeSec?: number;
}

export interface GameStats {
  totalWins: number;
  totalLosses: number;
  totalPlayTimeSec: number;
  currentStreak: number;
  bestStreak: number;
}

export interface GameSaveData {
  introCompleted: boolean;
  profileOnboarded: boolean;
  unlockedLevel: number; // 1..20
  simonRescued: boolean;
  muted: boolean;
  profile: PlayerProfile;
  levels: Record<number, LevelProgress>;
  stats: GameStats;
}

export type CharacterRole = 'enemy' | 'ally' | 'simon';

export type CharacterId =
  | 'dionis'
  | 'muzhlan'
  | 'zeus'
  | 'polyana'
  | 'dezelings'
  | 'meff'
  | 'boss_mouse'
  | 'depro'
  | 'omlet'
  | 'benzi'
  | 'sahiko'
  | 'simon';

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  role: CharacterRole;
  subtitle: string;
  imageFile: string;
  accentColor: string;
  bgColor: string;
  hairColor: string;
  skinColor: string;
  unlockLevel: number; // level number at which character is encountered (20+boss for benzi/simon)
  bio: string;
  quotes: string[];
}

export interface LevelDefinition {
  id: number;
  title: string;
  subtitle: string;
  genre: string;
  goalText: string;
  controlsHint: string;
  accentColor: string;
  themeBg: string;
  npcId: CharacterId; // Dedicated single NPC with animated dialogue for this level
  enemyId: CharacterId;
  allyId: CharacterId | null;
}

export interface HudSnapshot {
  score: number;
  target: number;
  progressLabel: string;
  hp: number;
  maxHp: number;
  timerText?: string;
  combo?: number;
  bossHp?: number;
  bossMaxHp?: number;
  bossPhase?: number;
}
