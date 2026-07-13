
import { Router, type IRouter } from "express";

const router: IRouter = Router();

const API = "https://api.adsbdb.com/v0";
const TTL_MS = 12 * 3600_000;

interface RouteInfo {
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

interface AircraftInfo {
  typeName?: string;
  registration?: string;
}

interface CacheEntry<T> {
  data: T | null;
  at: number;
}

const routeCache = new Map<string, CacheEntry<RouteInfo>>();
const aircraftCache = new Map<string, CacheEntry<AircraftInfo>>();

function isFresh<T>(e: CacheEntry<T> | undefined): e is CacheEntry<T> {
  return !!e && Date.now() - e.at < TTL_MS;
}

router.get("/enrich/route/:callsign", async (req, res) => {
  const cs = req.params.callsign.toUpperCase();
  const cached = routeCache.get(cs);
  if (isFresh(cached)) {
    res.json(cached.data);
    return;
  }
  try {
    const upstream = await fetch(`${API}/callsign/${encodeURIComponent(cs)}`, {
      signal: AbortSignal.timeout(8000),
    });
    let data: RouteInfo | null = null;
    if (upstream.ok) {
      const json: any = await upstream.json();
      const fr = json?.response?.flightroute;
      if (fr) {
        data = {
          airline: fr.airline?.name,
          origin: fr.origin?.iata_code ?? fr.origin?.icao_code,
          destination: fr.destination?.iata_code ?? fr.destination?.icao_code,
          originName: fr.origin?.municipality,
          destName: fr.destination?.municipality,
          originLat: fr.origin?.latitude,
          originLon: fr.origin?.longitude,
          destLat: fr.destination?.latitude,
          destLon: fr.destination?.longitude,
        };
      }
    }
    routeCache.set(cs, { data, at: Date.now() });
    res.json(data);
  } catch (err) {
    req.log.warn({ err, cs }, "adsbdb route lookup failed");
    res.status(502).json(null);
  }
});

router.get("/enrich/aircraft/:hex", async (req, res) => {
  const hex = req.params.hex.toLowerCase();
  const cached = aircraftCache.get(hex);
  if (isFresh(cached)) {
    res.json(cached.data);
    return;
  }
  try {
    const upstream = await fetch(`${API}/aircraft/${encodeURIComponent(hex)}`, {
      signal: AbortSignal.timeout(8000),
    });
    let data: AircraftInfo | null = null;
    if (upstream.ok) {
      const json: any = await upstream.json();
      const a = json?.response?.aircraft;
      if (a) {
        data = {
          typeName: a.manufacturer && a.type ? `${a.manufacturer} ${a.type}` : a.type,
          registration: a.registration,
        };
      }
    }
    aircraftCache.set(hex, { data, at: Date.now() });
    res.json(data);
  } catch (err) {
    req.log.warn({ err, hex }, "adsbdb aircraft lookup failed");
    res.status(502).json(null);
  }
});

export default router;
