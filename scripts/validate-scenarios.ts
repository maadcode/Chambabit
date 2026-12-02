import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPECIALTIES, SPECIALTY_ORDER, type SpecialtyId } from '../src/config/specialties';
import { BaseScenarioSchema, FinalScenarioSchema } from '../src/content/scenarioSchema';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCENARIOS_ROOT = path.resolve(__dirname, '../src/content/scenarios');

function collectJsonFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) {
    return results;
  }
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsonFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function main() {
  const files = collectJsonFiles(SCENARIOS_ROOT);
  if (files.length === 0) {
    console.error('❌ No se encontraron archivos JSON en src/content/scenarios.');
    process.exit(1);
  }

  const errors: string[] = [];
  const seenIds = new Set<string>();
  const countsBySpecialty: Record<SpecialtyId, number> = {
    gestion: 0,
    datos: 0,
    ux: 0,
    dev: 0,
    infra: 0,
    qa: 0,
    ciber: 0,
  };
  let finalCount = 0;
  let trapCount = 0;
  let helpCount = 0;

  for (const filePath of files) {
    const relPath = path.relative(process.cwd(), filePath);
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch (err) {
      errors.push(`[${relPath}] JSON malformado: ${(err as Error).message}`);
      continue;
    }

    const parentDir = path.basename(path.dirname(filePath));
    const isFinal = parentDir === 'final';

    if (isFinal) {
      const parsed = FinalScenarioSchema.safeParse(rawJson);
      if (!parsed.success) {
        errors.push(`[${relPath}] Error de esquema Final:\n${JSON.stringify(parsed.error.flatten(), null, 2)}`);
        continue;
      }
      const scenario = parsed.data;
      if (seenIds.has(scenario.id)) {
        errors.push(`[${relPath}] ID duplicado: "${scenario.id}"`);
      }
      seenIds.add(scenario.id);
      finalCount += 1;
      if (scenario.auraSuggestion.isTrap) trapCount += 1;
      else helpCount += 1;
    } else {
      const parsed = BaseScenarioSchema.safeParse(rawJson);
      if (!parsed.success) {
        errors.push(`[${relPath}] Error de esquema Base:\n${JSON.stringify(parsed.error.flatten(), null, 2)}`);
        continue;
      }
      const scenario = parsed.data;

      if (parentDir !== scenario.specialty) {
        errors.push(
          `[${relPath}] La carpeta "${parentDir}" no coincide con specialty "${scenario.specialty}".`,
        );
      }

      const expectedMeta = SPECIALTIES[scenario.specialty];
      if (scenario.stationId !== expectedMeta.stationId) {
        errors.push(
          `[${relPath}] stationId "${scenario.stationId}" debe ser "${expectedMeta.stationId}".`,
        );
      }
      if (scenario.npcId !== expectedMeta.npcId) {
        errors.push(
          `[${relPath}] npcId "${scenario.npcId}" debe ser "${expectedMeta.npcId}".`,
        );
      }

      if (seenIds.has(scenario.id)) {
        errors.push(`[${relPath}] ID duplicado: "${scenario.id}"`);
      }
      seenIds.add(scenario.id);
      countsBySpecialty[scenario.specialty] += 1;
      if (scenario.auraSuggestion.isTrap) trapCount += 1;
      else helpCount += 1;
    }
  }

  for (const specialty of SPECIALTY_ORDER) {
    if (countsBySpecialty[specialty] < 1) {
      errors.push(`Cobertura incompleta: falta al menos 1 escenario válido para "${specialty}".`);
    }
  }
  if (finalCount < 1) {
    errors.push('Cobertura incompleta: falta al menos 1 escenario final válido en scenarios/final/.');
  }

  const totalScenarios = files.length;
  const trapRatio = totalScenarios > 0 ? Math.round((trapCount / totalScenarios) * 100) : 0;

  if (errors.length > 0) {
    console.error('❌ Validación de escenarios ChambaBit FALLIDA:\n');
    for (const msg of errors) {
      console.error(` - ${msg}`);
    }
    process.exit(1);
  }

  console.log('✅ Validación de escenarios ChambaBit EXITOSA');
  console.log('   Cobertura por especialidad:');
  for (const specialty of SPECIALTY_ORDER) {
    console.log(`   - ${specialty.padEnd(8)} : ${countsBySpecialty[specialty]} escenario(s)`);
  }
  console.log(`   - ${'final'.padEnd(8)} : ${finalCount} escenario(s)`);
  console.log(`   Balance AURA IA: ${trapCount} trampas (${trapRatio}%) / ${helpCount} ayudas reales (${100 - trapRatio}%)`);
}

main();
