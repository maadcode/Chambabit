import {
  Clock,
  Coffee,
  DollarSign,
  HeartHandshake,
  HelpCircle,
  Pizza,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatClockTime, formatCurrency } from '../config/gameBalance';
import { useGameStore } from '../store/useGameStore';

export function HudTopBar() {
  const phase = useGameStore((s) => s.phase);
  const playerName = useGameStore((s) => s.playerName);
  const currentBlock = useGameStore((s) => s.currentBlock);
  const currentMinutes = useGameStore((s) => s.currentMinutes);
  const budget = useGameStore((s) => s.budget);
  const stability = useGameStore((s) => s.stability);
  const isAusterityMode = useGameStore((s) => s.isAusterityMode);
  const isOvertimeMode = useGameStore((s) => s.isOvertimeMode);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);
  const restartShift = useGameStore((s) => s.restartShift);

  if (phase === 'ONBOARDING') {
    return null;
  }

  const blockLabel =
    currentBlock === 1
      ? 'Bloque 1/3 · Mañana'
      : currentBlock === 2
        ? 'Bloque 2/3 · Tarde'
        : 'Bloque 3/3 · Cierre';

  const stabilityBarColor =
    stability >= 65
      ? 'bg-emerald-400'
      : stability >= 35
        ? 'bg-amber-400'
        : 'bg-rose-500';

  return (
    <header
      data-testid="hud-top-bar"
      className="pointer-events-none fixed inset-x-0 top-0 z-30 p-2 sm:p-3"
    >
      <div className="pointer-events-auto mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 shadow-xl backdrop-blur-md">
        {/* Identity & Block */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15 font-mono text-xs font-black text-cyan-300">
            CB
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="max-w-[120px] truncate text-xs font-bold text-white sm:max-w-[160px] sm:text-sm">
                {playerName}
              </span>
              <span className="rounded-md border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                {blockLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Core Metrics */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Clock */}
          <div
            data-testid="hud-clock"
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold ${
              isOvertimeMode
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-slate-700 bg-slate-800/90 text-slate-100'
            }`}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span className="font-mono">{formatClockTime(currentMinutes)}</span>
          </div>

          {/* Budget */}
          <div
            data-testid="hud-budget"
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${
              isAusterityMode
                ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-800/90 text-emerald-300'
            }`}
          >
            <DollarSign className="h-3.5 w-3.5 shrink-0" />
            <span className="font-mono">{formatCurrency(budget)}</span>
          </div>

          {/* Stability */}
          <div
            data-testid="hud-stability"
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-2.5 py-1 text-xs font-bold text-slate-100"
          >
            <HeartHandshake className="h-3.5 w-3.5 shrink-0 text-pink-400" />
            <span className="font-mono">{stability}%</span>
            <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-slate-700 sm:block">
              <div
                className={`h-full transition-all duration-300 ${stabilityBarColor}`}
                style={{ width: `${stability}%` }}
              />
            </div>
          </div>

          {/* Dynamic Mode Badges */}
          {isAusterityMode && (
            <span
              data-testid="badge-austerity"
              className="inline-flex items-center gap-1 rounded-full border border-sky-400/50 bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-200"
            >
              <Coffee className="h-3 w-3" />
              Emergencia Austera
            </span>
          )}
          {isOvertimeMode && (
            <span
              data-testid="badge-overtime"
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200"
            >
              <Pizza className="h-3 w-3" />
              Overtime Pizza
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
            title={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
            className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 p-1.5 text-slate-300 transition hover:border-cyan-500/50 hover:text-white"
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Controles y ayuda"
            title="Controles y ayuda"
            className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 p-1.5 text-slate-300 transition hover:border-cyan-500/50 hover:text-white"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={restartShift}
            aria-label="Reiniciar turno"
            title="Reiniciar turno con nuevos escenarios"
            className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 p-1.5 text-slate-300 transition hover:border-amber-500/50 hover:text-amber-300"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
