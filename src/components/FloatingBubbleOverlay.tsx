import React, { useEffect, useRef, useState } from 'react';
import { Minus, X } from 'lucide-react';
import {
  AnalyseRoseRecord,
  CalculatorRecord,
  GlowIntensity,
  ModuleId,
  VertDeadRecord,
  X3MinimumRecord,
} from '../types';
import { AnalyseRoseView } from './modules/AnalyseRoseView';
import { AnalyseVertDeadView } from './modules/AnalyseVertDeadView';
import { NinoCalculatorView } from './modules/NinoCalculatorView';
import { X3MinimumView } from './modules/X3MinimumView';

interface FloatingBubbleOverlayProps {
  enabled: boolean;
  safeModeActive: boolean;
  glowIntensity: GlowIntensity;
  calculatorRecords: CalculatorRecord[];
  vertDeadRecords: VertDeadRecord[];
  x3MinimumRecords: X3MinimumRecord[];
  analyseRoseRecords: AnalyseRoseRecord[];
  onAddCalculator: (r: CalculatorRecord) => void;
  onDeleteCalculator: (id: string) => void;
  onImportCalculator: (r: CalculatorRecord[]) => void;
  onAddVertDead: (r: VertDeadRecord) => void;
  onDeleteVertDead: (id: string) => void;
  onAddX3Minimum: (r: X3MinimumRecord) => void;
  onDeleteX3Minimum: (id: string) => void;
  onAddAnalyseRose: (r: AnalyseRoseRecord) => void;
  onDeleteAnalyseRose: (id: string) => void;
}

const MINI_TABS: { id: ModuleId; label: string; activeClass: string }[] = [
  { id: 'calculator', label: 'Calculator', activeClass: 'bg-amber-500 text-slate-950' },
  { id: 'vert-dead', label: 'Vert / Dead', activeClass: 'bg-emerald-600 text-white' },
  { id: 'x3-minimum', label: 'X3 Minimum', activeClass: 'bg-lime-500 text-slate-950' },
  { id: 'analyse-rose', label: 'Analyse Rose', activeClass: 'bg-purple-600 text-white' },
];

export const FloatingBubbleOverlay: React.FC<FloatingBubbleOverlayProps> = ({
  enabled,
  safeModeActive,
  glowIntensity,
  calculatorRecords,
  vertDeadRecords,
  x3MinimumRecords,
  analyseRoseRecords,
  onAddCalculator,
  onDeleteCalculator,
  onImportCalculator,
  onAddVertDead,
  onDeleteVertDead,
  onAddX3Minimum,
  onDeleteX3Minimum,
  onAddAnalyseRose,
  onDeleteAnalyseRose,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeModule, setActiveModule] = useState<ModuleId>('calculator');
  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== 'undefined' ? Math.max(12, window.innerWidth - 76) : 280,
    y: typeof window !== 'undefined' ? Math.max(90, window.innerHeight - 170) : 420,
  }));

  const draggingRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  useEffect(() => {
    const handleResize = () => {
      setPos((prev) => ({
        x: Math.min(Math.max(8, prev.x), Math.max(8, window.innerWidth - 68)),
        y: Math.min(Math.max(8, prev.y), Math.max(8, window.innerHeight - 130)),
      }));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!enabled) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.startX;
    const dy = e.clientY - draggingRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      draggingRef.current.moved = true;
    }
    const maxX = Math.max(8, window.innerWidth - 66);
    const maxY = Math.max(8, window.innerHeight - 126);
    setPos({
      x: Math.min(Math.max(8, draggingRef.current.origX + dx), maxX),
      y: Math.min(Math.max(8, draggingRef.current.origY + dy), maxY),
    });
  };

  const handlePointerUp = () => {
    const wasMoved = draggingRef.current.moved;
    draggingRef.current.active = false;
    if (!wasMoved) {
      setIsOpen((prev) => !prev);
    }
  };

  return (
    <>
      {/* Bulle ronde déplaçable (violet et doré avec couronne NINÔ) */}
      {!isOpen && (
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          style={{ left: `${pos.x}px`, top: `${pos.y}px`, touchAction: 'none' }}
          aria-label="Ouvrir la fenêtre flottante Wanted"
          title="Bulle flottante Wanted (déplaçable)"
          className="fixed z-50 h-14 w-14 rounded-full bg-gradient-to-br from-purple-700 via-violet-600 to-amber-500 p-0.5 nino-bubble-float cursor-grab active:cursor-grabbing flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <div className="h-full w-full rounded-full bg-gradient-to-b from-[#1e1035] to-[#120822] flex flex-col items-center justify-center border border-amber-300/60">
            <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6" aria-hidden="true">
              <defs>
                <linearGradient id="bubbleCrown" x1="4" y1="6" x2="32" y2="30" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="50%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#D97706" />
                </linearGradient>
              </defs>
              <path
                d="M5 25L3.5 11.5L11.5 17.5L18 7.5L24.5 17.5L32.5 11.5L31 25H5Z"
                fill="url(#bubbleCrown)"
                stroke="#FEF3C7"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <rect x="5" y="27" width="26" height="3" rx="1.5" fill="url(#bubbleCrown)" />
            </svg>
            <span className="font-display text-[7px] font-extrabold tracking-wider text-amber-300 leading-none">
              WANTED
            </span>
          </div>
        </button>
      )}

      {/* Fenêtre flottante interactive contenant les 4 modules complets */}
      {isOpen && (
        <div
          className="fixed inset-x-2 bottom-20 sm:inset-auto sm:right-5 sm:bottom-20 z-50 sm:w-[440px] max-h-[76dvh] rounded-2xl bg-white border-2 border-purple-400/70 shadow-2xl shadow-purple-900/20 flex flex-col overflow-hidden"
          role="dialog"
          aria-label="Fenêtre flottante Wanted"
        >
          {/* En-tête violet et doré */}
          <div className="bg-gradient-to-r from-purple-700 via-violet-600 to-amber-500 px-3.5 py-2.5 flex items-center justify-between gap-2 text-white shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-xs sm:text-sm font-extrabold tracking-wider truncate">
                WANTED FLOTTANT
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Réduire en bulle"
                title="Réduire en bulle"
                className="h-8 w-8 rounded-lg bg-black/20 hover:bg-black/35 flex items-center justify-center transition-colors"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fermer la fenêtre flottante"
                title="Fermer"
                className="h-8 w-8 rounded-lg bg-black/20 hover:bg-black/35 flex items-center justify-center transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Barre de navigation des 4 modules dans la fenêtre flottante */}
          <div className="grid grid-cols-4 gap-1 p-2 bg-slate-100 border-b border-slate-200 shrink-0">
            {MINI_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveModule(t.id)}
                className={`min-h-[38px] px-1.5 rounded-lg text-[11px] font-bold transition-colors truncate ${
                  activeModule === t.id
                    ? t.activeClass
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Contenu réel du module sélectionné (conserve calculs & données) */}
          <div className="flex-1 overflow-y-auto p-3 bg-[#f8fafc]">
            {activeModule === 'calculator' && (
              <NinoCalculatorView
                records={calculatorRecords}
                safeModeActive={safeModeActive}
                glowIntensity={glowIntensity}
                onAddRecord={onAddCalculator}
                onDeleteRecord={onDeleteCalculator}
                onImportRecords={onImportCalculator}
                onBackHome={() => setIsOpen(false)}
              />
            )}
            {activeModule === 'vert-dead' && (
              <AnalyseVertDeadView
                records={vertDeadRecords}
                safeModeActive={safeModeActive}
                glowIntensity={glowIntensity}
                onAddRecord={onAddVertDead}
                onDeleteRecord={onDeleteVertDead}
                onBackHome={() => setIsOpen(false)}
              />
            )}
            {activeModule === 'x3-minimum' && (
              <X3MinimumView
                records={x3MinimumRecords}
                glowIntensity={glowIntensity}
                onAddRecord={onAddX3Minimum}
                onDeleteRecord={onDeleteX3Minimum}
                onBackHome={() => setIsOpen(false)}
              />
            )}
            {activeModule === 'analyse-rose' && (
              <AnalyseRoseView
                records={analyseRoseRecords}
                safeModeActive={safeModeActive}
                glowIntensity={glowIntensity}
                onAddRecord={onAddAnalyseRose}
                onDeleteRecord={onDeleteAnalyseRose}
                onBackHome={() => setIsOpen(false)}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
};
