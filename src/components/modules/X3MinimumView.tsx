import React, { useState } from 'react';
import { ArrowLeft, BookmarkCheck, Clock, Trash2, TrendingUp } from 'lucide-react';
import { GlowIntensity, X3MinimumRecord, X3MinimumResult } from '../../types';
import { calculateX3Minimum } from '../../utils/algorithms';
import { generateId } from '../../utils/storage';
import {
  formatDateToHMS,
  formatIsoShort,
  formatMultiplier,
  parseHHMMSS,
  parseMultiplierInput,
} from '../../utils/time';
import { ConfirmModal } from '../ConfirmModal';

interface X3MinimumViewProps {
  records: X3MinimumRecord[];
  glowIntensity: GlowIntensity;
  onAddRecord: (record: X3MinimumRecord) => void;
  onDeleteRecord: (id: string) => void;
  onBackHome: () => void;
}

export const X3MinimumView: React.FC<X3MinimumViewProps> = ({
  records,
  glowIntensity,
  onAddRecord,
  onDeleteRecord,
  onBackHome,
}) => {
  const [multInput, setMultInput] = useState('5,00');
  const [timeInput, setTimeInput] = useState('12:00:00');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<X3MinimumResult | null>(null);
  const [savedCurrent, setSavedCurrent] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const neonBorder =
    glowIntensity === 'intense'
      ? 'cage-neon-green-intense'
      : glowIntensity === 'subtle'
      ? 'border border-lime-300'
      : 'cage-neon-green';

  const handlePredict = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const mult = parseMultiplierInput(multInput);
    if (mult === null) {
      setError('Veuillez saisir un multiplicateur valide (ex: 5,00).');
      return;
    }

    const parsedTime = parseHHMMSS(timeInput);
    if (!parsedTime) {
      setError('Veuillez saisir une heure valide au format HH:MM:SS (ex: 12:00:00).');
      return;
    }

    setResult(calculateX3Minimum(mult, parsedTime));
    setSavedCurrent(false);
  };

  const handleSave = () => {
    if (!result || savedCurrent) return;
    const record: X3MinimumRecord = {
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
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:border-lime-600 hover:text-lime-700 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l'accueil</span>
        </button>
        <div className="flex items-center gap-2 text-lime-700">
          <TrendingUp className="h-5 w-5" />
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-wide">
            X3 MINIMUM
          </h1>
        </div>
      </div>

      {/* CAGE 1 & CAGE 2 */}
      <form onSubmit={handlePredict} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={`rounded-2xl bg-white p-4 space-y-2 ${neonBorder}`}>
            <label
              htmlFor="x3-mult"
              className="block font-display text-xs font-bold tracking-wider text-lime-700"
            >
              CAGE 1 — MULTIPLICATEUR
            </label>
            <input
              id="x3-mult"
              type="text"
              inputMode="decimal"
              value={multInput}
              onChange={(e) => {
                setMultInput(e.target.value);
                setError(null);
              }}
              placeholder="5,00"
              className="w-full min-h-[46px] rounded-xl border border-lime-400 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-lime-600 focus:bg-white"
            />
            <p className="text-[11px] text-slate-500">Exemple : 5,00</p>
          </div>

          <div className={`rounded-2xl bg-white p-4 space-y-2 ${neonBorder}`}>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="x3-time"
                className="block font-display text-xs font-bold tracking-wider text-lime-700"
              >
                CAGE 2 — HEURE (HH:MM:SS)
              </label>
              <button
                type="button"
                onClick={() => setTimeInput(formatDateToHMS(new Date()))}
                className="text-xs font-semibold text-lime-700 hover:text-lime-600"
              >
                Heure actuelle
              </button>
            </div>
            <input
              id="x3-time"
              type="text"
              value={timeInput}
              onChange={(e) => {
                setTimeInput(e.target.value);
                setError(null);
              }}
              placeholder="12:00:00"
              className="w-full min-h-[46px] rounded-xl border border-lime-400 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-lime-600 focus:bg-white"
            />
            <p className="text-[11px] text-slate-500">Format HH:MM:SS (ex : 12:00:00)</p>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-lime-400 to-green-400 text-slate-950 font-display text-sm sm:text-base font-extrabold tracking-widest shadow-[0_6px_18px_-4px_rgba(132,204,22,0.5)] hover:from-lime-300 hover:to-green-300 transition-all"
        >
          PRÉDICTION
        </button>
      </form>

      {/* RÉSULTAT N°1 et RÉSULTAT N°2 dans deux cages distinctes */}
      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={`rounded-2xl bg-white p-4 sm:p-5 space-y-4 ${neonBorder}`}>
              <div className="flex items-center justify-between border-b border-lime-200 pb-3">
                <span className="font-display text-sm font-extrabold tracking-wider text-lime-700">
                  RÉSULTAT N°1
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-base sm:text-lg font-bold text-slate-900">
                  <Clock className="h-4 w-4 text-lime-600" />
                  {result.timeN1}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Départ {result.startTime} + 3 minutes et 10 secondes
              </p>
              <div className="grid grid-cols-2 gap-3 font-mono-tabular">
                <div className="rounded-xl bg-lime-50 border border-lime-300 p-3 text-center">
                  <div className="text-[11px] text-slate-600">SAFE</div>
                  <div className="text-xl font-extrabold text-lime-700 mt-0.5">{result.n1.x3}</div>
                </div>
                <div className="rounded-xl bg-lime-50 border border-lime-300 p-3 text-center">
                  <div className="text-[11px] text-slate-600">SAFE</div>
                  <div className="text-xl font-extrabold text-lime-700 mt-0.5">{result.n1.x5}</div>
                </div>
              </div>
            </div>

            <div className={`rounded-2xl bg-white p-4 sm:p-5 space-y-4 ${neonBorder}`}>
              <div className="flex items-center justify-between border-b border-lime-200 pb-3">
                <span className="font-display text-sm font-extrabold tracking-wider text-lime-700">
                  RÉSULTAT N°2
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-base sm:text-lg font-bold text-slate-900">
                  <Clock className="h-4 w-4 text-lime-600" />
                  {result.timeN2}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Heure N1 ({result.timeN1}) + 2 minutes et 20 secondes
              </p>
              <div className="grid grid-cols-2 gap-3 font-mono-tabular">
                <div className="rounded-xl bg-lime-50 border border-lime-300 p-3 text-center">
                  <div className="text-[11px] text-slate-600">SAFE</div>
                  <div className="text-xl font-extrabold text-lime-700 mt-0.5">{result.n2.x3}</div>
                </div>
                <div className="rounded-xl bg-lime-50 border border-lime-300 p-3 text-center">
                  <div className="text-[11px] text-slate-600">SAFE</div>
                  <div className="text-xl font-extrabold text-lime-700 mt-0.5">{result.n2.x10}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={savedCurrent}
              className={`w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl font-display text-xs sm:text-sm font-bold tracking-wider inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                savedCurrent
                  ? 'bg-lime-50 border border-lime-400 text-lime-800'
                  : 'bg-lime-400 text-slate-950 hover:bg-lime-300'
              }`}
            >
              <BookmarkCheck className="h-4 w-4" />
              <span>{savedCurrent ? 'RÉSULTAT CONSERVÉ' : 'CONSERVER LE RÉSULTAT'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Cadre vert lumineux en bas contenant les résultats conservés */}
      <div className={`rounded-2xl bg-white p-4 space-y-3 ${neonBorder}`}>
        <h2 className="font-display text-sm sm:text-base font-bold text-lime-700">
          Résultats conservés X3 MINIMUM ({records.length})
        </h2>

        {records.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-500 py-3 text-center">
            Aucun résultat conservé. Lancez une prédiction puis cliquez sur « CONSERVER LE RÉSULTAT ».
          </p>
        ) : (
          <div className="space-y-2.5">
            {records.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-slate-50 border border-lime-300 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1.5 text-xs font-mono-tabular">
                  <div className="text-slate-700">
                    Multiplicateur initial :{' '}
                    <strong className="text-lime-700">
                      {formatMultiplier(item.initialMultiplier)}
                    </strong>{' '}
                    · Heure de départ : <strong className="text-slate-900">{item.startTime}</strong>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-700">
                    <span>
                      N1 : <strong className="text-slate-900">{item.timeN1}</strong> (SAFE{' '}
                      <span className="text-lime-700 font-bold">{item.n1.x3}</span> &{' '}
                      <span className="text-lime-700 font-bold">{item.n1.x5}</span>)
                    </span>
                    <span>
                      N2 : <strong className="text-slate-900">{item.timeN2}</strong> (SAFE{' '}
                      <span className="text-lime-700 font-bold">{item.n2.x3}</span> &{' '}
                      <span className="text-lime-700 font-bold">{item.n2.x10}</span>)
                    </span>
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
        title="Supprimer ce résultat ?"
        message="Cette action supprimera définitivement cet enregistrement de X3 MINIMUM."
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
