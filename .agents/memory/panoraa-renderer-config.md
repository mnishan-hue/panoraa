---
name: Panoraa renderer config dual-wiring
description: Adding a new sky-rendering setting in panoraa requires updating two separate places or it silently does nothing.
---

`artifacts/panoraa` has two independent settings shapes that must stay in sync for any new
`Renderer`/`Config` field to actually take effect:

1. `src/lib/config.ts` — `Config` interface + `DEFAULT_CONFIG` (used by `dashboard.tsx`, which has
   no settings panel and just inherits defaults via `mergeConfig`).
2. `src/pages/sky.tsx` — `ProjectionSettings` + `DEFAULT_SETTINGS` (used by the full Projection Mode
   settings panel; merged into `Config` via `mergeConfig(DEFAULT_CONFIG, { ...settings, centerLat, centerLon })`).

**Why:** the two pages evolved separately — `sky.tsx` is the full-featured settings UI, `dashboard.tsx`
("Ceiling Mode") has no equivalent panel and relies entirely on `DEFAULT_CONFIG`. A field added only to
one side type-checks fine but is a no-op on the other page.

**How to apply:** when adding a new visual/behavior toggle, add the field + default to *both*
`Config`/`DEFAULT_CONFIG` and `ProjectionSettings`/`DEFAULT_SETTINGS`, and make sure `mergeConfig`
does a shallow-merge (not overwrite) for any nested object fields (e.g. `constellations`,
`palette`, `fonts`) or per-key toggles will wipe each other out.

Also: `nextISSPass(fromMs, latDeg, lonDeg, tles, minAlt, horizonHours)` in `lib/celestial.ts` returns
a plain `number | null` timestamp (ms), not an object — easy to misassume it returns `{time, ...}`.
