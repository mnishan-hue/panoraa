---
name: OurAirports worldwide lookup in panoraa
description: How worldwide airport/runway data is sourced and wired into the sky renderer.
---

Panoraa originally shipped with a single hardcoded `SFO` airport (with hand-entered runway lat/lon)
in `src/lib/airports.ts`. Worldwide coverage was added using the free, static OurAirports dataset
rather than a paid aviation API.

- **Server side** (`artifacts/api-server/src/routes/airports.ts`): downloads
  `airports.csv` + `runways.csv` from `davidmegginson.github.io/ourairports-data/`, parses them with a
  small hand-rolled RFC4180 CSV parser (no CSV dependency existed in the project), and caches the
  built in-memory index for ~30 days (same lazy-fetch-with-stale-cache shape as the existing
  `routes/tle.ts` Celestrak integration). Exposes `/api/airports/search?q=`, `/api/airports/nearby?lat=&lon=`,
  and `/api/airports/:ident` (ICAO or IATA).
- **Client side** (`src/lib/airports.ts`): kept the original `Airport`/`Runway`/`SFO` shape (SFO is now
  just the hardcoded fallback default), added `searchAirports`/`nearbyAirports`/`fetchAirport` thin
  fetch wrappers.
- **Renderer**: `AIRPORTS` used to be a module-level constant imported directly into
  `renderer.ts`. It's now instance state — `Renderer.setAirports(list)` (mirrors the existing
  `setTles` pattern) — because the airport shown must change per session location, not be static.
- Both `dashboard.tsx` and `sky.tsx` auto-resolve the nearest airport via `nearbyAirports(lat, lon, 1)`
  whenever the location changes, filtered server-side to `large_airport`/`medium_airport`/`small_airport`
  types (raw nearest-by-distance often returns heliports/helipads first, which have no useful runways).
  `sky.tsx` additionally has a manual search box that overrides the auto-selection.
