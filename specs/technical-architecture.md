# Especificación Técnica de Arquitectura — ChambaBit

## 1. Resumen y Stack (`Track 2D-Web`, `single-player`, Costo $0)

- **Motor 2D:** `Phaser 3` (`Phaser.Scale.FIT`, `Phaser.Scale.CENTER_BOTH`, resolución lógica `960x540`, `pixelArt: true`, `roundPixels: true`, `Arcade Physics` con gravedad `0,0`).
- **Frontend UI / HUD / Reporte:** `React 19` + `TypeScript` + `Tailwind CSS` + `Lucide React`.
- **Estado y Persistencia:** `Zustand` + persistencia en `localStorage` bajo clave **`chambabit_state_v1`** con campo obligatorio `schemaVersion: 1` y migración defensiva ante versiones obsoletas o corruptas.
- **Validación de Contenido:** `Zod` + descubrimiento automático *Zero-Registration* con `import.meta.glob('../content/scenarios/**/*.json', { eager: true })` (Vite).
- **Audio Procedural Retro:** `Web Audio API` sintetizado estilo **`ZzFX`** en `src/audio/sfx.ts` (costo $0, cero archivos externos pesados, soporte `mute/unmute` inmediato).
- **Exportación & Analítica:** `html-to-image` (`toPng`) para descargar la **Tarjeta RPG** en PNG; `src/utils/analytics.ts` para eventos opcionales Umami (`VITE_UMAMI_WEBSITE_ID`, no-op seguro si no está definido).

---

## 2. Estructura Modular Obligatoria

```text
├── .env.example
├── .github/
│   └── ISSUE_TEMPLATE/
│       ├── config.yml
│       ├── bug-report.yml
│       └── nuevo-escenario.yml
├── LICENSE                       # MIT (código fuente)
├── LICENSE-CONTENT.md            # CC BY-SA 4.0 (escenarios narrativos)
├── netlify.toml                  # Build estático pnpm run build -> dist
├── asset-manifest.json           # Contrato único de assets 2D y ZzFX
├── index.html                    # Meta tags OpenGraph + título español
├── package.json                  # Scripts dev, build, validate:scenarios, typecheck
├── public/
│   ├── favicon.svg
│   ├── favicon.png
│   ├── og-cover.png
│   └── assets/
│       ├── sprites/              # player_trainee.png, npc_*.png, props_states.png
│       └── tilesets/             # tileset_office.png
├── scripts/
│   └── validate-scenarios.ts     # CLI Zod: pnpm run validate:scenarios
└── src/
    ├── audio/
    │   └── sfx.ts                # Motor ZzFX + 9 presets de sonido
    ├── config/
    │   ├── communityLinks.ts     # Formspree, GitHub Issue Template URL, repo URL
    │   ├── gameBalance.ts        # Constantes de presupuesto, tiempo, moral, badges, perfiles IA
    │   ├── officeLayout.ts       # Mapa declarativo 40x24 tiles (32px) = 1280x768, zonas, colisiones, spawns
    │   └── specialties.ts        # 7 especialidades + metadata, colores, NPC y estación asociada
    ├── content/
    │   ├── scenarioSchema.ts     # Esquemas Zod (BaseScenarioSchema, FinalScenarioSchema)
    │   ├── scenarioLoader.ts     # import.meta.glob Zero-Registration + sorteo por turno
    │   └── scenarios/
    │       ├── gestion/          # >= 1 escenario JSON
    │       ├── datos/            # >= 1 escenario JSON
    │       ├── ux/               # >= 1 escenario JSON
    │       ├── dev/              # >= 1 escenario JSON
    │       ├── infra/            # >= 1 escenario JSON
    │       ├── qa/               # >= 1 escenario JSON
    │       ├── ciber/            # >= 1 escenario JSON
    │       └── final/            # Incidente Final Integrado con dominoFlag
    ├── game/
    │   ├── PhaserGame.tsx        # Contenedor React que monta/desmonta Phaser sin recrearlo en cada render
    │   ├── config.ts             # Configuración Phaser 3 (960x540 FIT, pixelArt, Arcade 0g)
    │   ├── debugBridge.ts        # Implementación de window.__DEBUG_GAME__ para QA
    │   └── scenes/
    │       ├── BootScene.ts      # Carga asset-manifest.json + fallbacks Greybox procedurales
    │       └── OfficeScene.ts    # Mundo top-down, colisiones, click-to-move, pooling, estados visuales
    ├── store/
    │   └── useGameStore.ts       # Store Zustand + Director de Jornada + localStorage chambabit_state_v1
    ├── ui/
    │   ├── ActiveTicketsPanel.tsx
    │   ├── BlockTransitionBanner.tsx
    │   ├── HelpControlsModal.tsx
    │   ├── HudTopBar.tsx
    │   ├── IncidentModal.tsx
    │   ├── OnboardingModal.tsx
    │   ├── RpgCard.tsx
    │   ├── SpecialtyRadarChart.tsx
    │   └── VocationalReportModal.tsx
    ├── utils/
    │   └── analytics.ts
    ├── App.tsx
    └── main.tsx
```

---

## 3. Contrato Data-Driven de Escenarios (`Zod` + `import.meta.glob`)

### 3.1 Especialidades (`SpecialtyId`)
1. `gestion` — Gestión de Proyectos / Producto (**Carlos**, Sala Scrum / Gestión)
2. `datos` — Ciencia e Ingeniería de Datos (**Carlos**, Zona Analytics / Datos)
3. `ux` — Diseño UX / Producto (**Sofía**, Estudio UX)
4. `dev` — Desarrollo de Software (**Mateo**, Zona Dev)
5. `infra` — Infraestructura / Cloud (**Mateo**, Cuarto de Servidores)
6. `qa` — Testing / QA (**Valeria**, Laboratorio QA)
7. `ciber` — Ciberseguridad (**Valeria**, Centro de Seguridad)

### 3.2 Esquema de Escenario Base (`BaseScenarioSchema`)
Cada JSON en `src/content/scenarios/<especialidad>/<slug>.json`:
```ts
{
  id: string;                 // único global, kebab-case
  specialty: 'dev' | 'infra' | 'datos' | 'ciber' | 'gestion' | 'qa' | 'ux';
  block: 1 | 2;               // Bloque 1: gestion, datos, ux | Bloque 2: dev, infra, qa, ciber
  stationId: string;          // ej. 'station_dev', 'station_infra', ...
  npcId: 'npc_mateo' | 'npc_valeria' | 'npc_sofia' | 'npc_carlos';
  npcName: string;
  npcRole: string;
  title: string;
  context: string;            // Situación cotidiana comprensible en 1er ciclo (sin gatekeeping técnico)
  auraSuggestion: {
    promptLabel: string;      // Ej. "Autocompletar con AURA: Desplegar fix generado al vuelo"
    pitch: string;            // Cómo AURA intenta persuadir al Trainee
    isTrap: boolean;          // ~50% true / ~50% false en el pool
    hiddenConsequence?: string;
  };
  choices: [                  // Exactamente 3 opciones claras
    {
      id: string;
      label: string;          // Título breve de la decisión
      description: string;    // Trade-off visible para el jugador
      kind: 'ia_blind_trust' | 'ia_critical_audit' | 'manual';
      timeDeltaMinutes: number;       // Entre 15 y 120 min
      budgetDelta: number;            // Entre -4000 y +2500 créditos
      stabilityDelta: number;         // Entre -35 y +25 %
      affinityWeights: Partial<Record<SpecialtyId, number>>; // Peso primario + secundarios
      feedback: string;               // Reacción inmediata del equipo
      emitsDominoFlag?: string;       // Flag opcional para el Incidente Final
    }
  ];
  learningNote: string;       // Concepto real de industria explicado sin tecnicismos opacos
  author: {
    name: string;             // "Comunidad ChambaBit" o nombre/alias del autor
    role?: string;
    linkedin?: string;        // Opcional, respetando privacidad
    anonymous?: boolean;
  };
}
```

### 3.3 Esquema de Incidente Final Integrado (`FinalScenarioSchema`)
Ubicado en `src/content/scenarios/final/<slug>.json`:
- Estación: `station_aura` (Terminal Central / Sala de Juntas, **AURA + Equipo completo**).
- Incluye un arreglo `dominoVariants` que mapea `dominoFlags` acumulados durante la jornada (`leaked_keys`, `untested_hotfix`, `dirty_dataset`, `overprovisioned_cloud`, `bad_ux_checkout`, `scope_creep_chaos`, etc.) a una introducción dinámica y ajuste de riesgo, además de un `defaultVariant` cuando el jugador evitó trampas críticas.
- Sus 3 opciones permiten cerrar el lanzamiento de la startup y gatillan la transición al **Reporte Vocacional (`REPORT`)**.

---

## 4. Motor "Director de Jornada" y Reglas de Balanceo (`src/config/gameBalance.ts`)

- **Inicio de Turno:**
  - Hora: `09:00 AM` (`540` minutos).
  - Presupuesto: `$10,000` créditos.
  - Estabilidad / Moral: `80%` (clamped `0..100`).
  - Se sortea 1 escenario por cada una de las 7 especialidades (`N >= 1`).
- **Progresión por Bloques:**
  - **Bloque 1 — Mañana (`09:00–12:30`):** Activa simultáneamente `[gestion, datos, ux]`. Al completar los 3, avanza a Bloque 2 (`sfx_block_advance` + `BlockTransitionBanner`, ajustando el reloj al menos a `12:30` si iba muy rápido o conservando el reloj real si ya superó `12:30`).
  - **Bloque 2 — Tarde (`12:30–16:30`):** Activa simultáneamente `[dev, infra, qa, ciber]`. Al completar los 4, avanza a Bloque 3 (`sfx_block_advance` + `BlockTransitionBanner`, ajustando el reloj al menos a `16:30` si iba por debajo).
  - **Bloque 3 — Cierre (`16:30–18:00`):** Activa el **Incidente Final Integrado** en la Terminal Central de AURA. Al resolverlo, abre el **Reporte Vocacional** (`sfx_report_ready`).
- **Estados Visuales Dinámicos (Zustand <-> Phaser):**
  - **Normal:** Paleta cálida de oficina diurna.
  - **Modo Emergencia Austera (`budget <= 0`):** Atenuación fría/apagada en cámara/overlay Phaser, aparición de **tazas de café frío** en mesas, banner/aviso de recorte presupuestal, SFX `sfx_austerity`. Se registra `everEnteredAusterity = true`.
  - **Modo Overtime Pizza (`currentMinutes > 1080`, es decir, > `18:00`):** Paleta nocturna azulada con halo cálido en lámparas de escritorio, aparición de **cajas de pizza pixel-art** en mesas, burbujas `Zzz` cómicas sobre NPCs, SFX `sfx_overtime`.
- **Insignias de Supervivencia (Sin Game Over):**
  - `Turno Limpio`: `!everEnteredAusterity && currentMinutes <= 1080`
  - `Emergencia Austera`: `everEnteredAusterity`
  - `Overtime Pizza`: `currentMinutes > 1080`
- **Perfil ante la IA (Calculado dinámicamente):**
  - **Auditor Crítico de IA:** `ia_critical_audit >= 3` y `traps_fallen === 0` (o ratio de auditoría dominante).
  - **Arquitecto Pragmático:** Balance sano entre `ia_critical_audit`, `manual` y uso selectivo sin caer en trampas graves.
  - **Copiloto Dependiente:** `ia_blind_trust >= 3` o mayoría de decisiones delegadas ciegamente a AURA.
  - **Explorador Cauteloso:** Predominio de decisiones `manual` o mínima dependencia de AURA.
  - Incluye ejemplos concretos extraídos de `resolvedScenarios` (ej. *"Detectaste la trampa de AURA en..."* o *"Confiaste en AURA en..."*).

---

## 5. Arquitectura Phaser 3, Mapa Declarativo y Rendimiento 60 FPS

- **Mapa (`src/config/officeLayout.ts`):**
  - Grid de `40 x 24` tiles (`32x32` px => `1280 x 768` px), dentro de cámara `960 x 540` con `startFollow(player, true, 0.12, 0.12)` y `setBounds(0, 0, 1280, 768)`.
  - 7 Estaciones claramente distribuidas por zonas temáticas + Terminal Central AURA en el centro:
    1. `station_aura` (Centro / Sala de Juntas): Terminal holográfica **AURA** `(640, 384)`
    2. `station_gestion` (Noroeste — Sala Scrum): **Carlos** `(224, 192)`
    3. `station_datos` (Norte — Analytics): **Carlos** `(512, 160)` (o estación terminal de Datos con indicador propio junto a pizarra de métricas; nota: cada estación tiene su propia posición/desk única para evitar superposición de marcadores `!`)
    4. `station_ux` (Oeste — Estudio UX): **Sofía** `(224, 544)`
    5. `station_dev` (Este — Zona Dev): **Mateo** `(1024, 224)`
    6. `station_infra` (Noreste — Cuarto de Servidores): **Mateo** `(1056, 480)`
    7. `station_qa` (Suroeste — Lab QA): **Valeria** `(512, 608)`
    8. `station_ciber` (Sureste — Centro Ciber): **Valeria** `(928, 624)`
  - *Nota sobre NPCs y Estaciones:* Aunque hay 4 NPCs humanos (`Mateo`, `Valeria`, `Sofía`, `Carlos`) + `AURA` (5 NPCs en total), cada una de las 7 especialidades + Terminal Central ocupa una estación física única con su propio trigger de proximidad, monitor/equipo y marcador flotante `!` / `✓`. Los 4 NPCs humanos se ubican en sus zonas principales y/o acompañan su estación activa del bloque actual para que el jugador siempre identifique fácilmente con quién hablar.
- **Controles & Bloqueo de Inputs:**
  - Teclado: `WASD` + Flechas para moverse (`170 px/s`), `E` / `Espacio` / `Enter` para interactuar con la estación activa más cercana.
  - Mouse / Touch: Clic en piso mueve al Trainee hacia el punto objetivo (con cancelación si encuentra obstáculo o recibe tecla WASD); clic directo sobre una estación/NPC activo fija el destino junto a esa estación y abre el incidente automáticamente al llegar al radio de interacción (`~64 px`).
  - **Lock:** Cuando `useGameStore.getState().phase !== 'PLAYING'`, la velocidad del cuerpo físico se fuerza a `(0, 0)` y se ignora todo input de movimiento en Phaser.
- **Object Pooling y Cero GC:**
  - Pool `Phaser.GameObjects.Group` (`maxSize: 32`) para partículas de humo/chispas de servidores, destellos de resolución y burbujas `Zzz`.
  - Vectores temporales pre-alojados en `OfficeScene` (cero `new Phaser.Math.Vector2` dentro de `update()`).
  - Delta time clamping: `const dt = Math.min(delta, 100) / 1000`.
  - Limpieza completa en `shutdown` / `destroy` (desuscripción de Zustand `unsubscribe`, listeners de teclado/puntero).

---

## 6. Telemetría de Debug (`window.__DEBUG_GAME__`)

Expuesta globalmente en `window.__DEBUG_GAME__` (accesible en `dev` y `preview` para Playwright QA):
- `getState()`: devuelve `{ phase, currentBlock, currentMinutes, formattedTime, budget, stability, isAusterityMode, isOvertimeMode, activeScenarioIds, resolvedCount, dominoFlags, activeIncidentId, playerName, fps, playerPos, nearestStationId, stationPositions, assetsLoaded }`.
- `teleportToStation(stationOrSpecialtyId)`: teletransporta al jugador junto a la estación indicada (`station_dev` o `dev`, `aura`, etc.) y retorna `boolean`.
- `teleportTo(x, y)`: mueve al jugador a coordenadas de mundo.
- `interactWithNearest()`: abre el incidente de la estación activa cercana.
- `triggerEvent(name, payload)`: soporta `'start_shift'`, `'open_incident'`, `'resolve_incident'`, `'force_austerity'`, `'force_overtime'`, `'complete_current_block'`.
- `getScenarioPool()`: retorna los escenarios sorteados en la partida actual.
