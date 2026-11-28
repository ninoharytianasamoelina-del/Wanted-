import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookmarkCheck,
  Calculator,
  Clock,
  Download,
  FlaskConical,
  Trash2,
  Upload,
} from 'lucide-react';
import { CalculatorRecord, CalculatorResult, GlowIntensity } from '../../types';
import {
  calculateNinoCalculator,
  cleanHexInput,
  decimal52ToHex,
  hexToDecimal52,
  TWO_POW_52,
} from '../../utils/algorithms';
import { downloadJsonFile, generateId } from '../../utils/storage';
import {
  formatDateToHMS,
  formatIsoShort,
  formatMultiplier,
  parseHHMMSS,
  parseMultiplierInput,
} from '../../utils/time';
import { ConfirmModal } from '../ConfirmModal';

interface NinoCalculatorViewProps {
  records: CalculatorRecord[];
  safeModeActive: boolean;
  glowIntensity: GlowIntensity;
  onAddRecord: (record: CalculatorRecord) => void;
  onDeleteRecord: (id: string) => void;
  onImportRecords: (records: CalculatorRecord[]) => void;
  onBackHome: () => void;
}

export const NinoCalculatorView: React.FC<NinoCalculatorViewProps> = ({
  records,
  safeModeActive,
  glowIntensity,
  onAddRecord,
  onDeleteRecord,
  onImportRecords,
  onBackHome,
}) => {
  const [hexInput, setHexInput] = useState('A1B2C3D4E5F60');
  const [decimalInput, setDecimalInput] = useState(() => {
    const dec = hexToDecimal52('A1B2C3D4E5F60');
    return dec !== null ? String(dec) : '';
  });
  const [prevMultInput, setPrevMultInput] = useState('');
  const [refTimeInput, setRefTimeInput] = useState(() => formatDateToHMS(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [result, setResult] = useState<CalculatorResult | null>(null);
  const [savedCurrent, setSavedCurrent] = useState(false);
  const [showLab, setShowLab] = useState(true);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const goldBorder =
    glowIntensity === 'intense'
      ? 'cage-gold-intense'
      : glowIntensity === 'subtle'
      ? 'border border-amber-200'
      : 'cage-gold';

  const handleHexChange = (val: string) => {
    setHexInput(val);
    setError(null);
    const cleaned = cleanHexInput(val);
    if (!cleaned) {
      setDecimalInput('');
      return;
    }
    const dec = hexToDecimal52(cleaned);
    if (dec !== null) {
      setDecimalInput(String(dec));
    }
  };

  const handleDecimalChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '');
    setDecimalInput(digitsOnly);
    setError(null);
    if (!digitsOnly) {
      setHexInput('');
      return;
    }
    const num = Number(digitsOnly);
    if (Number.isFinite(num) && num >= 0 && num < TWO_POW_52) {
      setHexInput(decimal52ToHex(num));
    } else {
      setHexInput('');
    }
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    const parsedTime = parseHHMMSS(refTimeInput);
    if (!parsedTime) {
      setError('Veuillez saisir une heure de référence valide au format HH:MM:SS.');
      return;
    }

    let decVal: number | null = null;
    let hexDisplay = cleanHexInput(hexInput);

    if (hexDisplay) {
      decVal = hexToDecimal52(hexDisplay);
    } else if (decimalInput.trim()) {
      const parsedDec = Number(decimalInput.trim());
      if (Number.isInteger(parsedDec) && parsedDec >= 0 && parsedDec < TWO_POW_52) {
        decVal = parsedDec;
        hexDisplay = decimal52ToHex(parsedDec);
      }
    }

    if (decVal === null || !hexDisplay) {
      setError(
        `Veuillez saisir un code HEX valide (ou un nombre décimal inférieur à ${TWO_POW_52}).`
      );
      return;
    }

    let prevMult: number | null = null;
    if (prevMultInput.trim() !== '') {
      prevMult = parseMultiplierInput(prevMultInput);
      if (prevMult === null) {
        setError('Le multiplicateur précédent doit être un nombre positif (ex: 2,45).');
        return;
      }
    }

    const calc = calculateNinoCalculator(decVal, hexDisplay, prevMult, parsedTime, records);
    setResult(calc);
    setSavedCurrent(false);
  };

  const handleSaveResult = () => {
    if (!result || savedCurrent) return;
    const record: CalculatorRecord = {
      ...result,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    onAddRecord(record);
    setSavedCurrent(true);
    setStatusMessage('Résultat conservé dans l’historique NINÔ CALCULATOR.');
  };

  const stats = useMemo(() => {
    if (records.length === 0) {
      return { total: 0, avgSafe: 0, avgMoyenne: 0, avgRisque: 0, maxZ: 0 };
    }
    const total = records.length;
    const sumSafe = records.reduce((acc, r) => acc + r.safe, 0);
    const sumMoy = records.reduce((acc, r) => acc + r.moyenne, 0);
    const sumRisk = records.reduce((acc, r) => acc + r.risque, 0);
    const maxZ = Math.max(...records.map((r) => r.z));
    return {
      total,
      avgSafe: sumSafe / total,
      avgMoyenne: sumMoy / total,
      avgRisque: sumRisk / total,
      maxZ,
    };
  }, [records]);

  const handleExport = () => {
    downloadJsonFile('nino-calculator-backup.json', {
      module: 'NINÔ CALCULATOR',
      exportedAt: new Date().toISOString(),
      records,
    });
    setStatusMessage('Sauvegarde JSON exportée.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : parsed?.records;
        if (!Array.isArray(list)) {
          setError('Fichier de sauvegarde invalide.');
          return;
        }
        const valid = list.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.decimal === 'number' &&
            typeof item.safe === 'number'
        ) as CalculatorRecord[];
        onImportRecords(valid);
        setStatusMessage(`${valid.length} enregistrement(s) restauré(s).`);
        setError(null);
      } catch {
        setError('Impossible de lire ce fichier JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const savedWithMultCount = records.filter(
    (r) => r.previousMultiplier !== null && r.previousMultiplier > 0
  ).length;

  return (
    <div className="space-y-5">
      {/* Top Bar Back & Module Identity */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:border-amber-500 hover:text-amber-700 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l'accueil</span>
        </button>
        <div className="flex items-center gap-2 text-amber-700">
          <Calculator className="h-5 w-5" />
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-wide">
            NINÔ CALCULATOR
          </h1>
        </div>
      </div>

      {/* Main Input Form Cage */}
      <form
        onSubmit={handleCalculate}
        className={`rounded-2xl bg-white p-4 sm:p-5 space-y-4 ${goldBorder}`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Code HEX */}
          <div className="space-y-1.5">
            <label htmlFor="calc-hex" className="block text-xs font-semibold text-amber-800">
              Code HEX (52 bits / 13 caractères)
            </label>
            <input
              id="calc-hex"
              type="text"
              value={hexInput}
              onChange={(e) => handleHexChange(e.target.value)}
              placeholder="Ex: A1B2C3D4E5F60"
              className="w-full min-h-[44px] rounded-xl border border-amber-300 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
            />
          </div>

          {/* Nombre décimal */}
          <div className="space-y-1.5">
            <label htmlFor="calc-dec" className="block text-xs font-semibold text-amber-800">
              Nombre décimal (D)
            </label>
            <input
              id="calc-dec"
              type="text"
              inputMode="numeric"
              value={decimalInput}
              onChange={(e) => handleDecimalChange(e.target.value)}
              placeholder="Ex: 2844615987654560"
              className="w-full min-h-[44px] rounded-xl border border-amber-300 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
            />
          </div>

          {/* Multiplicateur précédent */}
          <div className="space-y-1.5">
            <label htmlFor="calc-prev-mult" className="block text-xs font-semibold text-slate-700">
              Multiplicateur précédent (optionnel)
            </label>
            <input
              id="calc-prev-mult"
              type="text"
              inputMode="decimal"
              value={prevMultInput}
              onChange={(e) => setPrevMultInput(e.target.value)}
              placeholder="Ex: 3,45"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
            />
          </div>

          {/* Heure de référence */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="calc-ref-time" className="block text-xs font-semibold text-slate-700">
                Heure de référence (HH:MM:SS)
              </label>
              <button
                type="button"
                onClick={() => setRefTimeInput(formatDateToHMS(new Date()))}
                className="text-xs font-semibold text-amber-700 hover:text-amber-600 transition-colors"
              >
                Heure actuelle
              </button>
            </div>
            <input
              id="calc-ref-time"
              type="text"
              value={refTimeInput}
              onChange={(e) => setRefTimeInput(e.target.value)}
              placeholder="HH:MM:SS"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700">
            {error}
          </p>
        )}

        {statusMessage && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-800">
            {statusMessage}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-600">
            Résultats conservés avec multiplicateur :{' '}
            <strong className="font-mono-tabular text-amber-700">{savedWithMultCount}</strong>
            {savedWithMultCount >= 3 ? ' · Ajustement actif sur SAFE' : ' (ajustement actif dès 3)'}
          </span>
          <button
            type="submit"
            className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-display text-sm font-extrabold tracking-wider hover:from-amber-400 hover:to-yellow-300 transition-all whitespace-nowrap shadow-sm"
          >
            CALCULER
          </button>
        </div>
      </form>

      {/* Estimations après calcul */}
      {result && (
        <div className="space-y-4">
          {/* 3 cases : SAFE (bleu), MOYENNE (jaune), RISQUÉ (rouge) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-blue-50/70 cage-blue p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold tracking-wider text-blue-700">
                  SAFE
                </span>
                {safeModeActive && (
                  <span className="text-[11px] font-semibold text-blue-700">Prioritaire</span>
                )}
              </div>
              <div className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-blue-700">
                {formatMultiplier(result.safe)}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600">
                √Z plafonné à 60% de Z · min 1,10x
                {result.adjustedByHistory ? ` · ajusté (${result.savedCountUsed} hist.)` : ''}
              </p>
            </div>

            <div
              className={`rounded-2xl bg-amber-50/70 cage-gold p-4 flex flex-col justify-between ${
                safeModeActive ? 'opacity-70' : ''
              }`}
            >
              <span className="font-display text-xs font-bold tracking-wider text-amber-700">
                MOYENNE
              </span>
              <div className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-amber-700">
                {formatMultiplier(result.moyenne)}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600">
                Valeur intermédiaire entre SAFE et RISQUÉ
              </p>
            </div>

            <div
              className={`rounded-2xl bg-red-50/70 cage-red p-4 flex flex-col justify-between ${
                safeModeActive ? 'opacity-55' : ''
              }`}
            >
              <span className="font-display text-xs font-bold tracking-wider text-red-700">
                RISQUÉ
              </span>
              <div className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-red-700">
                {formatMultiplier(result.risque)}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600">
                Z = 1/C avec minimum 1,5 × SAFE
              </p>
            </div>
          </div>

          {/* Heure candidate + Bouton CONSERVER LE RÉSULTAT */}
          <div className="rounded-2xl bg-white border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-600">
                  Référence {result.referenceTime} ·{' '}
                  {result.candidateMinutes !== undefined && result.candidateSeconds !== undefined
                    ? `${result.candidateMinutes} min × 60 + ${String(result.candidateSeconds).padStart(2, '0')} s = +${result.candidateOffsetSeconds}s`
                    : `+${result.candidateOffsetSeconds}s`}
                </div>
                <div className="font-display text-sm font-bold text-slate-900">
                  Heure candidate :{' '}
                  <span className="font-mono-tabular text-amber-700 text-base">
                    {result.candidateTime}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveResult}
              disabled={savedCurrent}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl font-display text-xs sm:text-sm font-bold tracking-wider inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                savedCurrent
                  ? 'bg-emerald-50 border border-emerald-300 text-emerald-700 cursor-default'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              }`}
            >
              <BookmarkCheck className="h-4 w-4 shrink-0" />
              <span>{savedCurrent ? 'RÉSULTAT CONSERVÉ' : 'CONSERVER LE RÉSULTAT'}</span>
            </button>
          </div>

          {/* Laboratoire mathématique 2^52 */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-700">
                <FlaskConical className="h-4 w-4" />
                <h2 className="font-display text-sm font-bold">Laboratoire mathématique 2⁵²</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLab((v) => !v)}
                className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {showLab ? 'Masquer' : 'Afficher'}
              </button>
            </div>

            {showLab && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono-tabular">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Constante 2⁵²</div>
                  <div className="text-slate-900 font-semibold mt-0.5">{TWO_POW_52}</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Décimal (D)</div>
                  <div className="text-amber-700 font-semibold mt-0.5">{result.decimal}</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">X = D / 2⁵²</div>
                  <div className="text-slate-900 font-semibold mt-0.5">{result.x.toFixed(10)}</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">C = 1 − X</div>
                  <div className="text-slate-900 font-semibold mt-0.5">{result.c.toFixed(10)}</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Z = 1 / C</div>
                  <div className="text-red-700 font-semibold mt-0.5">{result.z.toFixed(4)}x</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">SAFE de base (√Z plafonné)</div>
                  <div className="text-blue-700 font-semibold mt-0.5">
                    {formatMultiplier(result.baseSafe)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Statistiques & Sauvegarde/Restauration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-amber-700">
            <BarChart3 className="h-4 w-4" />
            <h2 className="font-display text-sm font-bold">Statistiques NINÔ CALCULATOR</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
              <div className="text-[11px] text-slate-500">Enregistrés</div>
              <div className="font-mono-tabular text-base font-bold text-slate-900 mt-0.5">
                {stats.total}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
              <div className="text-[11px] text-slate-500">Moy. SAFE</div>
              <div className="font-mono-tabular text-base font-bold text-blue-700 mt-0.5">
                {stats.total > 0 ? formatMultiplier(stats.avgSafe) : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
              <div className="text-[11px] text-slate-500">Moy. RISQUÉ</div>
              <div className="font-mono-tabular text-base font-bold text-red-700 mt-0.5">
                {stats.total > 0 ? formatMultiplier(stats.avgRisque) : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
              <div className="text-[11px] text-slate-500">Max Z</div>
              <div className="font-mono-tabular text-base font-bold text-amber-700 mt-0.5">
                {stats.total > 0 ? formatMultiplier(stats.maxZ) : '—'}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3 shadow-sm">
          <div>
            <h2 className="font-display text-sm font-bold text-amber-700">
              Sauvegarde et restauration
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Exportez ou restaurez vos résultats NINÔ CALCULATOR au format JSON.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="min-h-[44px] flex-1 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100 inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Sauvegarder JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              <span>Restaurer JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* Historique du module */}
      <div className={`rounded-2xl bg-white p-4 space-y-3 ${goldBorder}`}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm sm:text-base font-bold text-amber-700">
            Historique NINÔ CALCULATOR ({records.length})
          </h2>
        </div>

        {records.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-500 py-4 text-center">
            Aucun résultat conservé pour le moment. Lancez un calcul puis appuyez sur « CONSERVER LE RÉSULTAT ».
          </p>
        ) : (
          <div className="space-y-2.5">
            {records.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-slate-50 border border-slate-200 p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 font-mono-tabular">
                    <span className="text-amber-700 font-semibold">HEX {item.hex}</span>
                    <span aria-hidden="true">·</span>
                    <span>Réf {item.referenceTime}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-900 font-semibold">Cand {item.candidateTime}</span>
                    {item.previousMultiplier !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Préc {formatMultiplier(item.previousMultiplier)}</span>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-mono-tabular font-semibold">
                    <span className="text-blue-700">SAFE : {formatMultiplier(item.safe)}</span>
                    <span className="text-amber-700">MOY : {formatMultiplier(item.moyenne)}</span>
                    <span className="text-red-700">RISQ : {formatMultiplier(item.risque)}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">{formatIsoShort(item.createdAt)}</div>
                </div>

                <button
                  type="button"
                  onClick={() => setPendingDeleteId(item.id)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>SUPPRIMER</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={pendingDeleteId !== null}
        title="Supprimer ce résultat ?"
        message="Cette action supprimera définitivement cet enregistrement de NINÔ CALCULATOR."
        confirmLabel="SUPPRIMER"
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) {
            onDeleteRecord(pendingDeleteId);
          }
          setPendingDeleteId(null);
        }}
      />
    </div>
  );
};
