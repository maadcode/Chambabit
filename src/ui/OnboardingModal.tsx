import { useState, type FormEvent } from 'react';
import { Bot, Compass, Play, Sparkles, ShieldAlert } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function OnboardingModal() {
  const phase = useGameStore((s) => s.phase);
  const savedName = useGameStore((s) => s.playerName);
  const startShift = useGameStore((s) => s.startShift);

  const [nickname, setNickname] = useState(
    savedName === 'Trainee Anónimo' ? '' : savedName,
  );

  if (phase !== 'ONBOARDING') {
    return null;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    startShift(nickname);
  };

  return (
    <div
      data-testid="onboarding-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border-2 border-cyan-500/40 bg-slate-900 p-6 shadow-2xl shadow-cyan-950/50">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p className="font-mono text-xs font-bold tracking-widest text-cyan-400 uppercase">
              ChambaBit · Simulador Vocacional 2D
            </p>
            <h1 className="text-xl font-extrabold text-white sm:text-2xl">
              Mi primera chamba tech
            </h1>
          </div>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-slate-300">
          Hoy es tu primer día como <strong className="text-white">Trainee</strong> en una startup.
          Recorre la oficina, conversa con el equipo y resuelve crisis cotidianas —sin saber programar— para descubrir en qué áreas de tecnología brillas de verdad.
        </p>

        <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-700/80 bg-slate-800/60 p-3">
            <Compass className="mb-1.5 h-4 w-4 text-amber-400" />
            <p className="text-xs font-bold text-slate-100">Explora 7 áreas</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Gestión, Datos, UX, Dev, Infra, QA y Ciber.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700/80 bg-slate-800/60 p-3">
            <Bot className="mb-1.5 h-4 w-4 text-cyan-400" />
            <p className="text-xs font-bold text-slate-100">Cuidado con AURA</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Nuestra IA a veces acelera y otras esconde trampas.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700/80 bg-slate-800/60 p-3">
            <ShieldAlert className="mb-1.5 h-4 w-4 text-emerald-400" />
            <p className="text-xs font-bold text-slate-100">Sin Game Over</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Cada decisión construye tu Tarjeta RPG final.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="trainee-nickname"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Tu nombre o apodo para el fotocheck (opcional)
            </label>
            <input
              id="trainee-nickname"
              type="text"
              maxLength={24}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Ej. Alex, Dani, Trainee Pro... (vacío = Anónimo)"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>

          <button
            type="submit"
            data-testid="start-shift-btn"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:bg-cyan-400 active:scale-[0.99]"
          >
            <Play className="h-4 w-4 fill-current" />
            Empezar Turno (09:00 AM)
          </button>
        </form>
      </div>
    </div>
  );
}
