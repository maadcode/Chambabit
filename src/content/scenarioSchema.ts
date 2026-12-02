import { z } from 'zod';

export const SpecialtyIdSchema = z.enum([
  'gestion',
  'datos',
  'ux',
  'dev',
  'infra',
  'qa',
  'ciber',
]);

export const ChoiceKindSchema = z.enum([
  'ia_blind_trust',
  'ia_critical_audit',
  'manual',
]);

export const HumanNpcIdSchema = z.enum([
  'npc_carlos',
  'npc_sofia',
  'npc_mateo',
  'npc_valeria',
]);

export const BaseStationIdSchema = z.enum([
  'station_gestion',
  'station_datos',
  'station_ux',
  'station_dev',
  'station_infra',
  'station_qa',
  'station_ciber',
]);

export const AffinityWeightsSchema = z
  .object({
    gestion: z.number().min(0).max(10).optional(),
    datos: z.number().min(0).max(10).optional(),
    ux: z.number().min(0).max(10).optional(),
    dev: z.number().min(0).max(10).optional(),
    infra: z.number().min(0).max(10).optional(),
    qa: z.number().min(0).max(10).optional(),
    ciber: z.number().min(0).max(10).optional(),
  })
  .strict();

export const ScenarioChoiceSchema = z.object({
  id: z.string().min(2),
  label: z.string().min(5).max(100),
  description: z.string().min(10).max(280),
  kind: ChoiceKindSchema,
  timeDeltaMinutes: z.number().int().min(15).max(120),
  budgetDelta: z.number().int().min(-4000).max(2500),
  stabilityDelta: z.number().int().min(-35).max(25),
  affinityWeights: AffinityWeightsSchema,
  feedback: z.string().min(15).max(420),
  emitsDominoFlag: z.string().min(2).optional(),
});

export const AuraSuggestionSchema = z
  .object({
    promptLabel: z.string().min(8).max(130),
    pitch: z.string().min(15).max(380),
    isTrap: z.boolean(),
    hiddenConsequence: z.string().min(10).max(360).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.isTrap && !val.hiddenConsequence) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cuando auraSuggestion.isTrap es true, hiddenConsequence es obligatorio.',
        path: ['hiddenConsequence'],
      });
    }
  });

export const AuthorSchema = z.object({
  name: z.string().min(2).max(80),
  role: z.string().max(80).optional(),
  linkedin: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || val.startsWith('https://'),
      'El enlace de LinkedIn debe comenzar estrictamente con https://',
    )
    .refine(
      (val) => val === '' || z.string().url().safeParse(val).success,
      'El enlace de LinkedIn debe ser una URL válida',
    )
    .optional(),
  anonymous: z.boolean().optional(),
});

export const BaseScenarioSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'El id debe estar en kebab-case minúsculas'),
    specialty: SpecialtyIdSchema,
    block: z.union([z.literal(1), z.literal(2)]),
    stationId: BaseStationIdSchema,
    npcId: HumanNpcIdSchema,
    npcName: z.string().min(2),
    npcRole: z.string().min(2),
    title: z.string().min(5).max(95),
    context: z.string().min(30).max(650),
    auraSuggestion: AuraSuggestionSchema,
    choices: z.array(ScenarioChoiceSchema).length(3),
    learningNote: z.string().min(20).max(480),
    author: AuthorSchema,
  })
  .superRefine((scenario, ctx) => {
    const block1Specialties = new Set(['gestion', 'datos', 'ux']);
    if (scenario.block === 1 && !block1Specialties.has(scenario.specialty)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Especialidad "${scenario.specialty}" pertenece al Bloque 2, no al Bloque 1.`,
        path: ['block'],
      });
    }
    if (scenario.block === 2 && block1Specialties.has(scenario.specialty)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Especialidad "${scenario.specialty}" pertenece al Bloque 1, no al Bloque 2.`,
        path: ['block'],
      });
    }

    const choiceIds = new Set(scenario.choices.map((c) => c.id));
    if (choiceIds.size !== scenario.choices.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cada opción en choices debe tener un id único.',
        path: ['choices'],
      });
    }

    const kinds = new Set(scenario.choices.map((c) => c.kind));
    if (
      !kinds.has('ia_blind_trust') ||
      !kinds.has('ia_critical_audit') ||
      !kinds.has('manual')
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'choices debe incluir las 3 posturas: ia_blind_trust, ia_critical_audit y manual.',
        path: ['choices'],
      });
    }
  });

export const DominoVariantSchema = z.object({
  flag: z.string().min(2),
  headline: z.string().min(5).max(120),
  impactText: z.string().min(15).max(450),
  stabilityPenalty: z.number().int().min(-25).max(0).default(0),
  budgetPenalty: z.number().int().min(-3000).max(0).default(0),
});

export const FinalScenarioSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    specialty: z.literal('final'),
    block: z.literal(3),
    stationId: z.literal('station_aura'),
    npcId: z.literal('npc_aura'),
    npcName: z.string().min(2),
    npcRole: z.string().min(2),
    title: z.string().min(5).max(95),
    context: z.string().min(30).max(650),
    dominoVariants: z.array(DominoVariantSchema).min(1),
    defaultVariant: z.object({
      headline: z.string().min(5).max(120),
      impactText: z.string().min(15).max(450),
    }),
    auraSuggestion: AuraSuggestionSchema,
    choices: z.array(ScenarioChoiceSchema).length(3),
    learningNote: z.string().min(20).max(480),
    author: AuthorSchema,
  })
  .superRefine((scenario, ctx) => {
    const choiceIds = new Set(scenario.choices.map((c) => c.id));
    if (choiceIds.size !== scenario.choices.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cada opción en choices debe tener un id único.',
        path: ['choices'],
      });
    }

    const kinds = new Set(scenario.choices.map((c) => c.kind));
    if (
      !kinds.has('ia_blind_trust') ||
      !kinds.has('ia_critical_audit') ||
      !kinds.has('manual')
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'choices debe incluir las 3 posturas: ia_blind_trust, ia_critical_audit y manual.',
        path: ['choices'],
      });
    }
  });

export type BaseScenario = z.infer<typeof BaseScenarioSchema>;
export type FinalScenario = z.infer<typeof FinalScenarioSchema>;
export type ScenarioChoice = z.infer<typeof ScenarioChoiceSchema>;
export type DominoVariant = z.infer<typeof DominoVariantSchema>;
export type AnyScenario = BaseScenario | FinalScenario;
