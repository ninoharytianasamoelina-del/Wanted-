import React, { useState } from 'react';
import { ArrowLeft, BookmarkCheck, Clock, Sparkles, Trash2 } from 'lucide-react';
import { AnalyseRoseRecord, AnalyseRoseResult, GlowIntensity, RoseSlotColor } from '../../types';
import { calculateAnalyseRose } from '../../utils/algorithms';
import { generateId } from '../../utils/storage';
import {
  formatDateToHM,
  formatIsoShort,
  formatMultiplier,
  pad2,
  parseHHMM,
  parseMultiplierInput,
} from '../../utils/time';
import { ConfirmModal } from '../ConfirmModal';

interface AnalyseRoseViewProps {
  records: AnalyseRoseRecord[];
  safeModeActive: boolean;
  glowIntensity: GlowIntensity;
  onAddRecord: (record: AnalyseRoseRecord) => void;
  onDeleteRecord: (id: string) => void;
  onBackHome: () => void;
}

function getSlotStyle(color: RoseSlotColor): {
  cage: string;
  labelColor: string;
  timeColor: string;
} {
  switch (color) {
    case 'blue':
      return {
        cage: 'bg-blue-50/75 cage-blue',
        labelColor: 'text-blue-700',
        timeColor: 'text-blue-900',
      };
    case 'yellow':
      return {
        cage: 'bg-amber-50/75 cage-gold',
        labelColor: 'text-amber-700',
        timeColor: 'text-amber-900',
      };
    case 'green':
      return {
        cage: 'bg-emerald-50/75 cage-green',
        labelColor: 'text-emerald-700',
        timeColor: 'text-emerald-900',
      };
  }
}

export const AnalyseRoseView: React.FC<AnalyseRoseViewProps> = ({
  records,
  safeModeActive,
  glowIntensity,
  onAddRecord,
  onDeleteRecord,
  onBackHome,
}) => {
  const [multInput, setMultInput] = useState('12,45');
  const [timeInput, setTimeInput] = useState(() => formatDateToHM(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyseRoseResult | null>(null);
  const [savedCurrent, setSavedCurrent] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const violetBorder =
    glowIntensity === 'intense'
      ? 'cage-violet-intense'
      : glowIntensity === 'subtle'
      ? 'border border-purple-200'
      : 'cage-violet';

  const handleAnalyse = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const mult = parseMultiplierInput(multInput);
    if (mult === null) {
      setError('Veuillez saisir un multiplicateur valide (ex: 12,45).');
      return;
    }

    const parsedHM = parseHHMM(timeInput);
    if (!parsedHM) {
      setError('Veuillez saisir une heure valide au format HH:MM (ex: 14:30).');
      return;
    }

    const clickNow = new Date();
    const computed = calculateAnalyseRose(mult, parsedHM, clickNow);
    setResult(computed);
    setSavedCurrent(false);
  };

  const handleSave = () => {
    if (!result || savedCurrent) return;
    const record: AnalyseRoseRecord = {
      ...result,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    onAddRecord(record);
    setSavedCurrent(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:border-purple-500 hover:text-purple-700 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l'accueil</span>
        </button>
        <div className="flex items-center gap-2 text-purple-700">
          <Sparkles className="h-5 w-5" />
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-wide">
            ANALYSE ROSE
          </h1>
        </div>
      </div>

      {/* CAGE 1 & CAGE 2 en violet */}
      <form onSubmit={handleAnalyse} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={`rounded-2xl bg-white p-4 space-y-2 ${violetBorder}`}>
            <label
              htmlFor="rose-mult"
              className="block font-display text-xs font-bold tracking-wider text-purple-700"
            >
              CAGE 1 — MULTIPLICATEUR
            </label>
            <input
              id="rose-mult"
              type="text"
              inputMode="decimal"
              value={multInput}
              onChange={(e) => {
                setMultInput(e.target.value);
                setError(null);
              }}
              placeholder="12,45"
              className="w-full min-h-[46px] rounded-xl border border-purple-300 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white"
            />
          </div>

          <div className={`rounded-2xl bg-white p-4 space-y-2 ${violetBorder}`}>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="rose-time"
                className="block font-display text-xs font-bold tracking-wider text-purple-700"
              >
                CAGE 2 — HEURE DU MULTIPLICATEUR (HH:MM)
              </label>
              <button
                type="button"
                onClick={() => setTimeInput(formatDateToHM(new Date()))}
                className="text-xs font-semibold text-purple-700 hover:text-purple-600"
              >
                Heure actuelle
              </button>
            </div>
            <input
              id="rose-time"
              type="text"
              value={timeInput}
              onChange={(e) => {
                setTimeInput(e.target.value);
                setError(null);
              }}
              placeholder="HH:MM"
              className="w-full min-h-[46px] rounded-xl border border-purple-300 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-purple-600 to-violet-500 text-white font-display text-sm sm:text-base font-extrabold tracking-widest hover:from-purple-500 hover:to-violet-400 transition-all shadow-sm"
        >
          ANALYSE
        </button>
      </form>

      {/* 4 résultats en grille 2x2 : T1 bleu, T2 bleu, T3 jaune, T4 vert */}
      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {result.slots.map((slot) => {
              const style = getSlotStyle(slot.color);
              return (
                <div key={slot.label} className={`rounded-2xl p-3.5 sm:p-4 space-y-3 ${style.cage}`}>
                  <div className="flex items-center justify-between gap-2 border-b border-slate-900/10 pb-2.5">
                    <span className={`font-display text-sm sm:text-base font-extrabold ${style.labelColor}`}>
                      {slot.label}
                    </span>
                    <span className={`inline-flex items-center gap-1 font-mono-tabular text-sm sm:text-base font-bold ${style.timeColor}`}>
                      <Clock className="h-3.5 w-3.5 opacity-80" />
                      {slot.time}
                    </span>
                  </div>

                  <div className="space-y-2 font-mono-tabular">
                    <div className="flex items-center justify-between rounded-lg bg-white border border-slate-200 px-2.5 py-2">
                      <span className="text-[11px] font-bold text-slate-600">SAFE</span>
                      <span className="text-sm sm:text-base font-bold text-slate-900">
                        {formatMultiplier(slot.safe)}
                      </span>
                    </div>
                    <div
                      className={`flex items-center justify-between rounded-lg bg-white border border-slate-200 px-2.5 py-2 ${
                        safeModeActive ? 'opacity-60' : ''
                      }`}
                    >
                      <span className="text-[11px] font-bold text-slate-500">RISQUE</span>
                      <span className="text-sm sm:text-base font-bold text-slate-800">
                        {formatMultiplier(slot.risque)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Vérification explicite de Q et des formules décimales */}
          <div className="rounded-2xl bg-white border border-purple-200 p-4 space-y-2.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xs sm:text-sm font-bold text-purple-700">
                Paramètres vérifiables du calcul (clic à {result.clickTimeFormatted})
              </h2>
              <button
                type="button"
                onClick={handleSave}
                disabled={savedCurrent}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-display text-xs font-bold tracking-wider inline-flex items-center gap-2 transition-all whitespace-nowrap ${
                  savedCurrent
                    ? 'bg-emerald-50 border border-emerald-300 text-emerald-700'
                    : 'bg-purple-600 text-white hover:bg-purple-500'
                }`}
              >
                <BookmarkCheck className="h-4 w-4" />
                <span>{savedCurrent ? 'RÉSULTAT CONSERVÉ' : 'CONSERVER LE RÉSULTAT'}</span>
              </button>
            </div>

            <div className="font-mono-tabular text-xs text-slate-700 space-y-1">
              <div>
                M = {result.M} · H = {pad2(result.H)} · N = {pad2(result.N)} · S = {pad2(result.S)}
              </div>
              <div className="text-purple-700 font-semibold">
                Q = (M + 7H + 13N + 17S) mod 60 = ({result.M} + {7 * result.H} + {13 * result.N} +{' '}
                {17 * result.S}) mod 60 = {result.Q}
              </div>
              <div className="text-slate-600">
                Secondes : T1={pad2(result.slots[0].second)} · T2={pad2(result.slots[1].second)} · T3=
                {pad2(result.slots[2].second)} · T4={pad2(result.slots[3].second)}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] font-mono-tabular text-slate-600">
              {result.slots.map((slot) => (
                <div key={slot.label} className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-2">
                  <span className="text-slate-900 font-semibold">{slot.label}</span> : SAFE ={' '}
                  {slot.safeFormulaText} · RISQUE = {slot.risqueFormulaText}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Historique indépendant ANALYSE ROSE */}
      <div className={`rounded-2xl bg-white p-4 space-y-3 ${violetBorder}`}>
        <h2 className="font-display text-sm sm:text-base font-bold text-purple-700">
          Historique ANALYSE ROSE ({records.length})
        </h2>

        {records.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-500 py-3 text-center">
            Aucune analyse enregistrée pour ce module.
          </p>
        ) : (
          <div className="space-y-2.5">
            {records.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-slate-50 border border-purple-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs font-mono-tabular">
                  <div className="text-slate-800">
                    Mult <strong className="text-purple-700">{formatMultiplier(item.multiplier)}</strong> · Base{' '}
                    {item.startTimeHHMM} · Q={item.Q} (clic {item.clickTimeFormatted})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    {item.slots.map((s) => (
                      <div key={s.label} className="text-slate-700">
                        <strong className="text-slate-900">{s.label}</strong> {s.time} ({formatMultiplier(s.safe)} /{' '}
                        {formatMultiplier(s.risque)})
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] font-sans text-slate-500">
                    {formatIsoShort(item.createdAt)}
                  </div>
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
        title="Supprimer cette analyse ?"
        message="Cet enregistrement sera supprimé définitivement de l'historique ANALYSE ROSE."
        confirmLabel="SUPPRIMER"
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) onDeleteRecord(pendingDeleteId);
          setPendingDeleteId(null);
        }}
      />
    </div>
  );
};
