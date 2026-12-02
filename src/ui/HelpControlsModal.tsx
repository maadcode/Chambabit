import { Bot, Coffee, Keyboard, MousePointerClick, Pizza, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function HelpControlsModal() {
  const isHelpOpen = useGameStore((s) => s.isHelpOpen);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);

  if (!isHelpOpen) {
    return null;
  }

  return (
    <div
      data-testid="help-controls-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-white">Controles y Reglas del Turno</h2>
          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            aria-label="Cerrar ayuda"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-slate-300">
          <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-800/50 p-3">
            <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
            <div>
              <p className="font-bold text-white">Teclado</p>
              <p className="mt-0.5">
                Usa <kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono">WASD</kbd> o las{' '}
                <kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono">Flechas</kbd> para caminar. Presiona{' '}
                <kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono">E</kbd> o{' '}
                <kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono">Espacio</kbd> cerca de una señal <strong className="text-amber-300">!</strong> para hablar.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-800/50 p-3">
            <MousePointerClick className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-bold text-white">Mouse o Pantalla Táctil</p>
              <p className="mt-0.5">
                Toca cualquier parte del suelo para caminar, o haz clic directo sobre una estación o en un ticket de la lista inferior para acercarte automáticamente.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-800/50 p-3">
            <Bot className="mt-0.5 h-5 w-5 shrink-0 text-violet-400" />
            <div>
              <p className="font-bold text-white">AURA (Copiloto IA)</p>
              <p className="mt-0.5">
                AURA siempre propone un atajo rápido. A veces realmente ahorra tiempo, y otras esconde trampas que explotan después. ¡Evalúa antes de aceptar!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-2.5">
              <p className="flex items-center gap-1 font-bold text-sky-300">
                <Coffee className="h-3.5 w-3.5" />
                Emergencia Austera
              </p>
              <p className="mt-1 text-[11px] text-slate-300">
                Si el presupuesto cae a $0 o menos, la oficina baja luces y aparece café frío.
              </p>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
              <p className="flex items-center gap-1 font-bold text-amber-300">
                <Pizza className="h-3.5 w-3.5" />
                Overtime Pizza
              </p>
              <p className="mt-1 text-[11px] text-slate-300">
                Pasadas las 06:00 PM cae la noche con lámparas cálidas y cajas de pizza.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setHelpOpen(false)}
          className="mt-5 w-full cursor-pointer rounded-xl bg-cyan-500 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-cyan-400"
        >
          Entendido, volver a la oficina
        </button>
      </div>
    </div>
  );
}
