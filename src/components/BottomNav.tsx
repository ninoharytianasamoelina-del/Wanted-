import React from 'react';
import { History, Home, Settings, ShieldCheck } from 'lucide-react';
import { AppRoute } from '../types';

interface BottomNavProps {
  currentRoute: AppRoute;
  safeModeActive: boolean;
  isDarkSplash: boolean;
  onNavigate: (route: AppRoute) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentRoute,
  safeModeActive,
  isDarkSplash,
  onNavigate,
}) => {
  const isHomeOrModule =
    currentRoute === 'home' ||
    currentRoute === 'modules' ||
    currentRoute === 'calculator' ||
    currentRoute === 'vert-dead' ||
    currentRoute === 'x3-minimum' ||
    currentRoute === 'analyse-rose';

  const items: {
    id: AppRoute;
    label: string;
    active: boolean;
    icon: React.ReactNode;
    accentLight: string;
    accentDark: string;
  }[] = [
    {
      id: 'home',
      label: 'Accueil',
      active: isHomeOrModule,
      icon: <Home className="h-5 w-5" />,
      accentLight: 'text-amber-600',
      accentDark: 'text-amber-400',
    },
    {
      id: 'history',
      label: 'Historique',
      active: currentRoute === 'history',
      icon: <History className="h-5 w-5" />,
      accentLight: 'text-emerald-600',
      accentDark: 'text-emerald-400',
    },
    {
      id: 'safe-mode',
      label: 'Safe Mode',
      active: currentRoute === 'safe-mode',
      icon: <ShieldCheck className="h-5 w-5" />,
      accentLight: safeModeActive ? 'text-blue-600' : 'text-sky-600',
      accentDark: safeModeActive ? 'text-blue-400' : 'text-sky-400',
    },
    {
      id: 'settings',
      label: 'Paramètres',
      active: currentRoute === 'settings' || currentRoute === 'admin',
      icon: <Settings className="h-5 w-5" />,
      accentLight: 'text-purple-600',
      accentDark: 'text-purple-400',
    },
  ];

  return (
    <nav
      aria-label="Navigation principale"
      className={`fixed bottom-0 left-0 right-0 z-40 backdrop-blur-md border-t pb-safe transition-colors ${
        isDarkSplash
          ? 'bg-[#07090e]/95 border-slate-800/90'
          : 'bg-white/95 border-slate-200'
      }`}
    >
      <div className="mx-auto max-w-6xl grid grid-cols-4 h-16 items-center">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 transition-colors px-1 ${
              item.active
                ? isDarkSplash
                  ? item.accentDark
                  : item.accentLight
                : isDarkSplash
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {item.icon}
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
};
