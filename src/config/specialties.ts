export type SpecialtyId =
  | 'gestion'
  | 'datos'
  | 'ux'
  | 'dev'
  | 'infra'
  | 'qa'
  | 'ciber';

export type HumanNpcId = 'npc_carlos' | 'npc_sofia' | 'npc_mateo' | 'npc_valeria';
export type NpcId = HumanNpcId | 'npc_aura';

export type StationId =
  | 'station_aura'
  | 'station_gestion'
  | 'station_datos'
  | 'station_ux'
  | 'station_dev'
  | 'station_infra'
  | 'station_qa'
  | 'station_ciber';

export interface SpecialtyMeta {
  id: SpecialtyId;
  name: string;
  shortName: string;
  description: string;
  rpgTitle: string;
  colorHex: string;
  tailwindBadge: string;
  npcId: HumanNpcId;
  npcName: string;
  npcRole: string;
  stationId: Exclude<StationId, 'station_aura'>;
  zoneName: string;
  block: 1 | 2;
}

export const SPECIALTY_ORDER: SpecialtyId[] = [
  'gestion',
  'datos',
  'ux',
  'dev',
  'infra',
  'qa',
  'ciber',
];

export const SPECIALTIES: Record<SpecialtyId, SpecialtyMeta> = {
  gestion: {
    id: 'gestion',
    name: 'Gestión de Proyectos / Producto',
    shortName: 'Gestión',
    description:
      'Ordenas prioridades, negocias el alcance con calma y proteges el foco del equipo cuando todo parece urgente.',
    rpgTitle: 'Estratega de Producto',
    colorHex: '#f59e0b',
    tailwindBadge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    npcId: 'npc_carlos',
    npcName: 'Carlos',
    npcRole: 'Project Manager & Negocio',
    stationId: 'station_gestion',
    zoneName: 'Sala Scrum',
    block: 1,
  },
  datos: {
    id: 'datos',
    name: 'Ciencia e Ingeniería de Datos',
    shortName: 'Datos',
    description:
      'Desconfías de gráficos sospechosamente perfectos, limpias información repetida y decides con evidencia.',
    rpgTitle: 'Detective de Datos',
    colorHex: '#06b6d4',
    tailwindBadge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
    npcId: 'npc_carlos',
    npcName: 'Carlos',
    npcRole: 'Project Manager & Datos',
    stationId: 'station_datos',
    zoneName: 'Zona Analytics',
    block: 1,
  },
  ux: {
    id: 'ux',
    name: 'Diseño UX / Producto',
    shortName: 'UX',
    description:
      'Observas dónde se frustran las personas reales y transformas pantallas confusas en caminos claros.',
    rpgTitle: 'Guardián de Empatía UX',
    colorHex: '#ec4899',
    tailwindBadge: 'bg-pink-500/15 text-pink-300 border-pink-500/40',
    npcId: 'npc_sofia',
    npcName: 'Sofía',
    npcRole: 'Product & UX Lead',
    stationId: 'station_ux',
    zoneName: 'Estudio UX',
    block: 1,
  },
  dev: {
    id: 'dev',
    name: 'Desarrollo de Software',
    shortName: 'Dev',
    description:
      'Buscas la causa raíz detrás de los errores, entiendes la lógica del sistema y construyes soluciones limpias.',
    rpgTitle: 'Arquitecto de Código',
    colorHex: '#6366f1',
    tailwindBadge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
    npcId: 'npc_mateo',
    npcName: 'Mateo',
    npcRole: 'Tech Lead (Dev & Infra)',
    stationId: 'station_dev',
    zoneName: 'Zona Dev',
    block: 2,
  },
  infra: {
    id: 'infra',
    name: 'Infraestructura / Cloud',
    shortName: 'Infra',
    description:
      'Mantienes la aplicación en pie bajo picos de tráfico sin quemar el presupuesto de la empresa en la nube.',
    rpgTitle: 'Ingeniero de Nube',
    colorHex: '#3b82f6',
    tailwindBadge: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
    npcId: 'npc_mateo',
    npcName: 'Mateo',
    npcRole: 'Tech Lead (Dev & Infra)',
    stationId: 'station_infra',
    zoneName: 'Cuarto de Servidores',
    block: 2,
  },
  qa: {
    id: 'qa',
    name: 'Testing / QA',
    shortName: 'QA',
    description:
      'Piensas en los escenarios raros que nadie probó y garantizas que todo funcione antes de salir a producción.',
    rpgTitle: 'Cazador de Casos Borde',
    colorHex: '#10b981',
    tailwindBadge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    npcId: 'npc_valeria',
    npcName: 'Valeria',
    npcRole: 'Especialista QA & Ciber',
    stationId: 'station_qa',
    zoneName: 'Laboratorio QA',
    block: 2,
  },
  ciber: {
    id: 'ciber',
    name: 'Ciberseguridad',
    shortName: 'Ciber',
    description:
      'Proteges llaves, contraseñas y privacidad de usuarios actuando rápido frente a descuidos críticos.',
    rpgTitle: 'Centinela Ciber',
    colorHex: '#ef4444',
    tailwindBadge: 'bg-red-500/15 text-red-300 border-red-500/40',
    npcId: 'npc_valeria',
    npcName: 'Valeria',
    npcRole: 'Especialista QA & Ciber',
    stationId: 'station_ciber',
    zoneName: 'Centro de Seguridad',
    block: 2,
  },
};

export const BLOCK_SPECIALTIES: Record<1 | 2, SpecialtyId[]> = {
  1: ['gestion', 'datos', 'ux'],
  2: ['dev', 'infra', 'qa', 'ciber'],
};

export function getSpecialtyByStation(stationId: StationId): SpecialtyMeta | null {
  for (const key of SPECIALTY_ORDER) {
    if (SPECIALTIES[key].stationId === stationId) {
      return SPECIALTIES[key];
    }
  }
  return null;
}
