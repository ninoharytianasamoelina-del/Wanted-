import {
  AnalyseRoseRecord,
  AppSettings,
  CalculatorRecord,
  VertDeadRecord,
  X3MinimumRecord,
} from '../types';

const STORAGE_KEYS = {
  calculator: 'nino_aio_calculator_v1',
  vertDead: 'nino_aio_vert_dead_v1',
  x3Minimum: 'nino_aio_x3_minimum_v1',
  analyseRose: 'nino_aio_analyse_rose_v1',
  settings: 'nino_aio_settings_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  uiScale: 1,
  glowIntensity: 'normal',
  notificationsEnabled: false,
  safeModeActive: false,
  floatingBubbleEnabled: true,
  lastRefreshedAt: new Date().toISOString(),
};

function safeReadArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function safeWrite<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadCalculatorHistory(): CalculatorRecord[] {
  return safeReadArray<CalculatorRecord>(STORAGE_KEYS.calculator);
}

export function saveCalculatorHistory(items: CalculatorRecord[]): void {
  safeWrite(STORAGE_KEYS.calculator, items);
}

export function loadVertDeadHistory(): VertDeadRecord[] {
  return safeReadArray<VertDeadRecord>(STORAGE_KEYS.vertDead);
}

export function saveVertDeadHistory(items: VertDeadRecord[]): void {
  safeWrite(STORAGE_KEYS.vertDead, items);
}

export function loadX3MinimumHistory(): X3MinimumRecord[] {
  return safeReadArray<X3MinimumRecord>(STORAGE_KEYS.x3Minimum);
}

export function saveX3MinimumHistory(items: X3MinimumRecord[]): void {
  safeWrite(STORAGE_KEYS.x3Minimum, items);
}

export function loadAnalyseRoseHistory(): AnalyseRoseRecord[] {
  return safeReadArray<AnalyseRoseRecord>(STORAGE_KEYS.analyseRose);
}

export function saveAnalyseRoseHistory(items: AnalyseRoseRecord[]): void {
  safeWrite(STORAGE_KEYS.analyseRose, items);
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  safeWrite(STORAGE_KEYS.settings, settings);
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function downloadJsonFile(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
