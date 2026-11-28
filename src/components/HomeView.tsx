import React, { useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, Calculator, Shield, Sparkles, TrendingUp } from 'lucide-react';
import { GlowIntensity, ModuleId } from '../types';

interface HomeViewProps {
  glowIntensity: GlowIntensity;
  safeModeActive: boolean;
  isAdmin: boolean;
  counts: {
    calculator: number;
    vertDead: number;
    x3Minimum: number;
    analyseRose: number;
  };
  onOpenModule: (moduleId: ModuleId) => void;
  onBackToAviator: () => void;
  onOpenAdmin: () => void;
}

interface ModuleCardConfig {
  id: ModuleId;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  cageBase: string;
  cageIntense: string;
  titleColor: string;
  buttonStyle: string;
  fallbackIcon: React.ReactNode;
}

const MODULES: ModuleCardConfig[] = [
  {
    id: 'calculator',
    title: 'NINÔ CALCULATOR',
    description: 'Moteur 2⁵², décodage HEX, heure candidate et estimations SAFE / MOYENNE / RISQUÉ.',
    imageSrc: '/src/assets/images/module_nino_calculator_1795901114774.jpg',
    imageAlt: 'Illustration géométrique dorée du module NINÔ CALCULATOR',
    cageBase: 'cage-gold',
    cageIntense: 'cage-gold-intense',
    titleColor: 'text-amber-700',
    buttonStyle:
      'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 hover:from-amber-400 hover:to-yellow-300',
    fallbackIcon: <Calculator className="h-8 w-8 text-amber-600" />,
  },
  {
    id: 'vert-dead',
    title: 'ANALYSE VERT / DEAD',
    description: 'Horaires +7m10s et +10m20s avec seuils SAFE, MOYENNE, RISQUÉ et paliers X5 à X50.',
    imageSrc: '/src/assets/images/module_vert_dead_1795901114917.jpg',
    imageAlt: 'Illustration radar émeraude du module ANALYSE VERT / DEAD',
    cageBase: 'cage-green',
    cageIntense: 'cage-green-intense',
    titleColor: 'text-emerald-700',
    buttonStyle:
      'bg-gradient-to-r from-emerald-600 to-teal-500 text-white hover:from-emerald-500 hover:to-teal-400',
    fallbackIcon: <Activity className="h-8 w-8 text-emerald-600" />,
  },
  {
    id: 'x3-minimum',
    title: 'X3 MINIMUM',
    description: 'Séquences +3m10s et +2m20s axées sur les cibles SAFE X3, X5 et X10.',
    imageSrc: '/src/assets/images/module_x3_minimum_1795901114960.jpg',
    imageAlt: 'Illustration prismatique vert néon du module X3 MINIMUM',
    cageBase: 'cage-neon-green',
    cageIntense: 'cage-neon-green-intense',
    titleColor: 'text-lime-700',
    buttonStyle:
      'bg-gradient-to-r from-lime-400 to-green-400 text-slate-950 hover:from-lime-300 hover:to-green-300',
    fallbackIcon: <TrendingUp className="h-8 w-8 text-lime-600" />,
  },
  {
    id: 'analyse-rose',
    title: 'ANALYSE ROSE',
    description: 'Grille T1 à T4 avec calcul exact des secondes Q et formules SAFE / RISQUE.',
    imageSrc: '/src/assets/images/module_analyse_rose_1795901116344.jpg',
    imageAlt: 'Illustration prisme violet du module ANALYSE ROSE',
    cageBase: 'cage-violet',
    cageIntense: 'cage-violet-intense',
    titleColor: 'text-purple-700',
    buttonStyle:
      'bg-gradient-to-r from-purple-600 to-violet-500 text-white hover:from-purple-500 hover:to-violet-400',
    fallbackIcon: <Sparkles className="h-8 w-8 text-purple-600" />,
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  glowIntensity,
  safeModeActive,
  isAdmin,
  counts,
  onOpenModule,
  onBackToAviator,
  onOpenAdmin,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const getCount = (id: ModuleId): number => {
    switch (id) {
      case 'calculator':
        return counts.calculator;
      case 'vert-dead':
        return counts.vertDead;
      case 'x3-minimum':
        return counts.x3Minimum;
      case 'analyse-rose':
        return counts.analyseRose;
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToAviator}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-sm font-bold tracking-wider text-red-700 hover:bg-red-100 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>RETOUR</span>
        </button>

        <div className="flex items-center gap-2.5">
          {safeModeActive && (
            <span className="text-xs font-semibold text-blue-700 whitespace-nowrap">
              Safe Mode activé · Priorité aux cibles SAFE
            </span>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors whitespace-nowrap"
            >
              <Shield className="h-4 w-4" />
              <span>Admin</span>
            </button>
          )}
        </div>
      </div>

      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          Modules d'analyse
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Quatre moteurs indépendants prêts pour vos calculs et sauvegardes.
        </p>
      </div>

      {/* Grille 2x2 stricte : Ligne 1 (Calculator + Vert/Dead), Ligne 2 (X3 Minimum + Analyse Rose) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        {MODULES.map((mod) => {
          const cageClass =
            glowIntensity === 'intense'
              ? mod.cageIntense
              : glowIntensity === 'subtle'
              ? 'border border-slate-200 shadow-sm'
              : mod.cageBase;
          const recordCount = getCount(mod.id);
          const imgFailed = failedImages[mod.id];

          return (
            <div
              key={mod.id}
              role="button"
              tabIndex={0}
              onClick={() => onOpenModule(mod.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenModule(mod.id);
                }
              }}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white transition-transform duration-150 active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${cageClass}`}
            >
              {/* Illustration */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950">
                {!imgFailed ? (
                  <img
                    src={mod.imageSrc}
                    alt={mod.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((prev) => ({ ...prev, [mod.id]: true }))}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-100">
                    {mod.fallbackIcon}
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex flex-1 flex-col justify-between p-3 sm:p-4 gap-3">
                <div>
                  <h2
                    className={`font-display text-sm sm:text-base font-extrabold tracking-wide leading-tight ${mod.titleColor}`}
                  >
                    {mod.title}
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {mod.description}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="text-[11px] font-mono-tabular text-slate-500">
                    {recordCount} {recordCount > 1 ? 'enregistrements' : 'enregistrement'}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenModule(mod.id);
                    }}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl font-display text-xs sm:text-sm font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${mod.buttonStyle}`}
                  >
                    <span>ACCÉDER</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
