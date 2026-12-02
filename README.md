# ChambaBit — *Mi primera chamba tech*

> **Sobrevive a un día caótico en una oficina tech 2D y descubre tu especialidad en 15 minutos. 100% gratis, sin código previo y open-source.**

[![CI](https://github.com/maadcode/chambabit/actions/workflows/ci.yml/badge.svg)](https://github.com/maadcode/chambabit/actions/workflows/ci.yml)
[![Licencia Código: MIT](https://img.shields.io/badge/C%C3%B3digo-MIT-cyan.svg)](./LICENSE)
[![Licencia Contenido: CC BY-SA 4.0](https://img.shields.io/badge/Contenido-CC%20BY--SA%204.0-amber.svg)](./LICENSE-CONTENT.md)

---

## Propósito Social

**ChambaBit** es un simulador vocacional 2D pixel-art diseñado para estudiantes recién ingresados a Ingeniería de Sistemas, Ciencias de la Computación y carreras afines en Perú y LATAM.

Elegir especialidad en los primeros ciclos suele ser difícil cuando todo suena abstracto. En lugar de un cuestionario frío, aquí vives **1 día laboral completo como Trainee** en una startup tecnológica: recorres la oficina, conversas con tu equipo, enfrentas crisis cotidianas y decides cuándo confiar en **AURA** (tu Copiloto de IA) y cuándo auditarla con criterio humano. **No existe Game Over**: cada decisión enseña un concepto real de la industria y construye tu diagnóstico vocacional.

---

## Los 7 Pilares de Tecnología + Perfil ante la IA

Cada partida sortea escenarios de forma dinámica en 3 bloques (**Mañana**, **Tarde** e **Incidente Final Integrado**) para medir tu afinidad natural en:

1. **Desarrollo (`dev`)** — lógica, corrección de bugs y arquitectura práctica.
2. **Infraestructura / Cloud (`infra`)** — disponibilidad, escalabilidad y costos en la nube.
3. **Datos (`datos`)** — limpieza, verificación de métricas y decisiones con evidencia.
4. **Ciberseguridad (`ciber`)** — prevención de fugas, privacidad y defensa.
5. **Gestión de Proyectos / Producto (`gestion`)** — alcance, tiempos, presupuesto y prioridades.
6. **Testing / QA (`qa`)** — casos límite, prevención de fallos y calidad.
7. **Diseño UX (`ux`)** — empatía, flujos claros y experiencia de usuario.

Al finalizar tu turno recibes:
- **Gráfico de afinidad 7D** (Top 2 de afinidad natural y área a explorar).
- **Perfil frente a la IA** (*Auditor Crítico de IA*, *Arquitecto Pragmático*, *Copiloto Dependiente* o *Explorador Cauteloso*).
- **Notas de aprendizaje** (*"¿Qué acabas de aprender sin darte cuenta?"*) con créditos a quienes donaron cada escenario.
- **Tarjeta RPG descargable en PNG** lista para compartir en LinkedIn, X, WhatsApp o Discord.

---

## Cómo Jugar

- **Teclado (Desktop):** `WASD` o `Flechas` para caminar por la oficina; `E`, `Espacio` o `Enter` para hablar con un compañero o terminal cercana.
- **Mouse / Touch (Desktop y Móvil):** haz clic o toca el suelo para caminar, o toca directamente a un personaje/estación con el indicador `!` para acercarte e interactuar.
- **Duración estimada:** ~12 a 15 minutos por turno (tu progreso se guarda localmente en tu navegador).

### Ejecutar en Local

Requisitos: **Node.js 20+** y **pnpm**.

```bash
pnpm install
pnpm run dev
```

Abre la URL que muestra Vite (por defecto `http://localhost:5173`).

Comandos de verificación:

```bash
pnpm run validate:scenarios  # Valida todos los escenarios JSON con Zod
pnpm run typecheck           # Verifica tipos TypeScript
pnpm run build               # Compila bundle de producción en dist/
```

---

## ¿Trabajas en Tech? Dona 1 Día Real de tu Carrera

ChambaBit crece gracias a profesionales, docentes y egresados que comparten anécdotas reales de su día a día para orientar a ingresantes:

- **Sin escribir código:** solo abre un Issue con la plantilla [**Nuevo Escenario**](https://github.com/maadcode/chambabit/issues/new?template=nuevo-escenario.yml&labels=scenario%3Atriage).
- **Privacidad obligatoria:** usa historias anónimas o ficticias; nunca incluyas nombres reales de empresas, clientes ni personas.
- **Créditos opcionales:** puedes incluir tu nombre/alias y tu URL de LinkedIn para aparecer en el Reporte Vocacional del juego (o contribuir de forma anónima).
- **Licencia abierta:** los escenarios donados se publican bajo **CC BY-SA 4.0** para que siempre sean gratuitos para estudiantes y universidades.

Si quieres aportar código o escenarios en JSON directamente por Pull Request, revisa [CONTRIBUTING.md](./CONTRIBUTING.md) y nuestro [Código de Conducta](./CODE_OF_CONDUCT.md).

---

## Stack Técnico (Arquitectura $0)

- **Motor 2D:** Phaser 3 (`Phaser.Scale.FIT`, vista top-down pixel-art, zero-GC en `update`)
- **UI & Estado:** React 19, TypeScript, Tailwind CSS v4, Zustand, Lucide Icons
- **Audio:** Web Audio API sintetizado (`ZzFX`, sin archivos de audio externos)
- **Contenido & Validación:** Zod + descubrimiento automático con `import.meta.glob`
- **Exportación & Telemetría opcional:** `html-to-image` (PNG), Formspree (feedback opcional) y Umami (opcional, sin cookies invasivas)
- **Calidad & Hosting:** Vite, Playwright E2E y despliegue estático en Netlify

---

## Licencias y Créditos

- **Código fuente:** [MIT License](./LICENSE).
- **Escenarios narrativos y notas educativas (`src/content/scenarios/`):** [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](./LICENSE-CONTENT.md).
- **Créditos:** Creado para la comunidad estudiantil tech junto a los autores de escenarios acreditados dentro de cada archivo en `src/content/scenarios/` y en el Reporte Vocacional de cada partida.
