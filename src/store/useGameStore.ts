import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sfx } from '../audio/sfx';
import {
  clampStability,
  GAME_BALANCE,
  type ChoiceKind,
  type ResolvedDecisionRecord,
} from '../config/gameBalance';
import { resolveStationId } from '../config/officeLayout';
import {
  BLOCK_SPECIALTIES,
  getSpecialtyByStation,
  SPECIALTY_ORDER,
  type SpecialtyId,
  type StationId,
} from '../config/specialties';
import { drawShiftScenarios } from '../content/scenarioLoader';
import type {
  AnyScenario,
  BaseScenario,
  FinalScenario,
} from '../content/scenarioSchema';
import { trackEvent } from '../utils/analytics';

export type GamePhase = 'ONBOARDING' | 'PLAYING' | 'REPORT';

export interface BlockBannerInfo {
  visible: boolean;
  block: 1 | 2 | 3;
  title: string;
  subtitle: string;
}

export interface LastResolutionSummary {
  scenarioId: string;
  choiceId: string;
  choiceKind: ChoiceKind;
  feedback: string;
  trapTriggered: boolean;
  hiddenConsequence?: string;
  learningNote: string;
  timeDeltaMinutes: number;
  budgetDelta: number;
  stabilityDelta: number;
}

export interface GameStateData {
  schemaVersion: 1;
  phase: GamePhase;
  playerName: string;
  currentBlock: 1 | 2 | 3;
  currentMinutes: number;
  budget: number;
  stability: number;
  isAusterityMode: boolean;
  everEnteredAusterity: boolean;
  isOvertimeMode: boolean;
  everEnteredOvertime: boolean;
  isMuted: boolean;
  isHelpOpen: boolean;
  blockBanner: BlockBannerInfo | null;
  drawnScenarios: Record<SpecialtyId, BaseScenario>;
  finalScenario: FinalScenario;
  activeScenarioIds: string[];
  resolvedScenarioIds: string[];
  activeIncidentId: string | null;
  lastResolution: LastResolutionSummary | null;
  resolvedHistory: ResolvedDecisionRecord[];
  dominoFlags: string[];
  appliedDominoPenalties: boolean;
  affinityScores: Record<SpecialtyId, number>;
}

export interface GameStoreActions {
  startShift: (playerName?: string) => void;
  restartShift: () => void;
  returnToOnboarding: () => void;
  openIncident: (stationOrScenarioId: string) => boolean;
  resolveActiveIncident: (choiceId: string) => boolean;
  closeIncident: () => void;
  dismissBlockBanner: () => void;
  toggleMute: () => void;
  setHelpOpen: (open: boolean) => void;
  getScenarioById: (scenarioId: string) => AnyScenario | null;
  getActiveScenarioForStation: (stationId: string) => AnyScenario | null;
  forceAusterity: () => void;
  forceOvertime: () => void;
  completeCurrentBlock: (preferredKind?: ChoiceKind) => void;
}

export type GameStore = GameStateData & GameStoreActions;
export type PersistedGameState = Omit<GameStateData, 'isHelpOpen' | 'blockBanner'>;

function createEmptyAffinityScores(): Record<SpecialtyId, number> {
  return {
    gestion: 0,
    datos: 0,
    ux: 0,
    dev: 0,
    infra: 0,
    qa: 0,
    ciber: 0,
  };
}

function createInitialShiftState(playerName = 'Trainee Anónimo', phase: GamePhase = 'ONBOARDING'): GameStateData {
  const { drawnScenarios, finalScenario } = drawShiftScenarios();
  const block1Ids = BLOCK_SPECIALTIES[1].map((spec) => drawnScenarios[spec].id);

  return {
    schemaVersion: 1,
    phase,
    playerName: playerName.trim() || 'Trainee Anónimo',
    currentBlock: 1,
    currentMinutes: GAME_BALANCE.START_MINUTES,
    budget: GAME_BALANCE.INITIAL_BUDGET,
    stability: GAME_BALANCE.INITIAL_STABILITY,
    isAusterityMode: false,
    everEnteredAusterity: false,
    isOvertimeMode: false,
    everEnteredOvertime: false,
    isMuted: false,
    isHelpOpen: false,
    blockBanner: null,
    drawnScenarios,
    finalScenario,
    activeScenarioIds: block1Ids,
    resolvedScenarioIds: [],
    activeIncidentId: null,
    lastResolution: null,
    resolvedHistory: [],
    dominoFlags: [],
    appliedDominoPenalties: false,
    affinityScores: createEmptyAffinityScores(),
  };
}

function extractPersistedState(state: GameStateData): PersistedGameState {
  return {
    schemaVersion: state.schemaVersion,
    phase: state.phase,
    playerName: state.playerName,
    currentBlock: state.currentBlock,
    currentMinutes: state.currentMinutes,
    budget: state.budget,
    stability: state.stability,
    isAusterityMode: state.isAusterityMode,
    everEnteredAusterity: state.everEnteredAusterity,
    isOvertimeMode: state.isOvertimeMode,
    everEnteredOvertime: state.everEnteredOvertime,
    isMuted: state.isMuted,
    drawnScenarios: state.drawnScenarios,
    finalScenario: state.finalScenario,
    activeScenarioIds: state.activeScenarioIds,
    resolvedScenarioIds: state.resolvedScenarioIds,
    activeIncidentId: state.activeIncidentId,
    lastResolution: state.lastResolution,
    resolvedHistory: state.resolvedHistory,
    dominoFlags: state.dominoFlags,
    appliedDominoPenalties: state.appliedDominoPenalties,
    affinityScores: state.affinityScores,
  };
}

function isValidPersistedState(raw: unknown): raw is PersistedGameState {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const candidate = raw as Partial<PersistedGameState>;
  if (candidate.schemaVersion !== 1) return false;
  if (
    candidate.phase !== 'ONBOARDING' &&
    candidate.phase !== 'PLAYING' &&
    candidate.phase !== 'REPORT'
  ) {
    return false;
  }
  if (
    candidate.currentBlock !== 1 &&
    candidate.currentBlock !== 2 &&
    candidate.currentBlock !== 3
  ) {
    return false;
  }
  if (typeof candidate.playerName !== 'string') return false;
  if (
    typeof candidate.currentMinutes !== 'number' ||
    !Number.isFinite(candidate.currentMinutes) ||
    typeof candidate.budget !== 'number' ||
    !Number.isFinite(candidate.budget) ||
    typeof candidate.stability !== 'number' ||
    !Number.isFinite(candidate.stability)
  ) {
    return false;
  }
  if (
    !Array.isArray(candidate.activeScenarioIds) ||
    !Array.isArray(candidate.resolvedScenarioIds) ||
    !Array.isArray(candidate.resolvedHistory) ||
    !Array.isArray(candidate.dominoFlags)
  ) {
    return false;
  }
  if (!candidate.drawnScenarios || typeof candidate.drawnScenarios !== 'object') {
    return false;
  }
  for (let i = 0; i < SPECIALTY_ORDER.length; i++) {
    const spec = SPECIALTY_ORDER[i];
    const scenario = candidate.drawnScenarios[spec];
    if (
      !scenario ||
      typeof scenario.id !== 'string' ||
      scenario.specialty !== spec ||
      !Array.isArray(scenario.choices)
    ) {
      return false;
    }
  }
  if (
    !candidate.finalScenario ||
    typeof candidate.finalScenario.id !== 'string' ||
    candidate.finalScenario.specialty !== 'final' ||
    !Array.isArray(candidate.finalScenario.choices)
  ) {
    return false;
  }
  if (!candidate.affinityScores || typeof candidate.affinityScores !== 'object') {
    return false;
  }
  for (let i = 0; i < SPECIALTY_ORDER.length; i++) {
    const val = candidate.affinityScores[SPECIALTY_ORDER[i]];
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return false;
    }
  }
  return true;
}

function computeBlockTransition(state: GameStateData): Partial<GameStateData> {
  if (state.activeScenarioIds.length > 0) {
    return {};
  }

  if (state.currentBlock === 1) {
    const nextMinutes = Math.max(state.currentMinutes, GAME_BALANCE.BLOCK_2_MIN_MINUTES);
    const nextOvertime = nextMinutes > GAME_BALANCE.OVERTIME_THRESHOLD_MINUTES;
    const block2Ids = BLOCK_SPECIALTIES[2].map((spec) => state.drawnScenarios[spec].id);
    sfx.play('sfx_block_advance');
    return {
      currentBlock: 2,
      currentMinutes: nextMinutes,
      isOvertimeMode: nextOvertime,
      everEnteredOvertime: state.everEnteredOvertime || nextOvertime,
      activeScenarioIds: block2Ids,
      blockBanner: {
        visible: true,
        block: 2,
        title: 'Bloque 2 — Tarde (12:30 PM)',
        subtitle:
          'Se activaron 4 crisis técnicas: Dev, Cuarto de Servidores, Lab QA y Centro Ciber.',
      },
    };
  }

  if (state.currentBlock === 2) {
    const nextMinutes = Math.max(state.currentMinutes, GAME_BALANCE.BLOCK_3_MIN_MINUTES);
    const nextOvertime = nextMinutes > GAME_BALANCE.OVERTIME_THRESHOLD_MINUTES;
    sfx.play('sfx_block_advance');
    return {
      currentBlock: 3,
      currentMinutes: nextMinutes,
      isOvertimeMode: nextOvertime,
      everEnteredOvertime: state.everEnteredOvertime || nextOvertime,
      activeScenarioIds: [state.finalScenario.id],
      blockBanner: {
        visible: true,
        block: 3,
        title: 'Bloque 3 — Cierre de Lanzamiento (04:30 PM)',
        subtitle:
          'Acude a la Terminal Central de AURA en la Sala de Juntas para el chequeo final.',
      },
    };
  }

  // Block 3 finished -> Report!
  sfx.play('sfx_report_ready');
  trackEvent('shift_completed', {
    budget: state.budget,
    stability: state.stability,
    overtime: state.isOvertimeMode,
    austerity: state.everEnteredAusterity,
  });

  return {
    phase: 'REPORT',
    blockBanner: null,
  };
}

export const useGameStore = create<GameStore>()(
  persist<GameStore, [], [], PersistedGameState>(
    (set, get) => ({
      ...createInitialShiftState('Trainee Anónimo', 'ONBOARDING'),

      startShift: (rawName?: string) => {
        sfx.unlock();
        const prevMuted = get().isMuted;
        const cleanName = rawName?.trim() || 'Trainee Anónimo';
        const fresh = createInitialShiftState(cleanName, 'PLAYING');
        fresh.isMuted = prevMuted;
        fresh.blockBanner = {
          visible: true,
          block: 1,
          title: 'Bloque 1 — Mañana (09:00 AM)',
          subtitle:
            'Explora la oficina y atiende a Gestión, Datos y UX antes del almuerzo.',
        };
        set(fresh);
        sfx.play('sfx_block_advance');
        trackEvent('shift_started');
      },

      restartShift: () => {
        const currentName = get().playerName;
        get().startShift(currentName);
      },

      returnToOnboarding: () => {
        const prevMuted = get().isMuted;
        const fresh = createInitialShiftState(get().playerName, 'ONBOARDING');
        fresh.isMuted = prevMuted;
        set(fresh);
      },

      getScenarioById: (scenarioId: string): AnyScenario | null => {
        const state = get();
        if (state.finalScenario.id === scenarioId) {
          return state.finalScenario;
        }
        for (let i = 0; i < SPECIALTY_ORDER.length; i++) {
          const item = state.drawnScenarios[SPECIALTY_ORDER[i]];
          if (item && item.id === scenarioId) {
            return item;
          }
        }
        return null;
      },

      getActiveScenarioForStation: (stationId: string): AnyScenario | null => {
        const state = get();
        const resolvedStation = resolveStationId(stationId) ?? stationId;
        if (
          resolvedStation === 'station_aura' &&
          state.activeScenarioIds.includes(state.finalScenario.id)
        ) {
          return state.finalScenario;
        }
        const spec = getSpecialtyByStation(resolvedStation as StationId);
        if (spec) {
          const candidate = state.drawnScenarios[spec.id];
          if (candidate && state.activeScenarioIds.includes(candidate.id)) {
            return candidate;
          }
          return null;
        }
        for (let i = 0; i < state.activeScenarioIds.length; i++) {
          const scenario = state.getScenarioById(state.activeScenarioIds[i]);
          if (scenario && scenario.stationId === resolvedStation) {
            return scenario;
          }
        }
        return null;
      },

      openIncident: (stationOrScenarioId: string): boolean => {
        const state = get();
        if (state.phase !== 'PLAYING') {
          return false;
        }

        let targetScenario = state.getScenarioById(stationOrScenarioId);
        if (!targetScenario) {
          targetScenario = state.getActiveScenarioForStation(stationOrScenarioId);
        }

        if (!targetScenario || !state.activeScenarioIds.includes(targetScenario.id)) {
          return false;
        }

        let nextBudget = state.budget;
        let nextStability = state.stability;
        let nextAusterity = state.isAusterityMode;
        let nextEverAusterity = state.everEnteredAusterity;
        let appliedDominoPenalties = state.appliedDominoPenalties;

        let enteredAusterityViaDomino = false;

        // Apply accumulated Domino Flag penalties once upon opening the Final Integrated Incident
        if (
          targetScenario.specialty === 'final' &&
          !state.appliedDominoPenalties &&
          state.dominoFlags.length > 0
        ) {
          appliedDominoPenalties = true;
          for (const variant of targetScenario.dominoVariants) {
            if (state.dominoFlags.includes(variant.flag)) {
              nextBudget += variant.budgetPenalty;
              nextStability = clampStability(nextStability + variant.stabilityPenalty);
            }
          }
          if (nextBudget <= GAME_BALANCE.AUSTERITY_BUDGET_THRESHOLD) {
            enteredAusterityViaDomino = !state.isAusterityMode;
            nextAusterity = true;
            nextEverAusterity = true;
          }
        }

        sfx.play('sfx_interact');
        if (enteredAusterityViaDomino) {
          setTimeout(() => sfx.play('sfx_austerity'), 180);
        }
        set({
          activeIncidentId: targetScenario.id,
          lastResolution: null,
          blockBanner: null,
          budget: nextBudget,
          stability: nextStability,
          isAusterityMode: nextAusterity,
          everEnteredAusterity: nextEverAusterity,
          appliedDominoPenalties,
        });
        return true;
      },

      resolveActiveIncident: (choiceId: string): boolean => {
        const state = get();
        if (state.phase !== 'PLAYING' || !state.activeIncidentId || state.lastResolution) {
          return false;
        }

        const scenario = state.getScenarioById(state.activeIncidentId);
        if (!scenario) return false;

        const choice = scenario.choices.find((c) => c.id === choiceId);
        if (!choice) return false;

        const trapTriggered =
          scenario.auraSuggestion.isTrap && choice.kind === 'ia_blind_trust';

        const nextMinutes = state.currentMinutes + choice.timeDeltaMinutes;
        const nextBudget = state.budget + choice.budgetDelta;
        const nextStability = clampStability(state.stability + choice.stabilityDelta);

        const enteredAusterityNow =
          !state.isAusterityMode && nextBudget <= GAME_BALANCE.AUSTERITY_BUDGET_THRESHOLD;
        const enteredOvertimeNow =
          !state.isOvertimeMode && nextMinutes > GAME_BALANCE.OVERTIME_THRESHOLD_MINUTES;

        const nextIsAusterity = nextBudget <= GAME_BALANCE.AUSTERITY_BUDGET_THRESHOLD;
        const nextIsOvertime = nextMinutes > GAME_BALANCE.OVERTIME_THRESHOLD_MINUTES;

        const nextAffinity = { ...state.affinityScores };
        for (const spec of SPECIALTY_ORDER) {
          const weight = choice.affinityWeights[spec];
          if (typeof weight === 'number' && weight > 0) {
            nextAffinity[spec] += weight;
          }
        }

        const nextDominoFlags = [...state.dominoFlags];
        if (choice.emitsDominoFlag && !nextDominoFlags.includes(choice.emitsDominoFlag)) {
          nextDominoFlags.push(choice.emitsDominoFlag);
        }

        const record: ResolvedDecisionRecord = {
          scenarioId: scenario.id,
          specialty: scenario.specialty,
          title: scenario.title,
          choiceId: choice.id,
          choiceLabel: choice.label,
          choiceKind: choice.kind,
          auraWasTrap: scenario.auraSuggestion.isTrap,
          trapTriggered,
          timeDeltaMinutes: choice.timeDeltaMinutes,
          budgetDelta: choice.budgetDelta,
          stabilityDelta: choice.stabilityDelta,
          feedback: choice.feedback,
          hiddenConsequence: trapTriggered
            ? scenario.auraSuggestion.hiddenConsequence
            : undefined,
          learningNote: scenario.learningNote,
          emittedDominoFlag: choice.emitsDominoFlag,
          author: scenario.author,
        };

        if (trapTriggered) {
          sfx.play('sfx_decision_trap');
        } else {
          sfx.play('sfx_decision_good');
        }

        if (enteredAusterityNow) {
          setTimeout(() => sfx.play('sfx_austerity'), 180);
        } else if (enteredOvertimeNow) {
          setTimeout(() => sfx.play('sfx_overtime'), 180);
        }

        trackEvent('incident_resolved', {
          scenarioId: scenario.id,
          choiceKind: choice.kind,
          trapTriggered,
        });

        set({
          currentMinutes: nextMinutes,
          budget: nextBudget,
          stability: nextStability,
          isAusterityMode: nextIsAusterity,
          everEnteredAusterity: state.everEnteredAusterity || nextIsAusterity,
          isOvertimeMode: nextIsOvertime,
          everEnteredOvertime: state.everEnteredOvertime || nextIsOvertime,
          activeScenarioIds: state.activeScenarioIds.filter((id) => id !== scenario.id),
          resolvedScenarioIds: [...state.resolvedScenarioIds, scenario.id],
          resolvedHistory: [...state.resolvedHistory, record],
          dominoFlags: nextDominoFlags,
          affinityScores: nextAffinity,
          lastResolution: {
            scenarioId: scenario.id,
            choiceId: choice.id,
            choiceKind: choice.kind,
            feedback: choice.feedback,
            trapTriggered,
            hiddenConsequence: trapTriggered
              ? scenario.auraSuggestion.hiddenConsequence
              : undefined,
            learningNote: scenario.learningNote,
            timeDeltaMinutes: choice.timeDeltaMinutes,
            budgetDelta: choice.budgetDelta,
            stabilityDelta: choice.stabilityDelta,
          },
        });

        return true;
      },

      closeIncident: () => {
        const state = get();
        const transitionPatch = state.lastResolution ? computeBlockTransition(state) : {};
        set({
          activeIncidentId: null,
          lastResolution: null,
          ...transitionPatch,
        });
      },

      dismissBlockBanner: () => {
        set({ blockBanner: null });
      },

      toggleMute: () => {
        const nextMuted = !get().isMuted;
        sfx.setMuted(nextMuted);
        set({ isMuted: nextMuted });
      },

      setHelpOpen: (open: boolean) => {
        set({ isHelpOpen: open });
      },

      forceAusterity: () => {
        const state = get();
        sfx.play('sfx_austerity');
        set({
          budget: Math.min(state.budget, -250),
          isAusterityMode: true,
          everEnteredAusterity: true,
        });
      },

      forceOvertime: () => {
        const state = get();
        sfx.play('sfx_overtime');
        set({
          currentMinutes: Math.max(state.currentMinutes, 1110),
          isOvertimeMode: true,
          everEnteredOvertime: true,
        });
      },

      completeCurrentBlock: (preferredKind: ChoiceKind = 'ia_critical_audit') => {
        const state = get();
        if (state.phase !== 'PLAYING') return;
        const pendingIds = [...state.activeScenarioIds];
        for (const id of pendingIds) {
          const scenario = get().getScenarioById(id);
          if (!scenario) continue;
          const choice =
            scenario.choices.find((c) => c.kind === preferredKind) ?? scenario.choices[0];
          get().openIncident(id);
          get().resolveActiveIncident(choice.id);
          get().closeIncident();
        }
      },
    }),
    {
      name: 'chambabit_state_v1',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (state) => extractPersistedState(state),
      migrate: (persistedState: unknown, version: number): PersistedGameState => {
        if (version !== 1 || !isValidPersistedState(persistedState)) {
          return extractPersistedState(
            createInitialShiftState('Trainee Anónimo', 'ONBOARDING'),
          );
        }
        return persistedState;
      },
      merge: (persistedState: unknown, currentState: GameStore): GameStore => {
        if (!isValidPersistedState(persistedState)) {
          return {
            ...currentState,
            ...createInitialShiftState('Trainee Anónimo', 'ONBOARDING'),
          };
        }
        return {
          ...currentState,
          ...persistedState,
          isHelpOpen: false,
          blockBanner: null,
        };
      },
      onRehydrateStorage: () => (rehydrated) => {
        if (rehydrated) {
          sfx.setMuted(Boolean(rehydrated.isMuted));
        }
      },
    },
  ),
);
