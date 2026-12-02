import { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function BlockTransitionBanner() {
  const phase = useGameStore((s) => s.phase);
  const blockBanner = useGameStore((s) => s.blockBanner);
  const dismissBlockBanner = useGameStore((s) => s.dismissBlockBanner);

  useEffect(() => {
    if (!blockBanner?.visible) return;
    const timer = window.setTimeout(() => {
      dismissBlockBanner();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [blockBanner, dismissBlockBanner]);

  if (phase !== 'PLAYING' || !blockBanner?.visible) {
    return null;
  }

  return (
    <div
      data-testid="block-transition-banner"
      className="pointer-events-none fixed inset-x-0 top-24 z-20 flex justify-center px-3 sm:top-20"
    >
      <div className="pointer-events-auto flex max-w-lg items-start gap-3 rounded-2xl border border-cyan-400/50 bg-slate-900/95 px-4 py-3 shadow-2xl shadow-cyan-950/60 backdrop-blur-md">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
        <div className="flex-1">
          <p className="text-xs font-extrabold text-cyan-300 uppercase">
            {blockBanner.title}
          </p>
          <p className="mt-0.5 text-xs text-slate-200">{blockBanner.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={dismissBlockBanner}
          aria-label="Cerrar aviso"
          className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
