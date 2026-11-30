import { HudSnapshot, LevelDefinition, PlayerProfile } from '../../types/game';
import { ParticlePool, ShakeController } from '../../utils/particles';

export interface InputState {
  heldKeys: Set<string>;
  justPressedKeys: Set<string>;
  pointerDown: boolean;
  pointerJustPressed: boolean;
  pointerJustReleased: boolean;
  pointerX: number; // Logical arena coordinates (0..width)
  pointerY: number; // Logical arena coordinates (0..height)
  pointerPrevX: number;
  pointerPrevY: number;
  swipeDx: number;
  swipeDy: number;
  swipeDir: 'left' | 'right' | 'up' | 'down' | null;
  actionButtonJustPressed: boolean;
  actionButtonHeld: boolean;
  virtualMoveX: number; // -1..1 from mobile buttons
  virtualMoveY: number; // -1..1 from mobile buttons
}

export interface MiniGameCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onWin: (score: number) => void;
  onLose: (score: number, detail: string) => void;
  onCameoTrigger?: (role: 'enemy' | 'ally', quote?: string) => void;
}

export interface MiniGameContext {
  width: number;
  height: number;
  level: LevelDefinition;
  profile: PlayerProfile;
  particles: ParticlePool;
  shake: ShakeController;
  hitstop: (duration: number) => void;
  callbacks: MiniGameCallbacks;
}

export interface MiniGameInstance {
  update: (dt: number, input: InputState, ctx: MiniGameContext) => void;
  render: (canvasCtx: CanvasRenderingContext2D, ctx: MiniGameContext) => void;
}
