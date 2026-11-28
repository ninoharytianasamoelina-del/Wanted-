import React, { useState } from 'react';
import { Plane } from 'lucide-react';

interface AviatorWelcomeViewProps {
  onEnterModules: () => void;
}

export const AviatorWelcomeView: React.FC<AviatorWelcomeViewProps> = ({
  onEnterModules,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="flex flex-col items-center justify-center min-h-[calc(100dvh-11.5rem)] py-1 sm:py-3">
      <button
        type="button"
        onClick={onEnterModules}
        aria-label="Ouvrir l'espace des quatre modules Wanted"
        className="group relative w-full max-w-md mx-auto flex items-center justify-center rounded-2xl bg-black overflow-hidden cursor-pointer transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
      >
        {!imgFailed ? (
          <img
            src="/src/assets/images/aviator_welcome_card_1795901954321.jpg"
            alt="Aviator — Appuyez pour accéder aux modules Wanted"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-auto max-h-[72dvh] object-contain select-none"
          />
        ) : (
          <div className="w-full aspect-[3/4] max-h-[72dvh] rounded-2xl bg-black border-2 border-red-500 shadow-[0_0_28px_rgba(239,68,68,0.55)] flex flex-col items-center justify-center gap-6 p-6">
            <Plane className="h-20 w-20 text-red-500 -rotate-12" />
            <span className="font-display text-4xl font-extrabold italic tracking-wide text-red-500">
              Aviator
            </span>
          </div>
        )}
      </button>
    </section>
  );
};
