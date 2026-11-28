import React, { useState } from 'react';
import { Activity, ArrowLeft, BookmarkCheck, Clock, Trash2 } from 'lucide-react';
import { GlowIntensity, VertDeadRecord, VertDeadResult } from '../../types';
import { calculateVertDead } from '../../utils/algorithms';
import { generateId } from '../../utils/storage';
import {
  formatIsoShort,
  formatMultiplier,
  pad2,
  parseCompactHHMMSS,
  parseMultiplierInput,
} from '../../utils/time';
import { ConfirmModal } from '../ConfirmModal';

interface AnalyseVertDeadViewProps {
  records: VertDeadRecord[];
  safeModeActive: boolean;
  glowIntensity: GlowIntensity;
  onAddRecord: (record: VertDeadRecord) => void;
  onDeleteRecord: (id: string) => void;
  onBackHome: () => void;
}

export const AnalyseVertDeadView: React.FC<AnalyseVertDeadViewProps> = ({
  records,
  safeModeActive,
  glowIntensity,
  onAddRecord,
  onDeleteRecord,
  onBackHome,
}) => {
  const [multiplierInput, setMultiplierInput] = useState('20,50');
  const [timeInput, setTimeInput] = useState('123000');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VertDeadResult | null>(null);
  const [savedCurrent, setSavedCurrent] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const greenBorder =
    glowIntensity === 'intense'
      ? 'cage-green-intense'
      : glowIntensity === 'subtle'
      ? 'border border-emerald-200'
      : 'cage-green';

  const handleTimeChange = (raw: string) => {
    const onlyDigits = raw.replace(/\D/g, '').slice(0, 6);
    setTimeInput(onlyDigits);
    setError(null);
  };

  const handleFillNow = () => {
    const now = new Date();
    setTimeInput(`${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`);
    setError(null);
  };

  const handlePredict = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const mult = parseMultiplierInput(multiplierInput);
    if (mult === null) {
      setError('Veuillez saisir un multiplicateur valide (ex: 20,50).');
      return;
    }

    const parsedTime = parseCompactHHMMSS(timeInput);
    if (!parsedTime) {
      setError('Veuillez saisir 6 chiffres valides au format HHMMSS sans deux-points (ex: 123000).');
      return;
    }

    const computed = calculateVertDead(mult, timeInput, parsedTime);
    setResult(computed);
    setSavedCurrent(false);
  };

  const handleSave = () => {
    if (!result || savedCurrent) return;
    const record: VertDeadRecord = {
      ...result,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    onAddRecord(record);
    setSavedCurrent(true);
  };

  const previewParsed = parseCompactHHMMSS(timeInput);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l'accueil</span>
        </button>
        <div className="flex items-center gap-2 text-emerald-700">
          <Activity className="h-5 w-5" />
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-wide">
            ANALYSE VERT / DEAD
          </h1>
        </div>
      </div>

      {/* Deux cages d'entrée */}
      <form onSubmit={handlePredict} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={`rounded-2xl bg-white p-4 space-y-2 ${greenBorder}`}>
            <label
              htmlFor="vd-mult"
              className="block font-display text-xs font-bold tracking-wider text-emerald-700"
            >
              MULTIPLICATEUR
            </label>
            <input
              id="vd-mult"
              type="text"
              inputMode="decimal"
              value={multiplierInput}
              onChange={(e) => {
                setMultiplierInput(e.target.value);
                setError(null);
              }}
              placeholder="20,50"
              className="w-full min-h-[46px] rounded-xl border border-emerald-300 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
            />
            <p className="text-[11px] text-slate-500">Exemple : 20,50</p>
          </div>

          <div className={`rounded-2xl bg-white p-4 space-y-2 ${greenBorder}`}>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="vd-time"
                className="block font-display text-xs font-bold tracking-wider text-emerald-700"
              >
                HEURE (HHMMSS)
              </label>
              <button
                type="button"
                onClick={handleFillNow}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-600"
              >
                Heure actuelle
              </button>
            </div>
            <input
              id="vd-time"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={timeInput}
              onChange={(e) => handleTimeChange(e.target.value)}
              placeholder="123000"
              className="w-full min-h-[46px] rounded-xl border border-emerald-300 bg-slate-50 px-3.5 py-2.5 font-mono-tabular text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
            />
            <p className="text-[11px] text-slate-500">
              Format HHMMSS sans deux-points (ex : 123000)
              {previewParsed
                ? ` · Aperçu : ${pad2(previewParsed.h)}:${pad2(previewParsed.m)}:${pad2(previewParsed.s)}`
                : ''}
            </p>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-display text-sm sm:text-base font-extrabold tracking-widest hover:from-emerald-500 hover:to-teal-400 transition-all shadow-sm"
        >
          PRÉDIRE
        </button>
      </form>

      {/* Deux résultats simultanément dans deux cages distinctes */}
      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* CAGE RÉSULTAT N°1 */}
            <div className={`rounded-2xl bg-white p-4 sm:p-5 space-y-4 ${greenBorder}`}>
              <div className="flex items-center justify-between gap-2 border-b border-emerald-100 pb-3">
                <span className="font-display text-sm font-extrabold tracking-wider text-emerald-700">
                  RÉSULTAT N°1
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-base sm:text-lg font-bold text-slate-900">
                  <Clock className="h-4 w-4 text-emerald-600" />
                  {result.result1Time}
                </span>
              </div>

              <div className="text-xs text-slate-500">
                Départ {result.startTimeFormatted} + 7 minutes et 10 secondes
              </div>

              <div className="space-y-2.5 font-mono-tabular">
                <div className="flex items-center justify-between rounded-xl bg-blue-50/70 border border-blue-200 px-3.5 py-2.5">
                  <span className="text-xs font-bold text-blue-700">SAFE</span>
                  <span className="text-base sm:text-lg font-bold text-blue-700">
                    {formatMultiplier(result.result1.safe)}
                  </span>
                </div>
                <div
                  className={`flex items-center justify-between rounded-xl bg-amber-50/70 border border-amber-200 px-3.5 py-2.5 ${
                    safeModeActive ? 'opacity-70' : ''
                  }`}
                >
                  <span className="text-xs font-bold text-amber-700">MOYENNE</span>
                  <span className="text-base sm:text-lg font-bold text-amber-700">
                    {formatMultiplier(result.result1.moyenne)}
                  </span>
                </div>
                <div
                  className={`flex items-center justify-between rounded-xl bg-red-50/70 border border-red-200 px-3.5 py-2.5 ${
                    safeModeActive ? 'opacity-55' : ''
                  }`}
                >
                  <span className="text-xs font-bold text-red-700">RISQUÉ</span>
                  <span className="text-base sm:text-lg font-bold text-red-700">
                    {formatMultiplier(result.result1.risque)}
                  </span>
                </div>
              </div>
            </div>

            {/* CAGE RÉSULTAT N°2 */}
            <div className={`rounded-2xl bg-white p-4 sm:p-5 space-y-4 ${greenBorder}`}>
              <div className="flex items-center justify-between gap-2 border-b border-emerald-100 pb-3">
                <span className="font-display text-sm font-extrabold tracking-wider text-emerald-700">
                  RÉSULTAT N°2
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-base sm:text-lg font-bold text-slate-900">
                  <Clock className="h-4 w-4 text-emerald-600" />
                  {result.result2Time}
                </span>
              </div>

              <div className="text-xs text-slate-500">
                Départ {result.startTimeFormatted} + 10 minutes et 20 secondes
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-emerald-700">Valeurs SAFE :</div>
                <div className="grid grid-cols-2 gap-2.5 font-mono-tabular">
                  {(['x5', 'x10', 'x20', 'x50'] as const).map((key) => (
                    <div
                      key={key}
                      className="rounded-xl bg-emerald-50/70 border border-emerald-200 py-3 px-3 text-center"
                    >
                      <div className="text-[11px] text-slate-500">SAFE</div>
                      <div className="text-lg font-extrabold text-emerald-700">
                        {result.result2[key]}
                      </div>
                    </div>
                  ))}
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
                  ? 'bg-emerald-50 border border-emerald-300 text-emerald-700'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
              }`}
            >
              <BookmarkCheck className="h-4 w-4" />
              <span>{savedCurrent ? 'RÉSULTAT CONSERVÉ' : 'CONSERVER LE RÉSULTAT'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Historique indépendant ANALYSE VERT / DEAD */}
      <div className={`rounded-2xl bg-white p-4 space-y-3 ${greenBorder}`}>
        <h2 className="font-display text-sm sm:text-base font-bold text-emerald-700">
          Historique ANALYSE VERT / DEAD ({records.length})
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
                className="rounded-xl bg-slate-50 border border-emerald-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs font-mono-tabular">
                  <div className="text-slate-700">
                    Mult <strong className="text-emerald-700">{formatMultiplier(item.multiplier)}</strong> · Départ{' '}
                    {item.startTimeFormatted}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-slate-800">
                    <span>
                      N°1 <strong className="text-slate-900">{item.result1Time}</strong> (SAFE{' '}
                      <span className="text-blue-700">{formatMultiplier(item.result1.safe)}</span> · MOY{' '}
                      <span className="text-amber-700">{formatMultiplier(item.result1.moyenne)}</span> · RISQ{' '}
                      <span className="text-red-700">{formatMultiplier(item.result1.risque)}</span>)
                    </span>
                  </div>
                  <div className="text-emerald-700">
                    N°2 <strong className="text-slate-900">{item.result2Time}</strong> · SAFE : X5 / X10 / X20 / X50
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
        message="Cet enregistrement sera supprimé définitivement de l'historique ANALYSE VERT / DEAD."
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
