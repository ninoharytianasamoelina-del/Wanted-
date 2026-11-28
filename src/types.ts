export type ModuleId = 'calculator' | 'vert-dead' | 'x3-minimum' | 'analyse-rose';

export type AppRoute = 'home' | 'modules' | 'history' | 'safe-mode' | 'settings' | 'admin' | ModuleId;

export interface CalculatorResult {
  hex: string;
  decimal: number;
  previousMultiplier: number | null;
  referenceTime: string;
  candidateTime: string;
  x: number;
  c: number;
  z: number;
  baseSafe: number;
  safe: number;
  moyenne: number;
  risque: number;
  adjustedByHistory: boolean;
  savedCountUsed: number;
  candidateOffsetSeconds: number;
  candidateMinutes?: number;
  candidateSeconds?: number;
}

export interface CalculatorRecord extends CalculatorResult {
  id: string;
  createdAt: string;
}

export interface VertDeadResult {
  multiplier: number;
  startTimeCompact: string;
  startTimeFormatted: string;
  result1Time: string;
  result1: {
    safe: number;
    moyenne: number;
    risque: number;
  };
  result2Time: string;
  result2: {
    x5: string;
    x10: string;
    x20: string;
    x50: string;
  };
}

export interface VertDeadRecord extends VertDeadResult {
  id: string;
  createdAt: string;
}

export interface X3MinimumResult {
  initialMultiplier: number;
  startTime: string;
  timeN1: string;
  timeN2: string;
  n1: {
    x3: string;
    x5: string;
  };
  n2: {
    x3: string;
    x10: string;
  };
}

export interface X3MinimumRecord extends X3MinimumResult {
  id: string;
  createdAt: string;
}

export type RoseSlotColor = 'blue' | 'yellow' | 'green';

export interface AnalyseRoseSlot {
  label: 'T1' | 'T2' | 'T3' | 'T4';
  color: RoseSlotColor;
  time: string;
  second: number;
  safe: number;
  risque: number;
  safeFormulaText: string;
  risqueFormulaText: string;
}

export interface AnalyseRoseResult {
  multiplier: number;
  startTimeHHMM: string;
  clickTimeFormatted: string;
  M: number;
  H: number;
  N: number;
  S: number;
  Q: number;
  slots: [AnalyseRoseSlot, AnalyseRoseSlot, AnalyseRoseSlot, AnalyseRoseSlot];
}

export interface AnalyseRoseRecord extends AnalyseRoseResult {
  id: string;
  createdAt: string;
}

export type UiScaleOption = 0.9 | 1 | 1.1 | 1.2;
export type GlowIntensity = 'subtle' | 'normal' | 'intense';

export interface AppSettings {
  uiScale: UiScaleOption;
  glowIntensity: GlowIntensity;
  notificationsEnabled: boolean;
  safeModeActive: boolean;
  floatingBubbleEnabled: boolean;
  lastRefreshedAt: string;
}

export type AccessRequestStatus = 'pending' | 'approved' | 'rejected' | 'revoked';

export interface AccessRequestItem {
  id: string;
  fullName: string;
  contact: string;
  note: string;
  status: AccessRequestStatus;
  createdAt: string;
  updatedAt: string;
  reviewedAt: string | null;
}

export interface AuthSessionState {
  authenticated: boolean;
  role: 'admin' | 'user' | null;
  fullName: string | null;
  adminConfigured: boolean;
  requiresClaim: boolean;
}

export interface PublishedVersionInfo {
  name: string;
  version: string;
  buildId: string;
  publishedAt: string;
  modules: string[];
  releaseNotes: string;
}
