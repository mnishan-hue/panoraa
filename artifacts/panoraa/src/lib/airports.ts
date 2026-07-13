export interface Runway {
  leIdent: string;
  heIdent: string;
  le: [number, number];
  he: [number, number];
  widthFt: number;
}

export interface Airport {
  icao: string;
  name: string;
  runways: Runway[];
}

export const SFO: Airport = {
  icao: "KSFO",
  name: "SFO",
  runways: [
    { leIdent: "10L", heIdent: "28R", le: [37.628742, -122.39341], he: [37.613538, -122.35716], widthFt: 200 },
    { leIdent: "10R", heIdent: "28L", le: [37.626298, -122.393124], he: [37.61172, -122.358367], widthFt: 200 },
    { leIdent: "1L", heIdent: "19R", le: [37.607898, -122.38295], he: [37.626476, -122.37063], widthFt: 200 },
    { leIdent: "1R", heIdent: "19L", le: [37.606333, -122.381061], he: [37.627346, -122.367124], widthFt: 200 },
  ],
};

export const AIRPORTS: Airport[] = [SFO];

export interface AirportSummary {
  icao: string;
  iata: string | null;
  name: string;
  municipality: string | null;
  country: string;
  lat: number;
  lon: number;
  type: string;
}

export interface AirportNearby extends AirportSummary {
  distanceMi: number;
}

/** Search worldwide airports by ICAO/IATA code, name, or city (via OurAirports data). */
export async function searchAirports(query: string): Promise<AirportSummary[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const res = await fetch(`/api/airports/search?q=${encodeURIComponent(q)}`);
    if (!res.ok) return [];
    return (await res.json()) as AirportSummary[];
  } catch {
    return [];
  }
}

/** Find the nearest known airports to a lat/lon, e.g. to auto-select a default. */
export async function nearbyAirports(lat: number, lon: number, limit = 5): Promise<AirportNearby[]> {
  try {
    const res = await fetch(`/api/airports/nearby?lat=${lat}&lon=${lon}&limit=${limit}`);
    if (!res.ok) return [];
    return (await res.json()) as AirportNearby[];
  } catch {
    return [];
  }
}

/** Fetch full runway geometry for a single airport (by ICAO or IATA code). */
export async function fetchAirport(ident: string): Promise<Airport | null> {
  const code = ident.trim();
  if (!code) return null;
  try {
    const res = await fetch(`/api/airports/${encodeURIComponent(code)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { icao: string; name: string; runways: Runway[] };
    return { icao: data.icao, name: data.name, runways: data.runways };
  } catch {
    return null;
  }
}
