export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type DifficultyMode = 'standard' | 'hardcore';

export type DishId = 'noodles' | 'padthai' | 'mango' | 'tea';

export interface DishModifiers {
  noGarnish: boolean;
  extraTopping: boolean;
}

export interface DishDefinition {
  id: DishId;
  nameTh: string;
  shortNameTh: string;
  hotkey: string;
  prepTime: number;
  basePrice: number;
  baseScore: number;
  stockNameTh: string;
  maxStock: number;
  initialStock: number;
  noGarnishLabel: string;
  extraToppingLabel: string;
  accentColor: string;
  plateColor: string;
  cultureTitle: string;
  cultureOrigin: string;
  cultureFact: string;
}

export interface TrayItem {
  id: string;
  dishId: DishId;
  modifiers: DishModifiers;
}

export interface CookingTask {
  dishId: DishId;
  modifiers: DishModifiers;
  elapsed: number;
  duration: number;
}

export type BankSide = 'left' | 'right';

export interface CustomerBoat {
  id: string;
  side: BankSide;
  x: number;
  y: number;
  speed: number;
  isVip: boolean;
  customerTitle: string;
  dishId: DishId;
  modifiers: DishModifiers;
  patience: number;
  maxPatience: number;
  bobPhase: number;
  boatHue: string;
  servedFlash: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color?: string;
}

export interface WaveHazard {
  phase: 'IDLE' | 'WARNING' | 'IMPACT_WINDOW';
  timer: number;
  maxTimer: number;
  boatY: number;
  boatDir: 1 | -1;
}

export interface StockMap {
  noodles: number;
  padthai: number;
  mango: number;
  tea: number;
}

export interface GameStats {
  score: number;
  earnings: number;
  hearts: number;
  maxHearts: number;
  combo: number;
  maxCombo: number;
  ordersServed: number;
  vipServed: number;
  ordersMissed: number;
  vipWrong: number;
  wavesSurvived: number;
  wavesSpilled: number;
  restockCount: number;
  rushHourReached: boolean;
  endReason: 'TIME_UP' | 'NO_HEARTS' | 'RUSH_FAIL';
  difficulty: DifficultyMode;
}

export interface HighScoreRecord {
  bestScore: number;
  bestEarnings: number;
  gamesPlayed: number;
}
