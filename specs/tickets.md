# Tickets Verticales — ChambaBit ("Mi primera chamba tech")

Plan de ejecución vertical para Track **`2D-Web`** (`Phaser 3 + React + TypeScript + Vite + Tailwind + Zustand + Zod + ZzFX`).

---

### Ticket 0: Inicializar Base Phaser + React + Config + Greybox 3Cs + Telemetría y Archivos Open-Source
- **Objetivo Jugable:** Arrancar la app web en `http://localhost:5173`, completar el onboarding ligero (apodo opcional), caminar por la oficina Greybox top-down de 1280x768 con `WASD`/Flechas y clic/toque en suelo con cámara suavizada 60 FPS, colisionar limpiamente contra muebles/muros y consultar `window.__DEBUG_GAME__.getState()`.
- **Dependencias:** Ninguna
- **Archivos / Escenas / Assets involucrados:**
  - `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `netlify.toml`, `.env.example`, `LICENSE`, `LICENSE-CONTENT.md`
  - `.github/ISSUE_TEMPLATE/nuevo-escenario.yml`, `.github/ISSUE_TEMPLATE/bug-report.yml`, `.github/ISSUE_TEMPLATE/config.yml`
  - `src/config/specialties.ts`, `src/config/gameBalance.ts`, `src/config/communityLinks.ts`, `src/config/officeLayout.ts`
  - `src/game/config.ts`, `src/game/PhaserGame.tsx`, `src/game/debugBridge.ts`, `src/game/scenes/BootScene.ts`, `src/game/scenes/OfficeScene.ts`
  - `src/utils/analytics.ts`
- **Verificación de Telemetría / Playtest (Gherkin):**
  - **DADO** que la app carga en estado `ONBOARDING` y el jugador pulsa "Empezar Turno"
  - **CUANDO** el jugador se mueve con teclas `WASD` o hace clic en el suelo de la oficina
  - **ENTONCES** `window.__DEBUG_GAME__.getState()` reporta `phase: "PLAYING"`, cambio en `playerPos`, `fps >= 45` y `0` errores de consola
- **Subagente asignado:** `gameplay-phaser`

---

### Ticket 1: Motor Data-Driven de Escenarios (Zod + `import.meta.glob`), Core Loop 3 Bloques, AURA, ZzFX, Estados Dinámicos y Reporte Vocacional PNG
- **Objetivo Jugable:** Jugar una jornada completa de principio a fin: resolver Bloque 1 (`gestion`, `datos`, `ux`), Bloque 2 (`dev`, `infra`, `qa`, `ciber`) y Bloque 3 (`Incidente Final Integrado` con `dominoFlag`) interactuando con `[E]` o clic; escuchar SFX `ZzFX`, presenciar los cambios visuales de *Emergencia Austera* (`<= $0`) y *Overtime Pizza* (`> 18:00`), y obtener el **Reporte Vocacional** con gráfico 7D, perfil ante IA, `learningNotes` y descarga PNG de la **Tarjeta RPG** (`html-to-image`), además de pasar `pnpm run validate:scenarios`.
- **Dependencias:** Ticket 0
- **Archivos / Escenas / Assets involucrados:**
  - `src/content/scenarioSchema.ts`, `src/content/scenarioLoader.ts`
  - `src/content/scenarios/gestion/*.json`, `datos/*.json`, `ux/*.json`, `dev/*.json`, `infra/*.json`, `qa/*.json`, `ciber/*.json`, `final/*.json`
  - `scripts/validate-scenarios.ts` (`pnpm run validate:scenarios`)
  - `src/store/useGameStore.ts` (`chambabit_state_v1`, `schemaVersion`)
  - `src/audio/sfx.ts` (9 SFX en Web Audio `ZzFX`)
  - `src/ui/OnboardingModal.tsx`, `HudTopBar.tsx`, `ActiveTicketsPanel.tsx`, `IncidentModal.tsx`, `BlockTransitionBanner.tsx`, `HelpControlsModal.tsx`, `VocationalReportModal.tsx`, `RpgCard.tsx`, `SpecialtyRadarChart.tsx`
- **Verificación de Telemetría / Playtest (Gherkin):**
  - **DADO** que el juego está en `PLAYING` en el Bloque 1
  - **CUANDO** el jugador interactúa con las 3 estaciones del Bloque 1, las 4 del Bloque 2 y el Incidente Final del Bloque 3 (y se prueban `force_austerity` / `force_overtime`)
  - **ENTONCES** los estados `isAusterityMode`, `isOvertimeMode`, `dominoFlags` y `phase: "REPORT"` se actualizan sin errores de consola y la Tarjeta RPG genera un PNG descargable
- **Subagente asignado:** `gameplay-phaser`

---

### Ticket 2: Pipeline de Arte Pixel-Art 2D, Spritesheets Normalizados, Tileset, Props de Estado y Branding
- **Objetivo Jugable:** Reemplazar los placeholders Greybox por arte pixel-art 2D original, cohesivo y gratuito conforme a `asset-manifest.json`: Trainee 4 direcciones (`idle` + `walk`), AURA holográfica, Mateo, Valeria, Sofía y Carlos animados, tileset de oficina `32x32` con 4 pisos/muros/muebles, props dinámicos (`!`, `✓`, café frío, cajas de pizza, `Zzz`, chispas), favicon pixel-art y portada OpenGraph.
- **Dependencias:** `asset-manifest.json` (puede ejecutarse en paralelo con Tickets 0 y 1)
- **Archivos / Escenas / Assets involucrados:**
  - `public/assets/sprites/player_trainee.png` (128x384, 32x48 frames)
  - `public/assets/sprites/npc_aura.png` (192x96, 48x48 frames)
  - `public/assets/sprites/npc_mateo.png`, `npc_valeria.png`, `npc_sofia.png`, `npc_carlos.png` (128x48, 32x48 frames)
  - `public/assets/tilesets/tileset_office.png` (256x128, 32x32 frames)
  - `public/assets/sprites/props_states.png` (128x96, 32x32 frames)
  - `public/favicon.svg`, `public/favicon.png`, `public/og-cover.png`
  - `src/audio/sfx.ts` (pulido/ajuste final de presets ZzFX si requiere mejora acústica)
- **Verificación de Telemetría / Playtest (Gherkin):**
  - **DADO** el archivo `asset-manifest.json`
  - **CUANDO** se inspeccionan las dimensiones de cada PNG en `public/` y arranca `BootScene`
  - **ENTONCES** todas las rutas de `asset-manifest.json` existen con dimensiones exactas divisibles por `frameWidth`/`frameHeight`, fondo transparente real y cero errores 404
- **Subagente asignado:** `tech-artist-2d`

---

### Ticket 3: Ensamblaje de Nivel de Oficina, Animaciones Finales, Efectos de Iluminación Dinámica y Pulido Visual
- **Objetivo Jugable:** Integrar los spritesheets y el `tileset_office` reales en `OfficeScene`, configurar zonas visuales diferenciadas (madera cálida recepción/UX, alfombra técnica Dev/QA, piso técnico Servidores, sala de juntas AURA), LEDs parpadeantes en servidores, animaciones 4 direcciones del Trainee, NPCs animados, iluminación diurna vs *Emergencia Austera* (tinte frío + café frío) vs *Overtime Pizza* (noche azulada + halos cálidos de lámpara + cajas de pizza + burbujas `Zzz`), garantizando `pnpm run build` limpio.
- **Dependencias:** Tickets 0, 1 y 2
- **Archivos / Escenas / Assets involucrados:**
  - `src/game/scenes/BootScene.ts`
  - `src/game/scenes/OfficeScene.ts`
  - `src/config/officeLayout.ts`
  - `index.html` (meta tags OG / favicon)
- **Verificación de Telemetría / Playtest (Gherkin):**
  - **DADO** que todos los assets del `asset-manifest.json` están cargados en `OfficeScene`
  - **CUANDO** se ejecuta `pnpm run build` y se inicia la escena en navegador
  - **ENTONCES** `assetsLoaded` contiene todos los keys de spritesheets/tileset, las animaciones corren sin warnings y la tasa de frames se mantiene estable a 60 FPS
- **Subagente asignado:** `level-designer`

---

### Ticket 4: Playtest Automatizado E2E y Validación Visual (Desktop + Mobile Viewport)
- **Objetivo Jugable:** Verificar con Playwright en navegador real (Desktop `1280x720` y Mobile `390x844`) el flujo completo de ChambaBit: Onboarding, caminata física, apertura de incidentes con `[E]` y clic, decisiones con AURA/Auditoría/Manual, transición de Bloques 1 -> 2 -> 3, activación visual de *Emergencia Austera* y *Overtime Pizza*, *Incidente Final Integrado* con `dominoFlag`, *Reporte Vocacional* y exportación PNG de *Tarjeta RPG*, más validación de `pnpm run validate:scenarios` y cero errores de consola/red.
- **Dependencias:** Ticket 3
- **Archivos / Escenas / Assets involucrados:**
  - Tests / script Playwright de verificación E2E y capturas visuales
- **Verificación de Telemetría / Playtest (Gherkin):**
  - **DADO** el servidor Vite activo con `BypassSandbox: true`
  - **CUANDO** Playwright recorre la partida completa en Desktop y verifica responsividad móvil
  - **ENTONCES** todas las aserciones funcionales, visuales, de `localStorage` (`chambabit_state_v1`) y de consola (`0 errors`) pasan satisfactoriamente
- **Subagente asignado:** `qa-playtester`
