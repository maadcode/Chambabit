import type Phaser from 'phaser';
import { formatClockTime, type ChoiceKind } from '../config/gameBalance';
import { resolveStationId, STATION_PLACEMENTS } from '../config/officeLayout';
import { SCENARIO_POOL } from '../content/scenarioLoader';
import { useGameStore } from '../store/useGameStore';
import type { OfficeScene } from './scenes/OfficeScene';

let activePhaserGame: Phaser.Game | null = null;
let activeOfficeScene: OfficeScene | null = null;

export function registerPhaserGame(game: Phaser.Game): void {
  activePhaserGame = game;
  installDebugBridge();
}

export function unregisterPhaserGame(): void {
  activePhaserGame = null;
  activeOfficeScene = null;
  if (typeof window !== 'undefined') {
    delete window.__DEBUG_GAME__;
  }
}

export function setActiveOfficeScene(scene: OfficeScene): void {
  activeOfficeScene = scene;
  installDebugBridge();
}

export function clearActiveOfficeScene(): void {
  activeOfficeScene = null;
}

export interface DebugGameBridge {
  getState: () => Record<string, unknown>;
  teleportToStation: (stationOrSpecialtyId: string) => boolean;
  teleportTo: (x: number, y: number) => boolean;
  interactWithNearest: () => boolean;
  triggerEvent: (eventName: string, payload?: unknown) => boolean;
  getScenarioPool: () => Record<string, unknown>;
}

declare global {
  interface Window {
    __DEBUG_GAME__?: DebugGameBridge;
  }
}

function installDebugBridge(): void {
  if (typeof window === 'undefined') return;

  window.__DEBUG_GAME__ = {
    getState: () => {
      const store = useGameStore.getState();
      const assetsLoaded =
        (activePhaserGame?.registry.get('assetsLoaded') as string[] | undefined) ?? [];
      const fallbackAssets =
        (activePhaserGame?.registry.get('fallbackAssets') as string[] | undefined) ?? [];

      return {
        phase: store.phase,
        currentBlock: store.currentBlock,
        currentMinutes: store.currentMinutes,
        formattedTime: formatClockTime(store.currentMinutes),
        budget: store.budget,
        stability: store.stability,
        isAusterityMode: store.isAusterityMode,
        everEnteredAusterity: store.everEnteredAusterity,
        isOvertimeMode: store.isOvertimeMode,
        activeScenarioIds: store.activeScenarioIds,
        resolvedCount: store.resolvedScenarioIds.length,
        dominoFlags: store.dominoFlags,
        activeIncidentId: store.activeIncidentId,
        playerName: store.playerName,
        fps: activePhaserGame ? Math.round(activePhaserGame.loop.actualFps) : 0,
        playerPos: activeOfficeScene?.getPlayerPosition() ?? { x: 0, y: 0 },
        nearestStationId: activeOfficeScene?.getNearestActiveStationId() ?? null,
        stationPositions: Object.fromEntries(
          Object.entries(STATION_PLACEMENTS).map(([id, st]) => [
            id,
            { x: st.x, y: st.y, standX: st.standX, standY: st.standY },
          ]),
        ),
        assetsLoaded,
        fallbackAssets,
      };
    },

    teleportToStation: (stationOrSpecialtyId: string) => {
      if (!activeOfficeScene) return false;
      return activeOfficeScene.teleportToStation(stationOrSpecialtyId);
    },

    teleportTo: (x: number, y: number) => {
      if (!activeOfficeScene) return false;
      return activeOfficeScene.teleportTo(x, y);
    },

    interactWithNearest: () => {
      if (!activeOfficeScene) return false;
      return activeOfficeScene.interactWithNearest();
    },

    triggerEvent: (eventName: string, payload?: unknown) => {
      const store = useGameStore.getState();

      switch (eventName) {
        case 'start_shift': {
          store.startShift(typeof payload === 'string' ? payload : undefined);
          return true;
        }
        case 'open_incident': {
          if (typeof payload !== 'string') return false;
          const resolved = resolveStationId(payload) ?? payload;
          return store.openIncident(resolved);
        }
        case 'resolve_incident': {
          const opts =
            typeof payload === 'object' && payload !== null
              ? (payload as {
                  scenarioId?: string;
                  choiceId?: string;
                  choiceKind?: ChoiceKind;
                })
              : {};

          const targetId = opts.scenarioId ?? store.activeIncidentId ?? store.activeScenarioIds[0];
          if (!targetId) return false;
          if (!useGameStore.getState().activeIncidentId) {
            useGameStore.getState().openIncident(targetId);
          }

          const current = useGameStore.getState();
          const scenario = current.activeIncidentId
            ? current.getScenarioById(current.activeIncidentId)
            : null;
          if (!scenario) return false;

          const choice =
            (opts.choiceId && scenario.choices.find((c) => c.id === opts.choiceId)) ||
            (opts.choiceKind && scenario.choices.find((c) => c.kind === opts.choiceKind)) ||
            scenario.choices[0];

          const ok = useGameStore.getState().resolveActiveIncident(choice.id);
          if (ok) {
            useGameStore.getState().closeIncident();
          }
          return ok;
        }
        case 'force_austerity': {
          store.forceAusterity();
          return true;
        }
        case 'force_overtime': {
          store.forceOvertime();
          return true;
        }
        case 'complete_current_block': {
          const kind =
            typeof payload === 'string'
              ? (payload as ChoiceKind)
              : 'ia_critical_audit';
          store.completeCurrentBlock(kind);
          return true;
        }
        default:
          return false;
      }
    },

    getScenarioPool: () => {
      const store = useGameStore.getState();
      return {
        bySpecialty: SCENARIO_POOL.bySpecialty,
        finalPool: SCENARIO_POOL.finalPool,
        drawnScenarios: store.drawnScenarios,
        finalScenario: store.finalScenario,
      };
    },
  };
}
