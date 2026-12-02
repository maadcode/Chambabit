# Cómo Contribuir a ChambaBit

¡Gracias por querer ayudar a estudiantes de primeros ciclos a descubrir su camino en tecnología! En ChambaBit existen **dos formas** de contribuir, con o sin código.

---

## Opción 1: Sin Código (Donar 1 Escenario Real)

Ideal para profesionales tech, líderes de equipo, docentes y egresados que quieren compartir una situación cotidiana de su trabajo:

1. Abre la plantilla [**Nuevo Escenario**](https://github.com/maadcode/chambabit/issues/new?template=nuevo-escenario.yml&labels=scenario%3Atriage).
2. Explica el incidente en lenguaje cotidiano comprensible para un estudiante de 1er ciclo.
3. Describe la propuesta de **AURA** (si es una ayuda real o una trampa sutil) y las 3 opciones del Trainee (`ia_blind_trust`, `ia_critical_audit`, `manual`).
4. **Regla de privacidad:** No incluyas nombres reales de empresas, clientes ni datos personales.
5. **Licencia:** Tu aporte se publicará bajo **CC BY-SA 4.0** con crédito opcional a tu nombre/alias y LinkedIn (o de forma anónima).

El equipo mantenedor etiquetará tu issue (`scenario:triage` -> `scenario:in-pr` -> `scenario:credited`) al convertirlo en escenario jugable.

---

## Opción 2: Con Código o Escenarios JSON (Pull Request)

### 1. Preparar el Entorno Local

Requisitos: **Node.js 20+** y **pnpm**.

```bash
git clone https://github.com/maadcode/chambabit.git
cd chambabit
pnpm install
pnpm run dev
```

### 2. Agregar un Escenario en JSON

Los escenarios se cargan automáticamente (*Zero-Registration*) desde `src/content/scenarios/<especialidad>/<slug>.json`:

- Especialidades válidas: `gestion`, `datos`, `ux`, `dev`, `infra`, `qa`, `ciber` (y `final` para cierres integrados).
- El `id` debe ir en `kebab-case` minúsculas y coincidir con el esquema Zod de `src/content/scenarioSchema.ts`.
- Si `auraSuggestion.isTrap` es `true`, debes incluir `hiddenConsequence`.
- Las URLs de `author.linkedin` (si se incluyen) deben empezar con `https://`.
- Cada escenario debe enseñar un concepto real en `learningNote` sin requerir conocimientos previos de programación.

### 3. Validaciones Obligatorias Antes del PR

Asegúrate de que todos los checks pasen en local:

```bash
pnpm run validate:scenarios
pnpm run typecheck
pnpm run build
```

### 4. Convenciones de Git y Pull Request

- Crea una rama descriptiva (`feat/<nombre>`, `content/<slug-escenario>`, `fix/<detalle>`).
- Usa **Conventional Commits** en imperativo y minúsculas (ej. `feat(content): add cloud cost scenario`, `fix(ui): improve mobile modal spacing`).
- Completa el checklist de la plantilla de Pull Request.
- Nunca subas archivos `.env` con credenciales reales ni secretos.

---

## Licencias de tus Aportes

- Todo aporte de **código** se licencia bajo **MIT** ([LICENSE](./LICENSE)).
- Todo aporte de **escenarios y contenido educativo** en `src/content/scenarios/` se licencia bajo **CC BY-SA 4.0** ([LICENSE-CONTENT.md](./LICENSE-CONTENT.md)).
