import { forwardRef } from 'react';
import { Award, Bot, Clock, DollarSign, HeartHandshake, Sparkles } from 'lucide-react';
import {
  formatClockTime,
  formatCurrency,
  type AiProfileReport,
  type SurvivalBadge,
  type VocationalSummary,
} from '../config/gameBalance';
import type { SpecialtyId } from '../config/specialties';
import { SpecialtyRadarChart } from './SpecialtyRadarChart';

interface RpgCardProps {
  playerName: string;
  summary: VocationalSummary;
  aiProfile: AiProfileReport;
  badges: SurvivalBadge[];
  affinityScores: Record<SpecialtyId, number>;
  currentMinutes: number;
  budget: number;
  stability: number;
}

export const RpgCard = forwardRef<HTMLDivElement, RpgCardProps>(function RpgCard(
  {
    playerName,
    summary,
    aiProfile,
    badges,
    affinityScores,
    currentMinutes,
    budget,
    stability,
  },
  ref,
) {
  const [top1, top2] = summary.topTwo;

  return (
    <div
      ref={ref}
      data-testid="rpg-card"
      className="w-full max-w-full overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-slate-950 p-5 text-slate-100"
      style={{
        backgroundImage:
          'radial-gradient(circle at top right, rgba(34, 211, 238, 0.16), transparent 45%), radial-gradient(circle at bottom left, rgba(245, 158, 11, 0.12), transparent 50%)',
      }}
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3.5">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-widest text-cyan-400 uppercase">
            ChambaBit · Tarjeta Vocacional RPG
          </p>
          <h3 className="mt-0.5 text-xl font-black text-white">{playerName}</h3>
          <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            {summary.rpgTitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {badges.map((badge) => (
            <span
              key={badge.id}
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200"
            >
              <Award className="h-3 w-3" />
              {badge.label}
            </span>
          ))}
        </div>
      </div>

      {/* Middle Body: Radar + Top 2 */}
      <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/75 p-2">
          <SpecialtyRadarChart
            affinityScores={affinityScores}
            topTwoIds={[top1.id, top2.id]}
            compact
          />
        </div>

        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border border-cyan-500/30 bg-slate-900/80 p-3">
            <p className="font-mono text-[10px] font-bold text-cyan-300 uppercase">
              Top 2 Afinidad Natural
            </p>
            <div className="mt-1.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-white">
                <span>1. {top1.name}</span>
                <span className="font-mono text-amber-300">
                  {summary.ranked[0].percent}%
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                <span>2. {top2.name}</span>
                <span className="font-mono text-cyan-300">
                  {summary.ranked[1].percent}%
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <p className="font-mono text-[10px] font-bold text-slate-400 uppercase">
              Área Ciega (Por explorar)
            </p>
            <p className="mt-1 text-xs font-bold text-slate-200">
              {summary.blindSpot.name}
            </p>
          </div>

          <div className="rounded-xl border border-violet-500/35 bg-violet-950/30 p-3">
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-violet-300 uppercase">
              <Bot className="h-3.5 w-3.5" />
              Perfil ante la IA
            </p>
            <p className="mt-1 text-xs font-extrabold text-white">{aiProfile.title}</p>
          </div>
        </div>
      </div>

      {/* Footer Metrics */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 font-mono text-[11px] text-slate-300">
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-amber-400" />
          Cierre: {formatClockTime(currentMinutes)}
        </span>
        <span className="flex items-center gap-1">
          <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
          Presupuesto: {formatCurrency(budget)}
        </span>
        <span className="flex items-center gap-1">
          <HeartHandshake className="h-3.5 w-3.5 text-pink-400" />
          Moral: {stability}%
        </span>
      </div>
    </div>
  );
});
