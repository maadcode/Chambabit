import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  DollarSign,
  HeartHandshake,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { sfx } from '../audio/sfx';
import { formatCurrency, type ChoiceKind } from '../config/gameBalance';
import { SPECIALTIES } from '../config/specialties';
import { useGameStore } from '../store/useGameStore';

const KIND_BADGE: Record<ChoiceKind, { label: string; style: string }> = {
  ia_blind_trust: {
    label: 'Atajo rápido IA',
    style: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
  },
  ia_critical_audit: {
    label: 'Auditar IA con criterio',
    style: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
  },
  manual: {
    label: 'Trabajo manual / humano',
    style: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
  },
};

export function IncidentModal() {
  const phase = useGameStore((s) => s.phase);
  const activeIncidentId = useGameStore((s) => s.activeIncidentId);
  const lastResolution = useGameStore((s) => s.lastResolution);
  const dominoFlags = useGameStore((s) => s.dominoFlags);
  const currentBlock = useGameStore((s) => s.currentBlock);
  const activeScenarioIds = useGameStore((s) => s.activeScenarioIds);
  const getScenarioById = useGameStore((s) => s.getScenarioById);
  const resolveActiveIncident = useGameStore((s) => s.resolveActiveIncident);
  const closeIncident = useGameStore((s) => s.closeIncident);

  const [auraHighlighted, setAuraHighlighted] = useState(false);

  if (phase !== 'PLAYING' || !activeIncidentId) {
    return null;
  }

  const scenario = getScenarioById(activeIncidentId);
  if (!scenario) {
    return null;
  }

  const specMeta =
    scenario.specialty !== 'final' ? SPECIALTIES[scenario.specialty] : null;

  const matchedDominoVariants =
    scenario.specialty === 'final'
      ? scenario.dominoVariants.filter((v) => dominoFlags.includes(v.flag))
      : [];

  const blindTrustChoice = scenario.choices.find(
    (c) => c.kind === 'ia_blind_trust',
  );

  const handleInspectAura = () => {
    sfx.play('sfx_aura_ping');
    setAuraHighlighted(true);
  };

  const handleSelectChoice = (choiceId: string) => {
    resolveActiveIncident(choiceId);
    setAuraHighlighted(false);
  };

  const handleContinue = () => {
    setAuraHighlighted(false);
    closeIncident();
  };

  const isFinalCompleted =
    lastResolution && currentBlock === 3 && activeScenarioIds.length === 0;

  return (
    <div
      data-testid="incident-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className={`rounded-lg border px-2.5 py-1 text-xs font-extrabold ${
                specMeta
                  ? specMeta.tailwindBadge
                  : 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
              }`}
            >
              {specMeta ? specMeta.name : 'Cierre Integrado · Bloque 3'}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            {scenario.npcName} · {scenario.npcRole}
          </span>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <h2 className="text-lg font-extrabold text-white sm:text-xl">
              {scenario.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {scenario.context}
            </p>
          </div>

          {/* Final Incident Domino Reactions */}
          {scenario.specialty === 'final' && (
            <div
              data-testid="final-domino-section"
              className="rounded-xl border border-violet-500/40 bg-violet-950/30 p-3.5"
            >
              {matchedDominoVariants.length > 0 ? (
                <div className="space-y-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300 uppercase">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Consecuencias acumuladas de tu jornada ({matchedDominoVariants.length})
                  </p>
                  {matchedDominoVariants.map((variant) => (
                    <div
                      key={variant.flag}
                      className="rounded-lg border border-rose-500/30 bg-rose-950/30 p-2.5 text-xs"
                    >
                      <p className="font-bold text-rose-200">{variant.headline}</p>
                      <p className="mt-0.5 text-slate-300">{variant.impactText}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300 uppercase">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    {scenario.defaultVariant.headline}
                  </p>
                  <p className="mt-1 text-xs text-slate-200">
                    {scenario.defaultVariant.impactText}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Before Resolution: AURA Tempting Prompt + 3 Choices */}
          {!lastResolution ? (
            <>
              {/* AURA Copilot Box */}
              <div
                className={`rounded-xl border p-4 transition ${
                  auraHighlighted
                    ? 'border-cyan-400 bg-cyan-950/40 shadow-lg shadow-cyan-500/15'
                    : 'border-cyan-500/40 bg-cyan-950/25'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bot className="h-5 w-5 text-cyan-300" />
                    <span className="font-mono text-xs font-extrabold tracking-wide text-cyan-300 uppercase">
                      Sugerencia de AURA (IA)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleInspectAura}
                    className="cursor-pointer rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
                  >
                    <Sparkles className="mr-1 inline h-3 w-3" />
                    Escuchar a AURA
                  </button>
                </div>

                <p className="mt-2 text-sm font-bold text-white">
                  {scenario.auraSuggestion.promptLabel}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-cyan-100/90">
                  "{scenario.auraSuggestion.pitch}"
                </p>

                {blindTrustChoice && (
                  <button
                    type="button"
                    data-testid="aura-autocomplete-btn"
                    onClick={() => handleSelectChoice(blindTrustChoice.id)}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow transition hover:bg-cyan-400"
                  >
                    <Zap className="h-3.5 w-3.5 fill-current" />
                    Autocompletar rápido con AURA ({blindTrustChoice.timeDeltaMinutes} min)
                  </button>
                )}
              </div>

              {/* 3 Structured Decision Cards */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  ¿Cómo decides responder? (Elige 1 de las 3 opciones)
                </p>

                {scenario.choices.map((choice) => {
                  const badge = KIND_BADGE[choice.kind];
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      data-testid={`choice-${choice.kind}`}
                      onClick={() => handleSelectChoice(choice.id)}
                      className="group w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-800/70 p-3.5 text-left transition hover:border-cyan-400/70 hover:bg-slate-800"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white group-hover:text-cyan-200">
                          {choice.label}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${badge.style}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {choice.description}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-amber-400" />
                          +{choice.timeDeltaMinutes} min
                        </span>
                        <span className="flex items-center gap-1">
                          <UserCheck className="h-3 w-3 text-cyan-400" />
                          {choice.kind === 'ia_blind_trust'
                            ? 'Rápido, sin auditar'
                            : choice.kind === 'ia_critical_audit'
                              ? 'IA verificada'
                              : 'Criterio 100% manual'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            /* Resolution Feedback + Trap Reveal + Learning Note */
            <div data-testid="incident-feedback" className="space-y-4">
              <div
                className={`rounded-xl border p-4 ${
                  lastResolution.trapTriggered
                    ? 'border-rose-500/50 bg-rose-950/40'
                    : 'border-emerald-500/50 bg-emerald-950/35'
                }`}
              >
                <div className="flex items-center gap-2">
                  {lastResolution.trapTriggered ? (
                    <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                  )}
                  <h3 className="text-sm font-extrabold text-white">
                    {lastResolution.trapTriggered
                      ? '¡Trampa de IA detectada después del clic!'
                      : 'Decisión registrada'}
                  </h3>
                </div>

                <p className="mt-2 text-sm leading-relaxed text-slate-100">
                  {lastResolution.feedback}
                </p>

                {lastResolution.trapTriggered && lastResolution.hiddenConsequence && (
                  <p className="mt-2 rounded-lg border border-rose-500/30 bg-rose-950/60 p-2.5 text-xs text-rose-200">
                    <strong>Lo que ocultaba AURA:</strong> {lastResolution.hiddenConsequence}
                  </p>
                )}

                {!lastResolution.trapTriggered &&
                  scenario.auraSuggestion.isTrap &&
                  lastResolution.choiceKind !== 'ia_blind_trust' && (
                    <p className="mt-2 rounded-lg border border-emerald-500/30 bg-emerald-950/60 p-2.5 text-xs text-emerald-200">
                      <strong>¡Bien esquivado!</strong> La propuesta rápida de AURA escondía una trampa:{' '}
                      {scenario.auraSuggestion.hiddenConsequence}
                    </p>
                  )}

                {/* Metrics Delta Pills */}
                <div className="mt-3 flex flex-wrap gap-2 font-mono text-xs font-bold">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 text-amber-300">
                    <Clock className="h-3.5 w-3.5" />
                    +{lastResolution.timeDeltaMinutes} min
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 ${
                      lastResolution.budgetDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    <DollarSign className="h-3.5 w-3.5" />
                    {lastResolution.budgetDelta >= 0 ? '+' : ''}
                    {formatCurrency(lastResolution.budgetDelta)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 ${
                      lastResolution.stabilityDelta >= 0 ? 'text-pink-300' : 'text-rose-300'
                    }`}
                  >
                    <HeartHandshake className="h-3.5 w-3.5" />
                    {lastResolution.stabilityDelta >= 0 ? '+' : ''}
                    {lastResolution.stabilityDelta}% moral
                  </span>
                </div>
              </div>

              {/* Learning Note */}
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300 uppercase">
                  <Lightbulb className="h-4 w-4" />
                  ¿Qué acabas de aprender sin darte cuenta?
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-amber-50/90 sm:text-sm">
                  {lastResolution.learningNote}
                </p>
              </div>

              <button
                type="button"
                data-testid="continue-after-incident-btn"
                onClick={handleContinue}
                className="w-full cursor-pointer rounded-xl bg-cyan-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400"
              >
                {isFinalCompleted
                  ? 'Ver mi Reporte Vocacional y Tarjeta RPG'
                  : 'Continuar jornada'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
