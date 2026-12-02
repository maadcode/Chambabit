import { SPECIALTY_ORDER, type SpecialtyId } from '../config/specialties';
import {
  BaseScenarioSchema,
  FinalScenarioSchema,
  type BaseScenario,
  type FinalScenario,
} from './scenarioSchema';

export interface ScenarioPool {
  bySpecialty: Record<SpecialtyId, BaseScenario[]>;
  finalPool: FinalScenario[];
  allBase: BaseScenario[];
}

const rawModules = import.meta.glob('./scenarios/**/*.json', { eager: true });

function unwrapJsonModule(mod: unknown): unknown {
  if (mod && typeof mod === 'object' && 'default' in mod) {
    return (mod as { default: unknown }).default;
  }
  return mod;
}

function buildScenarioPool(): ScenarioPool {
  const bySpecialty: Record<SpecialtyId, BaseScenario[]> = {
    gestion: [],
    datos: [],
    ux: [],
    dev: [],
    infra: [],
    qa: [],
    ciber: [],
  };
  const finalPool: FinalScenario[] = [];
  const allBase: BaseScenario[] = [];

  const entries = Object.entries(rawModules).sort(([a], [b]) => a.localeCompare(b));

  for (const [filePath, mod] of entries) {
    const data = unwrapJsonModule(mod);
    const isFinal =
      filePath.includes('/final/') ||
      (typeof data === 'object' &&
        data !== null &&
        (data as { specialty?: string }).specialty === 'final');

    if (isFinal) {
      const parsed = FinalScenarioSchema.safeParse(data);
      if (parsed.success) {
        finalPool.push(parsed.data);
      } else {
        console.error(`[ChambaBit] Escenario final inválido en ${filePath}:`, parsed.error.format());
      }
    } else {
      const parsed = BaseScenarioSchema.safeParse(data);
      if (parsed.success) {
        bySpecialty[parsed.data.specialty].push(parsed.data);
        allBase.push(parsed.data);
      } else {
        console.error(`[ChambaBit] Escenario base inválido en ${filePath}:`, parsed.error.format());
      }
    }
  }

  return { bySpecialty, finalPool, allBase };
}

export const SCENARIO_POOL: ScenarioPool = buildScenarioPool();

function pickRandom<T>(items: T[]): T {
  const index = Math.floor(Math.random() * items.length);
  return items[index];
}

export function drawShiftScenarios(): {
  drawnScenarios: Record<SpecialtyId, BaseScenario>;
  finalScenario: FinalScenario;
} {
  const drawn = {} as Record<SpecialtyId, BaseScenario>;

  for (const specialty of SPECIALTY_ORDER) {
    const candidates = SCENARIO_POOL.bySpecialty[specialty];
    if (!candidates || candidates.length === 0) {
      throw new Error(
        `No hay escenarios disponibles para la especialidad "${specialty}". Ejecuta pnpm run validate:scenarios.`,
      );
    }
    drawn[specialty] = pickRandom(candidates);
  }

  if (SCENARIO_POOL.finalPool.length === 0) {
    throw new Error(
      'No hay escenarios finales disponibles en src/content/scenarios/final/.',
    );
  }

  const finalScenario = pickRandom(SCENARIO_POOL.finalPool);

  return {
    drawnScenarios: drawn,
    finalScenario,
  };
}
