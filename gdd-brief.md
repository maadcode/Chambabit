# GDD Brief — ChambaBit ("Mi primera chamba tech")

## 1. High Concept & Fantasía del Jugador

- **Título:** **ChambaBit**
- **Slogan:** *"Mi primera chamba tech"*
- **High Concept:** Simulador vocacional interactivo de mundo abierto en una oficina 2D pixel-art (vista top-down) para estudiantes recién ingresados a Ingeniería de Sistemas / TI (enfoque Perú/LATAM, 100% en español neutro, gratuito y open-source, costo operativo \$0).
- **Fantasía del Jugador:** Eres un **Trainee** en su primer día caótico en una startup tecnológica. Puedes recorrer libremente la oficina, conversar con tus nuevos compañeros, enfrentarte a crisis reales traducidas a decisiones accesibles (sin requerir conocimientos previos de código) y descubrir, al final de tu turno, en qué áreas de la tecnología brillas de forma natural y cómo te relacionas con la Inteligencia Artificial.
- **Tono y Propuesta de Valor:** Cálido, humor sutil de oficina tech, inclusivo para estudiantes de 1er ciclo y **sin Game Over** — los errores tienen consecuencias visuales divertidas y aprendizaje tangible que culmina en un **Diagnóstico Vocacional Multidimensional** y una **Tarjeta RPG compartible**.

---

## 2. Track Elegido

- **Track:** **`2D-Web`**
- **Stack Técnico:**
  - **Motor 2D:** `Phaser 3` + `TypeScript` + `Vite` (escalado `Phaser.Scale.FIT`, 60 FPS, Object Pooling donde aplique, cero GC en `update`).
  - **Capa UI / HUD / Reporte:** `React` + `Tailwind CSS` + `Lucide Icons`.
  - **Estado y Persistencia:** `Zustand` + `localStorage` versionado (`chambabit_state_v1` con campo `schemaVersion`).
  - **Audio Retro Gratuito:** Web Audio API sintetizado (`ZzFX`), \$0 y sin archivos pesados.
  - **Validación de Contenido:** `Zod` + descubrimiento automático *Zero-Registration* con `import.meta.glob` de Vite (`src/content/scenarios/<especialidad>/<slug>.json`).
  - **Exportación Social & Analítica Opcional:** `html-to-image` (PNG de la Tarjeta RPG), wrapper opcional `src/utils/analytics.ts` para Umami (`VITE_UMAMI_WEBSITE_ID`, no-op si no está configurado), y `netlify.toml` listo para despliegue estático (`pnpm run build` -> `dist`).

---

## 3. Modo de Red / Interacción

- **Modo:** **`single-player`**
- **Arquitectura de Costo \$0:** 100% frontend estático, sin backend propio ni llamadas en vivo a APIs de LLM.
- **Interacción con IA (AURA):** Determinista y data-driven (COGS \$0). En cada incidente, AURA ofrece *"Autocompletar con IA"* con un balance ~50% ayuda real (ahorra tiempo y presupuesto) / ~50% trampa sutil (fuga de datos, dato duplicado/sesgado, sobrecosto cloud, bug en casos borde o mala UX) definida por JSON (`auraSuggestion.isTrap` y `hiddenConsequence`).
- **Integraciones Externas Opcionales (Sin Backend):**
  - Feedback / Contacto Universidades vía Formspree (`VITE_FORMSPREE_URL`).
  - Contribución de escenarios por Seniors vía GitHub Issue Template (`VITE_REPO_URL`).

---

## 4. Las 3Cs (Character, Camera, Controls) y Reglas Físicas

### Character (El Trainee)
- Avatar 2D pixel-art top-down con animaciones de 4 direcciones (idle y caminar) y fotocheck con el apodo opcional elegido en el onboarding.
- Velocidad ágil (~160–180 px/s en resolución lógica `960x540` o `1280x720` 16:9 con tiles de `32x32` px) y hitbox compacta en los pies para deslizarse suavemente alrededor de escritorios y sillas sin atascarse.

### Camera
- Vista **top-down 2D** con cámara `cameras.main.startFollow(player, true, 0.12, 0.12)` suavizada y acotada a los límites del mapa de la oficina (`setBounds`).
- Transiciones visuales dinámicas en cámara/iluminación según el estado de la jornada:
  - **Normal:** Paleta cálida de oficina diurna.
  - **Modo Emergencia Austera (Presupuesto <= \$0):** Atenuación de luces/tinte frío-apagado en Phaser, aparición de tazas de café frío y aviso de recorte.
  - **Modo Overtime Pizza (Hora > 18:00):** Paleta nocturna con tinte azulado/cálido en lámparas, aparición de cajas de pizza pixel-art en las mesas y bostezos cómicos en NPCs.

### Controls
- **Teclado:** `WASD` o `Flechas` para caminar; `E` / `Espacio` / `Enter` para interactuar con NPC o estación cercana.
- **Mouse / Touch (Accesibilidad):** Clic/toque en el suelo para moverse hacia el punto (pathing directo con deslizamiento en colisiones) y clic directo sobre un NPC/estación con señal `!` para acercarse e interactuar.
- **Bloqueo limpio de inputs:** Al abrirse un modal de incidente (React), el movimiento en Phaser se pausa inmediatamente para evitar desplazamientos accidentales.

### Reglas Físicas
- `Phaser.Physics.Arcade` sin gravedad (`gravity: { x: 0, y: 0 }`).
- Colisiones sólidas contra muros, escritorios, racks de servidores y sala de juntas; zonas de interacción (*triggers* de proximidad) alrededor de cada estación/NPC que muestran el prompt interactivo (`[E] Hablar con Mateo`).

---

## 5. Core Loop, Condición de Victoria/Derrota y HUD

### Core Loop (30 Segundos de Diversión)
1. **Explorar y Elegir:** El Trainee observa los indicadores `!` en la oficina (y la lista compacta de *Tickets Activos* en el HUD) y camina libremente hacia el incidente que más le llame la atención.
2. **Evaluar el Incidente:** Habla con el NPC de la estación (Mateo, Valeria, Sofía o Carlos), lee la situación cotidiana y analiza el botón tentador de **AURA ("Autocompletar con IA")**.
3. **Decidir Trade-offs:** Elige entre 3 opciones claras (confiar ciegamente en AURA, auditar/corregir con criterio o resolver manualmente) evaluando el impacto en tiempo, presupuesto y moral.
4. **Feedback Inmediato y Aprendizaje:** Recibe la reacción del equipo, actualiza el HUD y los efectos visuales de la oficina, registra telemetría vocacional oculta y guarda la `learningNote` (concepto real de la industria).

### Estructura de la Jornada (~12–15 min — Motor "Director de Jornada")
Al iniciar una partida nueva, el motor sortea **1 escenario al azar** por cada una de las 7 especialidades disponibles en `src/content/scenarios/<especialidad>/*.json` (funciona para cualquier `N >= 1`):
- **Bloque 1 — Mañana (09:00–12:30):** 3 incidentes activos simultáneos (**Gestión**, **Datos**, **UX**).
- **Bloque 2 — Tarde (12:30–16:30):** 4 incidentes activos simultáneos (**Dev**, **Infra**, **QA**, **Ciber**).
- **Bloque 3 — Cierre (16:30–18:00):** 1 **Incidente Final Integrado** en la Terminal Central / Sala de Juntas que reacciona a un `dominoFlag` acumulado de las decisiones previas y concluye la jornada.

### Condición de Victoria / Derrota (Sin Game Over)
- **No existe Game Over.** La jornada siempre culmina tras resolver el Incidente Final del Bloque 3.
- **Insignias de Supervivencia:**
  - *Turno Limpio* (Presupuesto > \$0 y hora <= 18:00).
  - *Emergencia Austera* (Presupuesto <= \$0 en algún tramo o al cierre).
  - *Overtime Pizza* (Pasó de las 18:00).
  - *(Combinable o priorizada según `gameBalance.ts`).*

### HUD y Capas UI (React + Tailwind)
- **HUD Superior Permanente:**
  - Reloj de Jornada (`09:00 AM` -> `06:00 PM+`).
  - Presupuesto del Sprint (inicia en `\$10,000` créditos).
  - Estabilidad / Moral del Equipo (`0%` – `100%`).
  - Botón de sonido (mute/unmute ZzFX) y botón de ayuda/controles.
- **Panel Compacto de Tickets Activos:** Muestra los incidentes pendientes del bloque actual y en qué zona de la oficina están.
- **Onboarding sin Login:** Modal inicial ligero donde el jugador ingresa opcionalmente su nombre/apodo (o juega como "Trainee Anónimo") y comienza directo.
- **Reporte Vocacional Final ("Tarjeta RPG"):**
  - Gráfico de afinidad en las 7 especialidades (destacando **Top 2 de afinidad natural** y **Área Ciega**).
  - **Perfil ante la IA** dinámico (*Auditor Crítico de IA*, *Arquitecto Pragmático*, *Copiloto Dependiente* o *Explorador Cauteloso*) basado en `ia_blind_trust` vs `ia_critical_audit` con ejemplos concretos de su partida.
  - Sección **"¿Qué acabas de aprender sin darte cuenta?"** con las `learningNotes` vividas y créditos a los autores (respetando anonimato).
  - **Tarjeta RPG Compartible:** Exportación real a PNG con `html-to-image` + botones de compartir a LinkedIn, X, WhatsApp y copiar texto para Discord.
  - **Botones de Comunidad (configurables en `src/config/communityLinks.ts`):** Feedback / Contacto Universidades (modal o enlace Formspree), *"Dona un escenario (Seniors)"* (GitHub Issue Template) y *"Jugar otro turno (nuevos escenarios aleatorios)"*.

---

## 6. Lista Preliminar de Assets (2D) y SFX para el MVP

*Todos los assets 2D y audio serán 100% originales, gratuitos, locales y sin marcas registradas, producidos bajo el pipeline `tech-artist-2d` (spritesheets pixel-art/procedurales normalizados + ZzFX).*

### Personajes (Spritesheets 32x32 o 32x48 px)
1. **`player_trainee`:** 4 direcciones (down, up, left, right) x idle + walk (4 frames/dir).
2. **`npc_aura`:** Terminal central holográfica animada (idle pulsante + estado alerta).
3. **`npc_mateo`:** Tech Lead (Dev & Infra) — idle animado.
4. **`npc_valeria`:** QA & Ciberseguridad — idle animado.
5. **`npc_sofia`:** Product & UX — idle animado.
6. **`npc_carlos`:** Project Manager / Negocio — idle animado.

### Entorno y Props de Oficina (`tileset_office`, 32x32 px)
- Pisos diferenciados por zona (madera cálida recepción/UX, alfombra técnica Dev/QA, piso técnico cuarto de servidores, sala de juntas).
- Muros, puertas, ventanales, escritorios con monitores, sillas, racks de servidores con LEDs parpadeantes, pizarra Scrum, cafetera y plantas.
- **Props de Estados Dinámicos y Feedback:**
  - Icono flotante `!` de incidente activo y check `✓` de estación resuelta.
  - Humo/chispas en servidores, alerta roja en monitor, burbujas de diálogo/bostezo (`Zzz`).
  - **Modo Emergencia Austera:** Tazas de café frío pixel-art + overlay de luces atenuadas.
  - **Modo Overtime Pizza:** Cajas de pizza pixel-art en mesas + overlay nocturno.
- **Branding:** Favicon pixel-art (`public/favicon.svg` / `.png`) e imagen OpenGraph básica para compartir.

### Audio Retro Gratuito (Web Audio `ZzFX`)
- `sfx_step`: Pasos suaves opcionales (bajo volumen).
- `sfx_interact`: Abrir diálogo/incidente.
- `sfx_aura_ping`: Sonido futurista/persuasivo de AURA.
- `sfx_decision_good`: Acorde positivo / resolución limpia.
- `sfx_decision_trap`: Glitcheo cómico / alerta de trampa de IA o penalización.
- `sfx_block_advance`: Fanfarria corta al avanzar de bloque (Mañana -> Tarde -> Cierre).
- `sfx_overtime` / `sfx_austerity`: Alerta humorística al entrar en Overtime Pizza o Emergencia Austera.
- `sfx_report_ready`: Fanfarria final del Reporte Vocacional.

---

## 7. Alcance del Greybox MVP (In-Scope Día 1 vs. Fase 2)

### In-Scope Día 1 (MVP v1 Completo y Desplegable)
- **Separación modular estricta:** `src/game/` (Phaser 3), `src/ui/` (React + Tailwind), `src/store/` (Zustand + `localStorage` `chambabit_state_v1` con `schemaVersion`), `src/content/scenarios/<especialidad>/<slug>.json`, `src/config/` (`gameBalance.ts`, `communityLinks.ts`, `specialties.ts`), `src/utils/analytics.ts`.
- **Oficina 2D explorable completa:** 7 estaciones mapeadas a las 7 especialidades + Terminal Central de AURA, 5 NPCs interactivos, movimiento teclado + clic/toque, colisiones sólidas y cámara fluida a 60 FPS.
- **Motor Director de Jornada + Zero-Registration:** Carga automática vía `import.meta.glob` + validación estricta con `Zod`. Incluye **7 escenarios base pulidos** (1 por especialidad: `dev`, `infra`, `datos`, `ciber`, `gestion`, `qa`, `ux`) + **Incidente Final Integrado** que reacciona a `dominoFlag`.
- **Estados Dinámicos Visuales:** *Modo Emergencia Austera* y *Modo Overtime Pizza* integrados entre Zustand y Phaser.
- **Reporte Vocacional + Tarjeta RPG:** Gráfico de afinidad 7D, Perfil ante la IA, `learningNotes` + créditos de autores, descarga PNG real (`html-to-image`), botones sociales y botones de comunidad (Formspree + GitHub Issue Template).
- **Telemetría QA (`window.__DEBUG_GAME__`):** Estado actual, posición del jugador, FPS, escenarios activos, teletransporte a estación (`teleportToStation`) y `triggerEvent` para playtesting automatizado con `qa-playtester`.
- **Infraestructura Open-Source y CI-Ready:**
  - Script `pnpm run validate:scenarios` (Zod: esquema, IDs únicos, cobertura de 7 especialidades y rangos seguros de balanceo).
  - `.github/ISSUE_TEMPLATE/nuevo-escenario.yml` (label `scenario:triage`, LinkedIn opcional, checkbox obligatorio CC BY-SA 4.0), `bug-report.yml` y `config.yml`.
  - `.env.example` (`VITE_FORMSPREE_URL`, `VITE_REPO_URL`, `VITE_UMAMI_WEBSITE_ID`), `.gitignore` (excluyendo `.env*`, `dist/`, `node_modules/`, `validation-report.md`, `game-squad-prompt.md`).
  - Doble licencia: `LICENSE` (MIT) y `LICENSE-CONTENT.md` (CC BY-SA 4.0).
  - `netlify.toml` + favicon pixel-art + meta tags OpenGraph.

### Fase 2 (Post-MVP / Comunidad)
- Expansión comunitaria del pool a `N >= 3` escenarios por especialidad mediante PRs automatizados desde Issues `scenario:triage`.
- Personalización visual del avatar del Trainee (ropa, cabello, accesorios).
- Modo "Modo Aula / Taller Docente" con guía imprimible y estadísticas agregadas anónimas.
- Minijuegos táctiles opcionales dentro de incidentes específicos y música chiptune de fondo conmutada por bloque horario.
