import React, { useEffect, useState } from 'react';
import {
  Activity,
  Calculator,
  Clock,
  History,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Radio,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { AppRoute, ModuleId } from '../types';
import { formatDateToHMS } from '../utils/time';
import { NinoLogo } from './NinoLogo';

interface HeaderProps {
  currentRoute: AppRoute;
  safeModeActive: boolean;
  isDarkSplash: boolean;
  userRole: 'admin' | 'user' | null;
  userName: string | null;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => Promise<void>;
}

const MODULE_DRAWER_ITEMS: { id: ModuleId; label: string; colorClass: string; icon: React.ReactNode }[] = [
  {
    id: 'calculator',
    label: 'NINÔ CALCULATOR',
    colorClass: 'text-amber-700',
    icon: <Calculator className="h-4 w-4 text-amber-600" />,
  },
  {
    id: 'vert-dead',
    label: 'ANALYSE VERT / DEAD',
    colorClass: 'text-emerald-700',
    icon: <Activity className="h-4 w-4 text-emerald-600" />,
  },
  {
    id: 'x3-minimum',
    label: 'X3 MINIMUM',
    colorClass: 'text-lime-700',
    icon: <TrendingUp className="h-4 w-4 text-lime-600" />,
  },
  {
    id: 'analyse-rose',
    label: 'ANALYSE ROSE',
    colorClass: 'text-purple-700',
    icon: <Sparkles className="h-4 w-4 text-purple-600" />,
  },
];

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  safeModeActive,
  isDarkSplash,
  userRole,
  userName,
  onNavigate,
  onLogout,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSelectRoute = (route: AppRoute) => {
    onNavigate(route);
    setDrawerOpen(false);
  };

  return (
    <>
      <header
        className={`w-full border-b transition-colors ${
          isDarkSplash
            ? 'border-slate-800/80 bg-[#07090e]/95 text-slate-100'
            : 'border-slate-200 bg-white/95 text-slate-900 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto max-w-6xl px-3 sm:px-6 py-2.5">
          <div className="flex items-center justify-between gap-2">
            {/* Left: NINÔ Crown Logo + Platform Title */}
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-xl py-1 pr-2 min-w-0"
            >
              <NinoLogo compact darkSurface={isDarkSplash} />
              <div className="hidden xs:flex sm:flex flex-col min-w-0">
                <span
                  className={`font-display text-[11px] sm:text-xs font-bold tracking-[0.12em] truncate ${
                    isDarkSplash ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  ALL-IN-ONE ANALYSIS PLATFORM
                </span>
                <span
                  className={`text-[11px] truncate ${
                    isDarkSplash ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  Analyse • Calcule • Prédit
                </span>
              </div>
            </button>

            {/* Right: EN LIGNE indicator, Digital Clock HH:MM:SS, Hamburger Menu */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div
                className={`flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap ${
                  isDarkSplash ? 'text-emerald-400' : 'text-emerald-600'
                }`}
              >
                <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>EN LIGNE</span>
              </div>

              <span className={isDarkSplash ? 'text-slate-700' : 'text-slate-300'} aria-hidden="true">
                ·
              </span>

              <div
                className={`flex items-center gap-1.5 font-mono-tabular text-xs sm:text-sm font-semibold whitespace-nowrap ${
                  isDarkSplash ? 'text-amber-300' : 'text-amber-700'
                }`}
                aria-label="Horloge numérique"
              >
                <Clock className="h-3.5 w-3.5 hidden sm:inline opacity-80" aria-hidden="true" />
                <span>{formatDateToHMS(now)}</span>
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Ouvrir le menu"
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors ${
                  isDarkSplash
                    ? 'border-slate-800 bg-slate-900/90 text-slate-200 hover:border-amber-500/50'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-amber-500 hover:bg-amber-50'
                }`}
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Mobile compact subtitle */}
          <div
            className={`flex sm:hidden items-center justify-between gap-2 pt-1.5 mt-1.5 border-t text-[11px] ${
              isDarkSplash ? 'border-slate-800/60' : 'border-slate-100'
            }`}
          >
            <span
              className={`font-display font-semibold tracking-wider truncate ${
                isDarkSplash ? 'text-slate-200' : 'text-slate-800'
              }`}
            >
              ALL-IN-ONE ANALYSIS PLATFORM
            </span>
            <span
              className={`whitespace-nowrap shrink-0 ${
                isDarkSplash ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Analyse • Calcule • Prédit
            </span>
          </div>
        </div>
      </header>

      {/* Slide-over Hamburger Menu Drawer (White modern design) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-xs h-full bg-white border-l border-slate-200 flex flex-col justify-between p-5 overflow-y-auto text-slate-900">
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
                <NinoLogo />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Fermer le menu"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {userName && (
                <div className="mb-4 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-600">
                  Connecté : <strong className="text-slate-900">{userName}</strong>
                  {userRole === 'admin' ? ' · Propriétaire' : ' · Accès autorisé'}
                </div>
              )}

              <div className="space-y-1.5 mb-5">
                <p className="text-xs font-medium text-slate-500 px-2 pb-1">Navigation</p>
                <button
                  type="button"
                  onClick={() => handleSelectRoute('home')}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors ${
                    currentRoute === 'home'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Home className="h-4 w-4" />
                  <span>Accueil (Aviator)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectRoute('modules')}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors ${
                    currentRoute === 'modules'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span>Espace 4 Modules</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectRoute('history')}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors ${
                    currentRoute === 'history'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <History className="h-4 w-4" />
                  <span>Historique général</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectRoute('safe-mode')}
                  className={`w-full min-h-[44px] flex items-center justify-between px-3 rounded-xl text-sm font-medium transition-colors ${
                    currentRoute === 'safe-mode'
                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Safe Mode</span>
                  </span>
                  <span className={`text-xs font-semibold ${safeModeActive ? 'text-blue-600' : 'text-slate-400'}`}>
                    {safeModeActive ? 'ACTIF' : 'INACTIF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectRoute('settings')}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors ${
                    currentRoute === 'settings'
                      ? 'bg-purple-50 text-purple-800 border border-purple-200'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Settings className="h-4 w-4" />
                  <span>Paramètres</span>
                </button>

                {userRole === 'admin' && (
                  <button
                    type="button"
                    onClick={() => handleSelectRoute('admin')}
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-bold transition-colors ${
                      currentRoute === 'admin'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    <Shield className="h-4 w-4" />
                    <span>Espace Administrateur</span>
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500 px-2 pb-1">Modules d'analyse</p>
                {MODULE_DRAWER_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectRoute(item.id)}
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-semibold transition-colors ${
                      currentRoute === item.id
                        ? 'bg-slate-100 border border-slate-300 text-slate-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.icon}
                    <span className={item.colorClass}>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 mt-6 border-t border-slate-200 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  void onLogout();
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Déconnexion</span>
              </button>
              <p className="text-xs italic text-slate-500 text-center">
                « C'est pas facile mais on va y arriver »
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
