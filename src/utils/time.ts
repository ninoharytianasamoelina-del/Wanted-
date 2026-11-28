export interface ParsedTimeHMS {
  h: number;
  m: number;
  s: number;
}

export interface ParsedTimeHM {
  h: number;
  m: number;
}

export function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function formatHMS(h: number, m: number, s: number): string {
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

export function formatDateToHMS(date: Date): string {
  return formatHMS(date.getHours(), date.getMinutes(), date.getSeconds());
}

export function formatDateToHM(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseHHMMSS(value: string): ParsedTimeHMS | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  const s = Number(match[3]);
  if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) return null;
  return { h, m, s };
}

export function parseCompactHHMMSS(value: string): ParsedTimeHMS | null {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 6) return null;
  const h = Number(digits.slice(0, 2));
  const m = Number(digits.slice(2, 4));
  const s = Number(digits.slice(4, 6));
  if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) return null;
  return { h, m, s };
}

export function parseHHMM(value: string): ParsedTimeHM | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return { h, m };
}

export function addDurationToHMS(
  time: ParsedTimeHMS,
  addMinutes: number,
  addSeconds: number
): ParsedTimeHMS {
  const baseTotal = time.h * 3600 + time.m * 60 + time.s;
  const delta = addMinutes * 60 + addSeconds;
  const wrapped = ((baseTotal + delta) % 86400 + 86400) % 86400;
  const h = Math.floor(wrapped / 3600);
  const m = Math.floor((wrapped % 3600) / 60);
  const s = wrapped % 60;
  return { h, m, s };
}

export function addMinutesWithCustomSeconds(
  time: ParsedTimeHM,
  addMinutes: number,
  second: number
): string {
  const baseMinutes = time.h * 60 + time.m + addMinutes;
  const wrappedMinutes = ((baseMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrappedMinutes / 60);
  const m = wrappedMinutes % 60;
  const s = ((second % 60) + 60) % 60;
  return formatHMS(h, m, s);
}

export function parseMultiplierInput(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.').replace(/x$/i, '');
  if (!normalized || !/^\d+(\.\d+)?$/.test(normalized)) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

export function formatMultiplier(value: number, decimals = 2): string {
  return `${value.toFixed(decimals).replace('.', ',')}x`;
}

export function formatIsoShort(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}
