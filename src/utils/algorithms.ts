import {
  AnalyseRoseResult,
  AnalyseRoseSlot,
  CalculatorRecord,
  CalculatorResult,
  VertDeadResult,
  X3MinimumResult,
} from '../types';
import {
  addDurationToHMS,
  addMinutesWithCustomSeconds,
  formatHMS,
  ParsedTimeHM,
  ParsedTimeHMS,
} from './time';

// ============================================================================
// MODULE 1 — NINÔ CALCULATOR (Algorithme 2^52 indépendant)
// ============================================================================
export const TWO_POW_52 = 4503599627370496; // 2^52 exact integer (< MAX_SAFE_INTEGER)

export function cleanHexInput(raw: string): string {
  return raw.trim().replace(/^0x/i, '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
}

export function hexToDecimal52(rawHex: string): number | null {
  const cleaned = cleanHexInput(rawHex);
  if (!cleaned) return null;
  // Standard 52-bit extraction uses up to 13 hex digits
  const slice52 = cleaned.slice(0, 13);
  const parsed = parseInt(slice52, 16);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed >= TWO_POW_52) {
    return null;
  }
  return parsed;
}

export function decimal52ToHex(decimal: number): string {
  if (!Number.isFinite(decimal) || decimal < 0) return '0';
  const clamped = Math.min(TWO_POW_52 - 1, Math.floor(decimal));
  return clamped.toString(16).toUpperCase().padStart(13, '0');
}

export function calculateNinoCalculator(
  decimal: number,
  hexDisplay: string,
  previousMultiplier: number | null,
  referenceTime: ParsedTimeHMS,
  savedHistory: CalculatorRecord[]
): CalculatorResult {
  const dClamped = Math.max(0, Math.min(TWO_POW_52 - 1, Math.floor(decimal)));
  const x = dClamped / TWO_POW_52;
  const c = Math.max(1 - x, 1 / TWO_POW_52);
  const z = 1 / c;

  // Règle SAFE : √Z, ne pas dépasser 60% de Z, jamais sous 1,10x
  const rawSqrtZ = Math.sqrt(z);
  const baseSafe = Math.max(1.1, Math.min(0.6 * z, rawSqrtZ));

  // À partir de 3 résultats conservés avec un multiplicateur, SAFE peut diminuer
  const recordsWithMultiplier = savedHistory.filter(
    (item) => item.previousMultiplier !== null && item.previousMultiplier > 0
  );

  let safe = baseSafe;
  let adjustedByHistory = false;
  const savedCountUsed = recordsWithMultiplier.length;

  if (savedCountUsed >= 3) {
    const recent = recordsWithMultiplier.slice(0, 5);
    const avgSavedMult =
      recent.reduce((sum, item) => sum + (item.previousMultiplier ?? 0), 0) / recent.length;
    // Plus le nombre de résultats conservés augmente ou plus la moyenne est modérée,
    // plus la marge de sécurité réduit le SAFE tout en respectant le plancher 1,10x
    const countStep = Math.min(5, savedCountUsed - 2) * 0.035;
    const volatilityPenalty = avgSavedMult < 3.0 ? 0.06 : avgSavedMult < 8.0 ? 0.03 : 0.01;
    const attenuation = Math.max(0.75, Math.min(0.96, 1 - countStep - volatilityPenalty));
    safe = Math.max(1.1, Math.min(0.6 * z, baseSafe * attenuation));
    adjustedByHistory = safe < baseSafe;
  }

  // Règle RISQUÉ : Z = 1/C en gardant au moins 1,5 fois le SAFE
  const risque = Math.max(z, 1.5 * safe);

  // Valeur MOYENNE : point intermédiaire affiché entre SAFE et RISQUÉ
  const moyenne = (safe + risque) / 2;

  // Calcul exact de l'heure candidate selon les 8 règles originales NINÔ CALCULATOR :
  // 1. 2e caractère du HEX converti en base 10
  const secondHexChar = hexDisplay.length >= 2 ? hexDisplay[1] : '0';
  const secondHexValue = parseInt(secondHexChar, 16);
  const safeSecondHexValue = Number.isFinite(secondHexValue) ? secondHexValue : 0;

  // 2. Dernier chiffre du nombre décimal
  const lastDecimalDigit = dClamped % 10;

  // 3. Différence absolue => minutes
  const candidateMinutes = Math.abs(safeSecondHexValue - lastDecimalDigit);

  // 4-6. Deux derniers caractères du HEX -> conserver uniquement les chiffres 0-9 (ignorer A-F), sinon 00
  const lastTwoHex = hexDisplay.slice(-2);
  const onlyDigits = lastTwoHex.replace(/[^0-9]/g, '');
  const candidateSeconds = onlyDigits.length > 0 ? parseInt(onlyDigits, 10) : 0;

  // 7-8. Décalage total = minutes * 60 + secondes, ajouté à l'heure de référence
  const candidateOffsetSeconds = candidateMinutes * 60 + candidateSeconds;
  const candHMS = addDurationToHMS(referenceTime, 0, candidateOffsetSeconds);

  return {
    hex: hexDisplay,
    decimal: dClamped,
    previousMultiplier,
    referenceTime: formatHMS(referenceTime.h, referenceTime.m, referenceTime.s),
    candidateTime: formatHMS(candHMS.h, candHMS.m, candHMS.s),
    x,
    c,
    z,
    baseSafe,
    safe: Number(safe.toFixed(2)),
    moyenne: Number(moyenne.toFixed(2)),
    risque: Number(risque.toFixed(2)),
    adjustedByHistory,
    savedCountUsed,
    candidateOffsetSeconds,
    candidateMinutes,
    candidateSeconds,
  };
}

// ============================================================================
// MODULE 2 — ANALYSE VERT / DEAD (100% indépendant)
// ============================================================================
export function calculateVertDead(
  multiplier: number,
  startTimeCompact: string,
  startTime: ParsedTimeHMS
): VertDeadResult {
  const mInt = Math.round(multiplier * 100);
  const totalSec = startTime.h * 3600 + startTime.m * 60 + startTime.s;

  // RÉSULTAT N°1 : Heure de départ + 7 minutes et 10 secondes
  const r1HMS = addDurationToHMS(startTime, 7, 10);
  // SAFE : 3,00x à 4,00x
  const safeDec = ((mInt * 7 + totalSec) % 101) / 100;
  const safeVal = Number((3.0 + safeDec).toFixed(2));

  // MOYENNE : 5,00x à 7,00x
  const moyDec = ((mInt * 13 + totalSec * 3) % 201) / 100;
  const moyVal = Number((5.0 + moyDec).toFixed(2));

  // RISQUÉ : supérieur à 10x
  const riskFrac = ((mInt * 19 + totalSec * 5) % 450) / 100;
  const riskScale = Math.min(12, multiplier * 0.12);
  const riskVal = Number((10.25 + riskFrac + riskScale).toFixed(2));

  // RÉSULTAT N°2 : Heure de départ + 10 minutes et 20 secondes
  const r2HMS = addDurationToHMS(startTime, 10, 20);

  return {
    multiplier,
    startTimeCompact,
    startTimeFormatted: formatHMS(startTime.h, startTime.m, startTime.s),
    result1Time: formatHMS(r1HMS.h, r1HMS.m, r1HMS.s),
    result1: {
      safe: safeVal,
      moyenne: moyVal,
      risque: riskVal,
    },
    result2Time: formatHMS(r2HMS.h, r2HMS.m, r2HMS.s),
    result2: {
      x5: 'X5',
      x10: 'X10',
      x20: 'X20',
      x50: 'X50',
    },
  };
}

// ============================================================================
// MODULE 3 — X3 MINIMUM (100% indépendant)
// ============================================================================
export function calculateX3Minimum(
  initialMultiplier: number,
  startTime: ParsedTimeHMS
): X3MinimumResult {
  // RÉSULTAT N°1 : Heure de départ + 3 minutes et 10 secondes
  const n1HMS = addDurationToHMS(startTime, 3, 10);
  // RÉSULTAT N°2 : Heure du résultat N1 + 2 minutes et 20 secondes
  const n2HMS = addDurationToHMS(n1HMS, 2, 20);

  return {
    initialMultiplier,
    startTime: formatHMS(startTime.h, startTime.m, startTime.s),
    timeN1: formatHMS(n1HMS.h, n1HMS.m, n1HMS.s),
    timeN2: formatHMS(n2HMS.h, n2HMS.m, n2HMS.s),
    n1: {
      x3: 'X3',
      x5: 'X5',
    },
    n2: {
      x3: 'X3',
      x10: 'X10',
    },
  };
}

// ============================================================================
// MODULE 4 — ANALYSE ROSE (100% indépendant)
// ============================================================================
export function calculateAnalyseRose(
  multiplier: number,
  startTimeHM: ParsedTimeHM,
  clickDate: Date
): AnalyseRoseResult {
  const M = Math.round(multiplier * 100);
  const H = clickDate.getHours();
  const N = clickDate.getMinutes();
  const S = clickDate.getSeconds();

  // Q = (M + 7H + 13N + 17S) modulo 60
  const Q = (((M + 7 * H + 13 * N + 17 * S) % 60) + 60) % 60;

  const secT1 = Q;
  const secT2 = (Q + 10) % 60;
  const secT3 = (Q + 40) % 60;
  const secT4 = (Q + 16) % 60;

  // Horaires : T1 = +2m, T2 = T1+2m (+4m), T3 = T2+2m (+6m), T4 = T3+3m (+9m)
  const timeT1 = addMinutesWithCustomSeconds(startTimeHM, 2, secT1);
  const timeT2 = addMinutesWithCustomSeconds(startTimeHM, 4, secT2);
  const timeT3 = addMinutesWithCustomSeconds(startTimeHM, 6, secT3);
  const timeT4 = addMinutesWithCustomSeconds(startTimeHM, 9, secT4);

  // Formule explicite et vérifiable des décimales à partir de M et Q/secondes :
  // SAFE_dec(offset) = ((M + offset) mod 100) / 100
  // RISQUE_dec(offset) = ((2*M + offset) mod 100) / 100
  const buildSlot = (
    label: 'T1' | 'T2' | 'T3' | 'T4',
    color: 'blue' | 'yellow' | 'green',
    time: string,
    second: number,
    safeBase: number,
    risqueBase: number,
    offsetLabel: string,
    offsetVal: number
  ): AnalyseRoseSlot => {
    const safeFrac = ((M + offsetVal) % 100) / 100;
    const risqueFrac = ((2 * M + offsetVal) % 100) / 100;
    return {
      label,
      color,
      time,
      second,
      safe: Number((safeBase + safeFrac).toFixed(2)),
      risque: Number((risqueBase + risqueFrac).toFixed(2)),
      safeFormulaText: `${safeBase} + ((M + ${offsetLabel}) mod 100)/100`,
      risqueFormulaText: `${risqueBase} + ((2M + ${offsetLabel}) mod 100)/100`,
    };
  };

  const slots: [AnalyseRoseSlot, AnalyseRoseSlot, AnalyseRoseSlot, AnalyseRoseSlot] = [
    buildSlot('T1', 'blue', timeT1, secT1, 2, 4, 'Q', Q),
    buildSlot('T2', 'blue', timeT2, secT2, 3, 6, 'Q+10', Q + 10),
    buildSlot('T3', 'yellow', timeT3, secT3, 3, 8, 'Q+40', Q + 40),
    buildSlot('T4', 'green', timeT4, secT4, 4, 10, 'Q+16', Q + 16),
  ];

  return {
    multiplier,
    startTimeHHMM: `${String(startTimeHM.h).padStart(2, '0')}:${String(startTimeHM.m).padStart(2, '0')}`,
    clickTimeFormatted: formatHMS(H, N, S),
    M,
    H,
    N,
    S,
    Q,
    slots,
  };
}
