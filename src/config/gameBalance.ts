import { SPECIALTIES, SPECIALTY_ORDER, type SpecialtyId, type SpecialtyMeta } from './specialties';

export const GAME_BALANCE = {
  INITIAL_BUDGET: 10000,
  INITIAL_STABILITY: 80,
  MIN_STABILITY: 0,
  MAX_STABILITY: 100,
  START_MINUTES: 540, // 09:00 AM
  BLOCK_2_MIN_MINUTES: 750, // 12:30 PM
  BLOCK_3_MIN_MINUTES: 990, // 04:30 PM
  OVERTIME_THRESHOLD_MINUTES: 1080, // 06:00 PM
  AUSTERITY_BUDGET_THRESHOLD: 0,
} as const;

export type ChoiceKind = 'ia_blind_trust' | 'ia_critical_audit' | 'manual';

export interface ResolvedDecisionRecord {
  scenarioId: string;
  specialty: SpecialtyId | 'final';
  title: string;
  choiceId: string;
  choiceLabel: string;
  choiceKind: ChoiceKind;
  auraWasTrap: boolean;
  trapTriggered: boolean;
  timeDeltaMinutes: number;
  budgetDelta: number;
  stabilityDelta: number;
  feedback: string;
  hiddenConsequence?: string;
  learningNote: string;
  emittedDominoFlag?: string;
  author: {
    name: string;
    role?: string;
    linkedin?: string;
    anonymous?: boolean;
  };
}

export interface SurvivalBadge {
  id: 'turno_limpio' | 'emergencia_austera' | 'overtime_pizza';
  label: string;
  description: string;
  tone: 'emerald' | 'sky' | 'amber';
}

export interface AiProfileReport {
  id: 'auditor_critico' | 'arquitecto_pragmatico' | 'copiloto_dependiente' | 'explorador_cauteloso';
  title: string;
  summary: string;
  counts: Record<ChoiceKind, number>;
  trapsFallen: number;
  trapsAvoided: number;
  examples: string[];
}

export interface VocationalSummary {
  ranked: Array<{
    meta: SpecialtyMeta;
    rawScore: number;
    percent: number;
  }>;
  topTwo: [SpecialtyMeta, SpecialtyMeta];
  blindSpot: SpecialtyMeta;
  rpgTitle: string;
}

export function clampStability(value: number): number {
  return Math.max(
    GAME_BALANCE.MIN_STABILITY,
    Math.min(GAME_BALANCE.MAX_STABILITY, Math.round(value)),
  );
}

export function formatClockTime(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const hh = String(hours12).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  return `${hh}:${mm} ${period}`;
}

export function formatCurrency(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString('en-US')}`;
}

export function computeSurvivalBadges(params: {
  everEnteredAusterity: boolean;
  currentMinutes: number;
}): SurvivalBadge[] {
  const badges: SurvivalBadge[] = [];
  const isOvertime = params.currentMinutes > GAME_BALANCE.OVERTIME_THRESHOLD_MINUTES;

  if (!params.everEnteredAusterity && !isOvertime) {
    badges.push({
      id: 'turno_limpio',
      label: 'Turno Limpio',
      description: 'Cerraste antes de las 6:00 PM y sin quebrar el presupuesto del sprint.',
      tone: 'emerald',
    });
  }

  if (params.everEnteredAusterity) {
    badges.push({
      id: 'emergencia_austera',
      label: 'Emergencia Austera',
      description: 'Sobreviviste al modo café frío cuando el presupuesto cayó a $0 o menos.',
      tone: 'sky',
    });
  }

  if (isOvertime) {
    badges.push({
      id: 'overtime_pizza',
      label: 'Overtime Pizza',
      description: 'Te quedaste después de las 6:00 PM resolviendo el cierre entre cajas de pizza.',
      tone: 'amber',
    });
  }

  return badges;
}

export function computeAiProfile(history: ResolvedDecisionRecord[]): AiProfileReport {
  const counts: Record<ChoiceKind, number> = {
    ia_blind_trust: 0,
    ia_critical_audit: 0,
    manual: 0,
  };

  let trapsFallen = 0;
  let trapsAvoided = 0;
  const examples: string[] = [];

  for (const item of history) {
    counts[item.choiceKind] += 1;

    if (item.trapTriggered) {
      trapsFallen += 1;
      if (examples.length < 4) {
        examples.push(`Caíste en la trampa de AURA en «${item.title}».`);
      }
    } else if (item.auraWasTrap) {
      trapsAvoided += 1;
      if (examples.length < 4) {
        examples.push(`Esquivaste la trampa de AURA en «${item.title}».`);
      }
    } else if (item.choiceKind === 'ia_blind_trust' && examples.length < 4) {
      examples.push(`Aprovechaste bien el impulso rápido de AURA en «${item.title}».`);
    } else if (item.choiceKind === 'ia_critical_audit' && examples.length < 4) {
      examples.push(`Auditaste y mejoraste la sugerencia de AURA en «${item.title}».`);
    }
  }

  if (examples.length === 0 && history.length > 0) {
    examples.push(`Completaste ${history.length} incidentes manteniendo criterio propio.`);
  }

  if (
    (counts.ia_critical_audit >= 3 && trapsFallen === 0) ||
    (counts.ia_critical_audit > counts.ia_blind_trust &&
      counts.ia_critical_audit >= counts.manual &&
      trapsFallen <= 1)
  ) {
    return {
      id: 'auditor_critico',
      title: 'Auditor Crítico de IA',
      summary:
        'Usaste a AURA como herramienta de velocidad, pero verificaste supuestos clave antes de aceptar atajos riesgosos.',
      counts,
      trapsFallen,
      trapsAvoided,
      examples,
    };
  }

  if (
    counts.ia_blind_trust >= 3 ||
    (counts.ia_blind_trust > counts.ia_critical_audit && counts.ia_blind_trust >= counts.manual)
  ) {
    return {
      id: 'copiloto_dependiente',
      title: 'Copiloto Dependiente',
      summary:
        'Priorizaste la velocidad inmediata delegando en AURA. Aprendiste de primera mano por qué revisar la letra pequeña ahorra incendios.',
      counts,
      trapsFallen,
      trapsAvoided,
      examples,
    };
  }

  if (counts.manual >= 4 || (counts.manual > counts.ia_critical_audit && counts.manual > counts.ia_blind_trust)) {
    return {
      id: 'explorador_cauteloso',
      title: 'Explorador Cauteloso',
      summary:
        'Preferiste entender los problemas manualmente con el equipo antes que depender de respuestas automáticas.',
      counts,
      trapsFallen,
      trapsAvoided,
      examples,
    };
  }

  return {
    id: 'arquitecto_pragmatico',
    title: 'Arquitecto Pragmático',
    summary:
      'Equilibraste trabajo manual, criterio propio y apoyo puntual de IA según la urgencia de cada crisis.',
    counts,
    trapsFallen,
    trapsAvoided,
    examples,
  };
}

export function computeVocationalSummary(
  affinityScores: Record<SpecialtyId, number>,
): VocationalSummary {
  const maxRaw = Math.max(
    6,
    ...SPECIALTY_ORDER.map((id) => affinityScores[id] ?? 0),
  );

  const ranked = SPECIALTY_ORDER.map((id) => {
    const rawScore = affinityScores[id] ?? 0;
    const percent = Math.max(12, Math.min(100, Math.round((rawScore / maxRaw) * 100)));
    return {
      meta: SPECIALTIES[id],
      rawScore,
      percent,
    };
  }).sort((a, b) => b.rawScore - a.rawScore || a.meta.block - b.meta.block);

  const top1 = ranked[0].meta;
  const top2 = ranked[1].meta;
  const blindSpot = ranked[ranked.length - 1].meta;

  return {
    ranked,
    topTwo: [top1, top2],
    blindSpot,
    rpgTitle: `${top1.rpgTitle} · ${top2.shortName}`,
  };
}
