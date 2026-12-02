import type { HumanNpcId, NpcId, StationId } from './specialties';

export const MAP_COLS = 40;
export const MAP_ROWS = 24;
export const TILE_SIZE = 32;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE; // 1280
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE; // 768

/**
 * Tile indices strictly aligned with `public/assets/tilesets/tileset_office.png` (8x4):
 * Floors:
 *   0 = madera cálida (recepción / gestión / datos / ux)
 *   1 = alfombra tech (dev / qa / ciber)
 *   2 = piso técnico servidores (infra)
 *   3 = sala de juntas central (AURA)
 * Architecture:
 *   4 = muro frontal con zócalo (sólido)
 *   5 = muro lateral/divisor gris (sólido)
 *   6 = muro con ventanal luminoso (sólido)
 *   7 = mampara de cristal divisor (sólido)
 *   8 = marco/umbral de puerta (TRANSITABLE, no sólido)
 * Furniture (9..23):
 *   9..14 = escritorios y estaciones con monitores (sólidos)
 *   15 = silla de oficina (transitable para evitar atascos)
 *   16..17 = racks de servidores con LEDs (sólidos)
 *   18 = pizarra Scrum / Kanban (sólido)
 *   19 = cafetera / barra (sólido)
 *   20 = planta decorativa (sólido)
 *   21 = mesa de juntas central (sólido)
 *   22 = sillón / lounge (sólido)
 *   23 = lámpara de escritorio (sólido, proyecta halo cálido en Overtime Pizza)
 * Details (24..31):
 *   24..25 = remates de muro (transitables)
 *   26 = tapete oscuro (transitable)
 *   27 = flecha de suelo (transitable)
 *   28 = franja de precaución (transitable)
 *   29 = canaleta de cables (transitable)
 *   30 = dispensador de agua (sólido)
 *   31 = archivador metálico (sólido)
 */
export const SOLID_TILE_SET = new Set<number>([
  4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, 30, 31,
]);

export interface StationPlacement {
  id: StationId;
  label: string;
  zoneName: string;
  x: number;
  y: number;
  standX: number;
  standY: number;
  interactRadius: number;
  npcId: NpcId;
  accentHex: string;
}

export interface NpcPlacement {
  id: NpcId;
  name: string;
  role: string;
  x: number;
  y: number;
  animKey: string;
  isHuman: boolean;
}

export interface ZoneLabelSpec {
  text: string;
  x: number;
  y: number;
  color: string;
}

export const PLAYER_SPAWN = {
  x: 640,
  y: 504,
} as const;

export const STATION_PLACEMENTS: Record<StationId, StationPlacement> = {
  station_aura: {
    id: 'station_aura',
    label: 'Terminal AURA',
    zoneName: 'Sala de Juntas Central',
    x: 640,
    y: 384,
    standX: 640,
    standY: 428,
    interactRadius: 84,
    npcId: 'npc_aura',
    accentHex: '#22d3ee',
  },
  station_gestion: {
    id: 'station_gestion',
    label: 'Gestión & Scrum',
    zoneName: 'Sala Scrum',
    x: 224,
    y: 192,
    standX: 224,
    standY: 204,
    interactRadius: 74,
    npcId: 'npc_carlos',
    accentHex: '#f59e0b',
  },
  station_datos: {
    id: 'station_datos',
    label: 'Analytics & Datos',
    zoneName: 'Zona Analytics',
    x: 512,
    y: 160,
    standX: 512,
    standY: 178,
    interactRadius: 74,
    npcId: 'npc_carlos',
    accentHex: '#06b6d4',
  },
  station_ux: {
    id: 'station_ux',
    label: 'Estudio UX',
    zoneName: 'Estudio UX',
    x: 224,
    y: 544,
    standX: 224,
    standY: 560,
    interactRadius: 74,
    npcId: 'npc_sofia',
    accentHex: '#ec4899',
  },
  station_dev: {
    id: 'station_dev',
    label: 'Zona Dev',
    zoneName: 'Zona Dev',
    x: 1024,
    y: 224,
    standX: 1024,
    standY: 240,
    interactRadius: 74,
    npcId: 'npc_mateo',
    accentHex: '#6366f1',
  },
  station_infra: {
    id: 'station_infra',
    label: 'Cuarto de Servidores',
    zoneName: 'Cuarto de Servidores',
    x: 1056,
    y: 480,
    standX: 1056,
    standY: 496,
    interactRadius: 74,
    npcId: 'npc_mateo',
    accentHex: '#3b82f6',
  },
  station_qa: {
    id: 'station_qa',
    label: 'Laboratorio QA',
    zoneName: 'Laboratorio QA',
    x: 512,
    y: 608,
    standX: 512,
    standY: 624,
    interactRadius: 74,
    npcId: 'npc_valeria',
    accentHex: '#10b981',
  },
  station_ciber: {
    id: 'station_ciber',
    label: 'Centro Ciber',
    zoneName: 'Centro de Seguridad',
    x: 928,
    y: 624,
    standX: 928,
    standY: 632,
    interactRadius: 74,
    npcId: 'npc_valeria',
    accentHex: '#ef4444',
  },
};

export const NPC_PLACEMENTS: NpcPlacement[] = [
  {
    id: 'npc_aura',
    name: 'AURA',
    role: 'Copiloto IA Central',
    x: 640,
    y: 356,
    animKey: 'aura_idle',
    isHuman: false,
  },
  {
    id: 'npc_carlos',
    name: 'Carlos',
    role: 'PM & Datos',
    x: 276,
    y: 170,
    animKey: 'carlos_idle',
    isHuman: true,
  },
  {
    id: 'npc_sofia',
    name: 'Sofía',
    role: 'Product & UX',
    x: 178,
    y: 522,
    animKey: 'sofia_idle',
    isHuman: true,
  },
  {
    id: 'npc_mateo',
    name: 'Mateo',
    role: 'Tech Lead (Dev & Infra)',
    x: 978,
    y: 204,
    animKey: 'mateo_idle',
    isHuman: true,
  },
  {
    id: 'npc_valeria',
    name: 'Valeria',
    role: 'QA & Ciberseguridad',
    x: 468,
    y: 590,
    animKey: 'valeria_idle',
    isHuman: true,
  },
];

export const HUMAN_NPC_IDS: HumanNpcId[] = [
  'npc_carlos',
  'npc_sofia',
  'npc_mateo',
  'npc_valeria',
];

export const ZONE_LABELS: ZoneLabelSpec[] = [
  { text: 'SALA SCRUM · GESTIÓN', x: 224, y: 84, color: '#fbbf24' },
  { text: 'ZONA ANALYTICS · DATOS', x: 512, y: 84, color: '#22d3ee' },
  { text: 'ESTUDIO UX', x: 208, y: 444, color: '#f472b6' },
  { text: 'SALA DE JUNTAS · AURA', x: 640, y: 292, color: '#67e8f9' },
  { text: 'ZONA DEV', x: 1024, y: 120, color: '#818cf8' },
  { text: 'SERVIDORES · INFRA', x: 1056, y: 372, color: '#60a5fa' },
  { text: 'LABORATORIO QA', x: 512, y: 524, color: '#34d399' },
  { text: 'CENTRO CIBER', x: 928, y: 524, color: '#f87171' },
];

export interface GridPoint {
  col: number;
  row: number;
}

export const LAMP_TILE_POSITIONS: GridPoint[] = [
  { col: 8, row: 4 }, // Gestión
  { col: 17, row: 3 }, // Datos
  { col: 8, row: 15 }, // UX
  { col: 33, row: 5 }, // Dev
  { col: 34, row: 13 }, // Infra
  { col: 17, row: 17 }, // QA
  { col: 30, row: 17 }, // Ciber
  { col: 18, row: 10 }, // Sala AURA
];

export const SERVER_RACK_TILES: GridPoint[] = [
  { col: 31, row: 12 },
  { col: 32, row: 12 },
  { col: 33, row: 12 },
  { col: 35, row: 12 },
  { col: 36, row: 12 },
  { col: 35, row: 19 },
];

/**
 * Spots on desks/tables where cold coffee mugs (Emergencia Austera)
 * and pizza boxes (Overtime Pizza) appear cleanly without blocking corridors.
 */
export const TABLE_PROP_SPOTS: Array<{ x: number; y: number }> = [
  { x: 240, y: 144 }, // Escritorio Gestión
  { x: 496, y: 112 }, // Escritorio Datos
  { x: 208, y: 496 }, // Escritorio UX
  { x: 592, y: 368 }, // Mesa juntas AURA
  { x: 1008, y: 176 }, // Escritorio Dev
  { x: 1072, y: 432 }, // Consola Infra
  { x: 496, y: 560 }, // Escritorio QA
  { x: 912, y: 560 }, // Escritorio Ciber
];

function buildFloorGrid(): number[][] {
  const grid: number[][] = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const row: number[] = [];
    for (let c = 0; c < MAP_COLS; c++) {
      let tile = 0; // Default: madera cálida

      // Sala de juntas central AURA (cols 15..24, rows 8..15)
      if (c >= 15 && c <= 24 && r >= 8 && r <= 15) {
        tile = 3;
      } else if (c >= 27 && r >= 11 && r <= 17) {
        // Cuarto de Servidores (Infra)
        tile = 2;
      } else if (c >= 25 && r <= 10) {
        // Zona Dev
        tile = 1;
      } else if (c >= 13 && r >= 16) {
        // Lab QA & Centro Ciber
        tile = 1;
      }

      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

function buildObjectGrid(): number[][] {
  const grid: number[][] = Array.from({ length: MAP_ROWS }, () =>
    Array<number>(MAP_COLS).fill(-1),
  );

  const setTile = (col: number, row: number, tile: number) => {
    if (row >= 0 && row < MAP_ROWS && col >= 0 && col < MAP_COLS) {
      grid[row][col] = tile;
    }
  };

  // Perimeter walls & northern glass windows
  for (let c = 0; c < MAP_COLS; c++) {
    const isWindow = c % 4 === 2 || c % 4 === 3;
    setTile(c, 0, isWindow ? 6 : 4);
    setTile(c, MAP_ROWS - 1, 5);
  }
  for (let r = 1; r < MAP_ROWS - 1; r++) {
    setTile(0, r, 4);
    setTile(MAP_COLS - 1, r, 4);
  }

  // Central Meeting Room (AURA) glass partitions with generous 3-tile doorways
  for (let c = 15; c <= 24; c++) {
    if (c < 19 || c > 21) {
      setTile(c, 8, 7);
      setTile(c, 15, 7);
    } else {
      setTile(c, 8, 8); // Umbral de puerta transitable
      setTile(c, 15, 8);
    }
  }
  for (let r = 9; r <= 14; r++) {
    if (r < 11 || r > 12) {
      setTile(15, r, 7);
      setTile(24, r, 7);
    } else {
      setTile(15, r, 8);
      setTile(24, r, 8);
    }
  }

  // Server Room (Infra) partition with open doorway on left & bottom
  for (let c = 27; c <= 38; c++) {
    setTile(c, 11, 7);
    if (c < 31 || c > 33) {
      setTile(c, 17, 7);
    } else {
      setTile(c, 17, 8);
    }
  }
  for (let r = 12; r <= 16; r++) {
    if (r < 14 || r > 15) {
      setTile(27, r, 7);
    } else {
      setTile(27, r, 8);
    }
  }

  // Interior wing divider between Gestión/Datos (north) and UX (south-west)
  for (let c = 1; c <= 12; c++) {
    if (c < 5 || c > 8) {
      setTile(c, 11, 5);
    }
  }

  // 1. Sala Scrum — Gestión (station_gestion @ 224,192 -> col 7, row 6)
  setTile(6, 3, 18); // Pizarra Scrum
  setTile(7, 3, 18);
  setTile(7, 4, 9); // Escritorio
  setTile(8, 4, 23); // Lámpara
  setTile(6, 4, 15); // Silla
  setTile(2, 2, 20); // Planta
  setTile(3, 2, 31); // Archivador metálico

  // 2. Zona Analytics — Datos (station_datos @ 512,160 -> col 16, row 5)
  setTile(14, 3, 18); // Tablero métricas
  setTile(15, 3, 10);
  setTile(16, 3, 11);
  setTile(17, 3, 23); // Lámpara
  setTile(15, 4, 15);
  setTile(21, 2, 20); // Planta
  setTile(22, 2, 31); // Archivador metálico

  // 3. Estudio UX (station_ux @ 224,544 -> col 7, row 17)
  setTile(6, 15, 12);
  setTile(7, 15, 13);
  setTile(8, 15, 23); // Lámpara
  setTile(6, 16, 15);
  setTile(3, 18, 22); // Lounge UX
  setTile(4, 18, 22);
  setTile(2, 14, 20); // Planta

  // 4. Sala Central AURA (station_aura @ 640,384 -> col 20, row 12)
  setTile(18, 10, 23); // Lámpara juntas
  setTile(18, 11, 21); // Mesa juntas
  setTile(19, 11, 21);
  setTile(21, 11, 21);
  setTile(18, 12, 15);
  setTile(21, 12, 15);
  setTile(20, 16, 26); // Tapete recepción AURA (transitable)
  setTile(20, 17, 27); // Flecha guía hacia AURA (transitable)

  // 5. Zona Dev (station_dev @ 1024,224 -> col 32, row 7)
  setTile(31, 5, 9);
  setTile(32, 5, 10);
  setTile(33, 5, 23); // Lámpara
  setTile(31, 6, 15);
  setTile(26, 2, 30); // Dispensador de agua
  setTile(27, 2, 19); // Cafetera tech
  setTile(28, 2, 22); // Lounge descanso
  setTile(37, 2, 20); // Planta

  // 6. Cuarto de Servidores — Infra (station_infra @ 1056,480 -> col 33, row 15)
  for (const rack of SERVER_RACK_TILES) {
    setTile(rack.col, rack.row, 16);
  }
  setTile(34, 12, 29); // Canaleta de cables entre racks (transitable)
  setTile(33, 13, 14); // Consola infra
  setTile(34, 13, 23); // Lámpara
  setTile(32, 16, 28); // Franja precaución entrada servidores (transitable)

  // 7. Laboratorio QA (station_qa @ 512,608 -> col 16, row 19)
  setTile(14, 17, 18); // Checklist QA
  setTile(15, 17, 11);
  setTile(16, 17, 12);
  setTile(17, 17, 23); // Lámpara
  setTile(15, 18, 15);
  setTile(13, 21, 20);
  setTile(14, 21, 31); // Archivador metálico QA

  // 8. Centro Ciber (station_ciber @ 928,624 -> col 29, row 19.5)
  setTile(28, 17, 13);
  setTile(29, 17, 14);
  setTile(30, 17, 23); // Lámpara
  setTile(28, 18, 15);
  setTile(36, 21, 31); // Archivador metálico Ciber
  setTile(37, 21, 20);

  // Recepción / detalle cerca de entrada suroeste-central
  setTile(9, 8, 30); // Dispensador de agua recepción
  setTile(10, 8, 19); // Cafetera recepción
  setTile(11, 8, 20);

  return grid;
}

export const FLOOR_GRID: number[][] = buildFloorGrid();
export const OBJECT_GRID: number[][] = buildObjectGrid();

export function resolveStationId(stationOrSpecialty: string): StationId | null {
  const normalized = stationOrSpecialty.trim().toLowerCase();
  if (normalized in STATION_PLACEMENTS) {
    return normalized as StationId;
  }
  const prefixed = `station_${normalized}`;
  if (prefixed in STATION_PLACEMENTS) {
    return prefixed as StationId;
  }
  if (normalized === 'aura' || normalized === 'final') {
    return 'station_aura';
  }
  return null;
}
