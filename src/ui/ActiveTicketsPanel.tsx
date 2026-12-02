import { useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, Ticket } from 'lucide-react';
import { resolveStationId, STATION_PLACEMENTS } from '../config/officeLayout';
import { SPECIALTIES } from '../config/specialties';
import { useGameStore } from '../store/useGameStore';

export function ActiveTicketsPanel() {
  const phase = useGameStore((s) => s.phase);
  const currentBlock = useGameStore((s) => s.currentBlock);
  const activeScenarioIds = useGameStore((s) => s.activeScenarioIds);
  const getScenarioById = useGameStore((s) => s.getScenarioById);
  const [collapsed, setCollapsed] = useState(false);

  if (phase !== 'PLAYING' || activeScenarioIds.length === 0) {
    return null;
  }

  const handleGuideClick = (stationId: string) => {
    window.dispatchEvent(
      new CustomEvent('chambabit:walk-to-station', {
        detail: { stationId },
      }),
    );
  };

  return (
    <aside
      data-testid="active-tickets-panel"
      className="pointer-events-none fixed bottom-2 left-2 z-20 w-[calc(100%-1rem)] max-w-xs sm:bottom-4 sm:left-4"
    >
      <div className="pointer-events-auto overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/90 shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-slate-800/60"
        >
          <span className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-amber-300 uppercase">
            <Ticket className="h-4 w-4" />
            Tickets Activos ({activeScenarioIds.length}) · Bloque {currentBlock}
          </span>
          {collapsed ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {!collapsed && (
          <div className="max-h-52 space-y-1.5 overflow-y-auto border-t border-slate-800 p-2.5">
            {activeScenarioIds.map((id) => {
              const scenario = getScenarioById(id);
              if (!scenario) return null;

              const stationId = resolveStationId(scenario.stationId);
              const station = stationId ? STATION_PLACEMENTS[stationId] : undefined;
              const specMeta =
                scenario.specialty !== 'final' ? SPECIALTIES[scenario.specialty] : null;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleGuideClick(scenario.stationId)}
                  className="group flex w-full cursor-pointer items-start justify-between gap-2 rounded-xl border border-slate-700/70 bg-slate-800/60 p-2 text-left transition hover:border-cyan-400/60 hover:bg-slate-800"
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex items-center gap-1.5">
                      <span
                        className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                          specMeta
                            ? specMeta.tailwindBadge
                            : 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                        }`}
                      >
                        {specMeta ? specMeta.shortName : 'Cierre Final'}
                      </span>
                      <span className="truncate text-[11px] font-semibold text-slate-400">
                        {scenario.npcName}
                      </span>
                    </div>
                    <p className="line-clamp-1 text-xs font-semibold text-slate-100 group-hover:text-cyan-200">
                      {scenario.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                      <MapPin className="h-3 w-3 shrink-0 text-cyan-400" />
                      {station?.zoneName ?? 'Oficina'} (clic para ir)
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
