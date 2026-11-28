import React, { useState } from 'react';
import { ArrowLeft, Download, History, Trash2 } from 'lucide-react';
import {
  AnalyseRoseRecord,
  CalculatorRecord,
  ModuleId,
  VertDeadRecord,
  X3MinimumRecord,
} from '../types';
import { downloadJsonFile } from '../utils/storage';
import { formatIsoShort, formatMultiplier } from '../utils/time';
import { ConfirmModal } from './ConfirmModal';

interface GlobalHistoryViewProps {
  calculatorRecords: CalculatorRecord[];
  vertDeadRecords: VertDeadRecord[];
  x3MinimumRecords: X3MinimumRecord[];
  analyseRoseRecords: AnalyseRoseRecord[];
  onDeleteCalculator: (id: string) => void;
  onDeleteVertDead: (id: string) => void;
  onDeleteX3Minimum: (id: string) => void;
  onDeleteAnalyseRose: (id: string) => void;
  onClearModule: (moduleId: ModuleId) => void;
  onClearAll: () => void;
  onOpenModule: (moduleId: ModuleId) => void;
  onBackHome: () => void;
}

const TABS: { id: ModuleId; label: string; activeClass: string }[] = [
  {
    id: 'calculator',
    label: 'NINÔ CALCULATOR',
    activeClass: 'bg-amber-50 text-amber-800 border-amber-400',
  },
  {
    id: 'vert-dead',
    label: 'VERT / DEAD',
    activeClass: 'bg-emerald-50 text-emerald-800 border-emerald-400',
  },
  {
    id: 'x3-minimum',
    label: 'X3 MINIMUM',
    activeClass: 'bg-lime-50 text-lime-800 border-lime-500',
  },
  {
    id: 'analyse-rose',
    label: 'ANALYSE ROSE',
    activeClass: 'bg-purple-50 text-purple-800 border-purple-400',
  },
];

export const GlobalHistoryView: React.FC<GlobalHistoryViewProps> = ({
  calculatorRecords,
  vertDeadRecords,
  x3MinimumRecords,
  analyseRoseRecords,
  onDeleteCalculator,
  onDeleteVertDead,
  onDeleteX3Minimum,
  onDeleteAnalyseRose,
  onClearModule,
  onClearAll,
  onOpenModule,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState<ModuleId>('calculator');
  const [confirmState, setConfirmState] = useState<
    | { type: 'single'; moduleId: ModuleId; id: string }
    | { type: 'module'; moduleId: ModuleId }
    | { type: 'all' }
    | null
  >(null);

  const getCount = (id: ModuleId) => {
    switch (id) {
      case 'calculator':
        return calculatorRecords.length;
      case 'vert-dead':
        return vertDeadRecords.length;
      case 'x3-minimum':
        return x3MinimumRecords.length;
      case 'analyse-rose':
        return analyseRoseRecords.length;
    }
  };

  const totalAll =
    calculatorRecords.length +
    vertDeadRecords.length +
    x3MinimumRecords.length +
    analyseRoseRecords.length;

  const handleExportModule = () => {
    const payloadMap: Record<ModuleId, unknown> = {
      calculator: calculatorRecords,
      'vert-dead': vertDeadRecords,
      'x3-minimum': x3MinimumRecords,
      'analyse-rose': analyseRoseRecords,
    };
    downloadJsonFile(`nino-${activeTab}-historique.json`, {
      module: activeTab,
      exportedAt: new Date().toISOString(),
      records: payloadMap[activeTab],
    });
  };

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
          <History className="h-5 w-5" />
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-wide">
            Historique général
          </h1>
        </div>
      </div>

      {/* Sélecteur de module indépendant */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs font-display font-bold tracking-wide transition-colors flex items-center justify-between gap-2 ${
                isActive
                  ? tab.activeClass
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="truncate">{tab.label}</span>
              <span className="font-mono-tabular text-[11px] opacity-90 shrink-0">
                {getCount(tab.id)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Actions sur le module sélectionné */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="text-xs text-slate-600">
          Données séparées par module · Total plateforme :{' '}
          <strong className="font-mono-tabular text-slate-900">{totalAll}</strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportModule}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exporter ce module</span>
          </button>

          {getCount(activeTab) > 0 && (
            <button
              type="button"
              onClick={() => setConfirmState({ type: 'module', moduleId: activeTab })}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Vider ce module</span>
            </button>
          )}

          {totalAll > 0 && (
            <button
              type="button"
              onClick={() => setConfirmState({ type: 'all' })}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-red-600 text-xs font-semibold text-white hover:bg-red-500 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Tout effacer</span>
            </button>
          )}
        </div>
      </div>

      {/* Liste des enregistrements */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
        {getCount(activeTab) === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-slate-500">
              Aucun résultat enregistré pour ce module.
            </p>
            <button
              type="button"
              onClick={() => onOpenModule(activeTab)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 hover:border-amber-500"
            >
              Ouvrir le module
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeTab === 'calculator' &&
              calculatorRecords.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-slate-50 border border-amber-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs font-mono-tabular">
                    <div className="text-amber-800 font-semibold">
                      HEX {item.hex} · Réf {item.referenceTime} · Cand {item.candidateTime}
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm font-bold">
                      <span className="text-blue-700">SAFE {formatMultiplier(item.safe)}</span>
                      <span className="text-amber-700">MOY {formatMultiplier(item.moyenne)}</span>
                      <span className="text-red-700">RISQ {formatMultiplier(item.risque)}</span>
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      {formatIsoShort(item.createdAt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({ type: 'single', moduleId: 'calculator', id: item.id })
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>SUPPRIMER</span>
                  </button>
                </div>
              ))}

            {activeTab === 'vert-dead' &&
              vertDeadRecords.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-slate-50 border border-emerald-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs font-mono-tabular">
                    <div className="text-emerald-800 font-semibold">
                      Mult {formatMultiplier(item.multiplier)} · Départ {item.startTimeFormatted}
                    </div>
                    <div className="text-slate-700">
                      N°1 {item.result1Time} (SAFE {formatMultiplier(item.result1.safe)} / MOY{' '}
                      {formatMultiplier(item.result1.moyenne)} / RISQ{' '}
                      {formatMultiplier(item.result1.risque)})
                    </div>
                    <div className="text-emerald-700 font-semibold">
                      N°2 {item.result2Time} · SAFE : X5 / X10 / X20 / X50
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      {formatIsoShort(item.createdAt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({ type: 'single', moduleId: 'vert-dead', id: item.id })
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>SUPPRIMER</span>
                  </button>
                </div>
              ))}

            {activeTab === 'x3-minimum' &&
              x3MinimumRecords.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-slate-50 border border-lime-300 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs font-mono-tabular">
                    <div className="text-lime-800 font-semibold">
                      Mult {formatMultiplier(item.initialMultiplier)} · Départ {item.startTime}
                    </div>
                    <div className="text-slate-700">
                      N1 {item.timeN1} ({item.n1.x3} / {item.n1.x5}) · N2 {item.timeN2} ({item.n2.x3}{' '}
                      / {item.n2.x10})
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      {formatIsoShort(item.createdAt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({ type: 'single', moduleId: 'x3-minimum', id: item.id })
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>SUPPRIMER</span>
                  </button>
                </div>
              ))}

            {activeTab === 'analyse-rose' &&
              analyseRoseRecords.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-slate-50 border border-purple-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs font-mono-tabular">
                    <div className="text-purple-800 font-semibold">
                      Mult {formatMultiplier(item.multiplier)} · Base {item.startTimeHHMM} · Q=
                      {item.Q}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-700">
                      {item.slots.map((s) => (
                        <span key={s.label}>
                          {s.label} {s.time} ({formatMultiplier(s.safe)}/{formatMultiplier(s.risque)})
                        </span>
                      ))}
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      {formatIsoShort(item.createdAt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({ type: 'single', moduleId: 'analyse-rose', id: item.id })
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 inline-flex items-center justify-center gap-1.5 shrink-0"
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
        open={confirmState !== null}
        title={
          confirmState?.type === 'all'
            ? 'Effacer tout l’historique ?'
            : confirmState?.type === 'module'
            ? 'Vider l’historique du module ?'
            : 'Supprimer cet enregistrement ?'
        }
        message={
          confirmState?.type === 'all'
            ? 'Tous les enregistrements des quatre modules seront définitivement supprimés.'
            : confirmState?.type === 'module'
            ? 'Tous les enregistrements de ce module seront définitivement supprimés.'
            : 'Cet enregistrement sera définitivement supprimé.'
        }
        confirmLabel="SUPPRIMER"
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          if (!confirmState) return;
          if (confirmState.type === 'all') {
            onClearAll();
          } else if (confirmState.type === 'module') {
            onClearModule(confirmState.moduleId);
          } else {
            switch (confirmState.moduleId) {
              case 'calculator':
                onDeleteCalculator(confirmState.id);
                break;
              case 'vert-dead':
                onDeleteVertDead(confirmState.id);
                break;
              case 'x3-minimum':
                onDeleteX3Minimum(confirmState.id);
                break;
              case 'analyse-rose':
                onDeleteAnalyseRose(confirmState.id);
                break;
            }
          }
          setConfirmState(null);
        }}
      />
    </div>
  );
};
