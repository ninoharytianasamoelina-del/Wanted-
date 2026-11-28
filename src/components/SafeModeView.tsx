import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import {
  AnalyseRoseRecord,
  CalculatorRecord,
  ModuleId,
  VertDeadRecord,
  X3MinimumRecord,
} from '../types';
import { formatMultiplier } from '../utils/time';

interface SafeModeViewProps {
  safeModeActive: boolean;
  onToggleSafeMode: (next: boolean) => void;
  calculatorRecords: CalculatorRecord[];
  vertDeadRecords: VertDeadRecord[];
  x3MinimumRecords: X3MinimumRecord[];
  analyseRoseRecords: AnalyseRoseRecord[];
  onOpenModule: (moduleId: ModuleId) => void;
  onBackHome: () => void;
}

export const SafeModeView: React.FC<SafeModeViewProps> = ({
  safeModeActive,
  onToggleSafeMode,
  calculatorRecords,
  vertDeadRecords,
  x3MinimumRecords,
  analyseRoseRecords,
  onOpenModule,
  onBackHome,
}) => {
  const latestCalc = calculatorRecords[0];
  const latestVd = vertDeadRecords[0];
  const latestX3 = x3MinimumRecords[0];
  const latestRose = analyseRoseRecords[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:border-blue-500 hover:text-blue-700 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l'accueil</span>
        </button>

        <div className="flex items-center gap-2 text-blue-700">
          <ShieldCheck className="h-5 w-5" />
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-wide">
            Safe Mode
          </h1>
        </div>
      </div>

      {/* Activation Safe Mode */}
      <div className="rounded-2xl bg-blue-50/75 cage-blue p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-blue-800">
            Priorité aux estimations SAFE
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed max-w-xl">
            Lorsque le Safe Mode est activé, l’interface met en avant les seuils prudents (SAFE) et
            atténue visuellement les paliers risqués sans modifier les formules de chaque module.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleSafeMode(!safeModeActive)}
          className={`min-h-[46px] px-5 py-2.5 rounded-xl font-display text-xs sm:text-sm font-extrabold tracking-wider transition-all whitespace-nowrap shrink-0 ${
            safeModeActive
              ? 'bg-blue-600 text-white hover:bg-blue-500'
              : 'border border-blue-300 bg-white text-blue-700 hover:bg-blue-50'
          }`}
        >
          {safeModeActive ? 'SAFE MODE : ACTIVÉ' : 'ACTIVER SAFE MODE'}
        </button>
      </div>

      {/* Synthèse des seuils SAFE par module */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white cage-gold p-4 flex flex-col justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-amber-700">NINÔ CALCULATOR</h3>
            <p className="text-xs text-slate-600 mt-1">
              Règle SAFE : √Z, plafond à 60% de Z, plancher à 1,10x, ajustement dès 3 résultats
              conservés avec multiplicateur.
            </p>
            <div className="mt-3 font-mono-tabular text-sm text-blue-700 font-bold">
              {latestCalc
                ? `Dernier SAFE : ${formatMultiplier(latestCalc.safe)} (${latestCalc.candidateTime})`
                : 'Aucun calcul conservé'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenModule('calculator')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-bold text-amber-800 hover:bg-amber-100"
          >
            Ouvrir NINÔ CALCULATOR
          </button>
        </div>

        <div className="rounded-2xl bg-white cage-green p-4 flex flex-col justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-emerald-700">ANALYSE VERT / DEAD</h3>
            <p className="text-xs text-slate-600 mt-1">
              N°1 (+7m10s) : SAFE entre 3,00x et 4,00x. N°2 (+10m20s) : paliers SAFE X5, X10, X20,
              X50.
            </p>
            <div className="mt-3 font-mono-tabular text-sm text-blue-700 font-bold">
              {latestVd
                ? `Dernier SAFE N°1 : ${formatMultiplier(latestVd.result1.safe)} (${latestVd.result1Time})`
                : 'Aucune analyse conservée'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenModule('vert-dead')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            Ouvrir ANALYSE VERT / DEAD
          </button>
        </div>

        <div className="rounded-2xl bg-white cage-neon-green p-4 flex flex-col justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-lime-700">X3 MINIMUM</h3>
            <p className="text-xs text-slate-600 mt-1">
              N°1 (+3m10s) : SAFE X3 et X5. N°2 (+2m20s après N1) : SAFE X3 et X10.
            </p>
            <div className="mt-3 font-mono-tabular text-sm text-lime-700 font-bold">
              {latestX3
                ? `Dernier N1 : ${latestX3.timeN1} (X3/X5) · N2 : ${latestX3.timeN2} (X3/X10)`
                : 'Aucune prédiction conservée'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenModule('x3-minimum')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-lime-400 bg-lime-50 text-xs font-bold text-lime-800 hover:bg-lime-100"
          >
            Ouvrir X3 MINIMUM
          </button>
        </div>

        <div className="rounded-2xl bg-white cage-violet p-4 flex flex-col justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-purple-700">ANALYSE ROSE</h3>
            <p className="text-xs text-slate-600 mt-1">
              Seuils SAFE : T1 à partir de 2,...x · T2 à partir de 3,...x · T3 à partir de 3,...x ·
              T4 à partir de 4,...x.
            </p>
            <div className="mt-3 font-mono-tabular text-sm text-purple-700 font-bold">
              {latestRose
                ? `Dernier T1 SAFE : ${formatMultiplier(latestRose.slots[0].safe)} (${latestRose.slots[0].time})`
                : 'Aucune analyse conservée'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenModule('analyse-rose')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-purple-300 bg-purple-50 text-xs font-bold text-purple-800 hover:bg-purple-100"
          >
            Ouvrir ANALYSE ROSE
          </button>
        </div>
      </div>
    </div>
  );
};
