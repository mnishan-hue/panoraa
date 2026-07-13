import airlinesData from "./airlines.json";
import typesData from "./types.json";

const AIRLINES = airlinesData as Record<string, string>;
const TYPES = typesData as Record<string, string>;

export function lookupType(code: string | undefined): string | undefined {
  if (!code) return undefined;
  return TYPES[code.toUpperCase()];
}

export function lookupAirline(callsign: string | undefined): string | undefined {
  if (!callsign) return undefined;
  const cs = callsign.trim().toUpperCase();
  if (cs.length < 4) return undefined;
  const prefix = cs.slice(0, 3);
  if (!/^[A-Z]{3}$/.test(prefix) || !/\d/.test(cs[3])) return undefined;
  return AIRLINES[prefix];
}

export interface RouteInfo {
  airline?: string;
  origin?: string;
  destination?: string;
  originName?: string;
  destName?: string;
  originLat?: number;
  originLon?: number;
  destLat?: number;
  destLon?: number;
}

export interface AircraftInfo {
  typeName?: string;
  registration?: string;
}

interface CacheEntry<T> {
  data: T | null;
  at: number;
}

const ROUTE_CACHE = new Map<string, CacheEntry<RouteInfo>>();
const AIRCRAFT_CACHE = new Map<string, CacheEntry<AircraftInfo>>();
const INFLIGHT = new Set<string>();
const TTL_MS = 12 * 3600_000;

function fresh<T>(e: CacheEntry<T> | undefined): boolean {
  return !!e && Date.now() - e.at < TTL_MS;
}

export function enrichSync(
  hex: string,
  callsign: string | undefined,
): { route?: RouteInfo; aircraft?: AircraftInfo } {
  const out: { route?: RouteInfo; aircraft?: AircraftInfo } = {};

  const acEntry = AIRCRAFT_CACHE.get(hex);
  if (fresh(acEntry)) {
    out.aircraft = acEntry!.data ?? undefined;
  } else {
    void fetchAircraftEnrich(hex);
  }

  if (callsign) {
    const cs = callsign.trim().toUpperCase();
    const rEntry = ROUTE_CACHE.get(cs);
    if (fresh(rEntry)) {
      out.route = rEntry!.data ?? undefined;
    } else {
      void fetchRouteEnrich(cs);
    }
  }

  return out;
}

async function fetchRouteEnrich(cs: string): Promise<void> {
  const key = "r:" + cs;
  if (INFLIGHT.has(key)) return;
  INFLIGHT.add(key);
  try {
    const res = await fetch(`/api/enrich/route/${encodeURIComponent(cs)}`, {
      signal: AbortSignal.timeout(8000),
    });
    let data: RouteInfo | null = null;
    if (res.ok) {
      const json = await res.json() as RouteInfo | null;
      data = json;
    }
    ROUTE_CACHE.set(cs, { data, at: Date.now() });
  } catch {
    // retry later
  } finally {
    INFLIGHT.delete(key);
  }
}

async function fetchAircraftEnrich(hex: string): Promise<void> {
  const key = "a:" + hex;
  if (INFLIGHT.has(key)) return;
  INFLIGHT.add(key);
  try {
    const res = await fetch(`/api/enrich/aircraft/${encodeURIComponent(hex)}`, {
      signal: AbortSignal.timeout(8000),
    });
    let data: AircraftInfo | null = null;
    if (res.ok) {
      const json = await res.json() as AircraftInfo | null;
      data = json;
    }
    AIRCRAFT_CACHE.set(hex, { data, at: Date.now() });
  } catch {
    // retry later
  } finally {
    INFLIGHT.delete(key);
  }
}
