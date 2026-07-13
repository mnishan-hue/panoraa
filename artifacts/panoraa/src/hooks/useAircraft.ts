import { useState, useEffect, useRef } from "react";
import type { Aircraft } from "@/lib/aircraft";
import { lookupAirline, lookupType, enrichSync } from "@/lib/enrich";

interface RawAircraft {
  hex?: string;
  flight?: string;
  lat?: number;
  lon?: number;
  alt_baro?: number | "ground";
  alt_geom?: number;
  gs?: number;
  track?: number;
  baro_rate?: number;
  squawk?: string;
  category?: string;
  r?: string;
  t?: string;
  seen?: number;
  rssi?: number;
}

function normalize(raw: RawAircraft): Aircraft | null {
  if (!raw.hex) return null;
  const onGround = raw.alt_baro === "ground";
  const flight = raw.flight?.trim() || undefined;
  const typeCode = raw.t;

  const ac: Aircraft = {
    hex: raw.hex,
    flight,
    lat: raw.lat,
    lon: raw.lon,
    altBaro: onGround ? null : typeof raw.alt_baro === "number" ? raw.alt_baro : null,
    altGeom: raw.alt_geom ?? null,
    gs: raw.gs,
    track: raw.track,
    baroRate: raw.baro_rate ?? null,
    squawk: raw.squawk,
    category: raw.category,
    onGround,
    registration: raw.r,
    typeCode,
    seen: raw.seen,
    rssi: raw.rssi,
    ts: Date.now(),
    airline: lookupAirline(flight),
    typeName: lookupType(typeCode),
  };
  return ac;
}

interface UseAircraftOptions {
  lat: number;
  lon: number;
  radiusMiles: number;
  pollMs?: number;
}

interface UseAircraftResult {
  aircraft: Aircraft[];
  count: number;
  connected: boolean;
  lastUpdate: number;
}

const NM_PER_MILE = 0.868976;
const MAX_AIRCRAFT = 60;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function useAircraft({ lat, lon, radiusMiles, pollMs = 3000 }: UseAircraftOptions): UseAircraftResult {
  const [aircraft, setAircraft] = useState<Aircraft[]>([]);
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stickyRef = useRef(new Map<string, Partial<Aircraft>>());

  useEffect(() => {
    let cancelled = false;

    const fetchAircraft = async () => {
      try {
        const radiusNm = Math.min(250, Math.ceil(radiusMiles * NM_PER_MILE) + 1);
        const url = `https://api.airplanes.live/v2/point/${lat}/${lon}/${radiusNm}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json() as { ac?: RawAircraft[] };
        if (cancelled) return;

        const list: Aircraft[] = [];
        const now = Date.now();

        for (const raw of json.ac ?? []) {
          const ac = normalize(raw);
          if (!ac) continue;

          const e = enrichSync(ac.hex, ac.flight);
          if (e.route) {
            ac.airline = ac.airline ?? e.route.airline;
            ac.origin = e.route.origin;
            ac.destination = e.route.destination;
            ac.originName = e.route.originName;
            ac.destName = e.route.destName;
            ac.originLat = e.route.originLat;
            ac.originLon = e.route.originLon;
            ac.destLat = e.route.destLat;
            ac.destLon = e.route.destLon;
          }
          if (e.aircraft) {
            ac.typeName = ac.typeName ?? e.aircraft.typeName;
            ac.registration = ac.registration ?? e.aircraft.registration;
          }

          const prev = stickyRef.current.get(ac.hex);
          if (prev) {
            ac.airline = ac.airline ?? prev.airline;
            ac.typeName = ac.typeName ?? prev.typeName;
            ac.origin = ac.origin ?? prev.origin;
            ac.destination = ac.destination ?? prev.destination;
            ac.originName = ac.originName ?? prev.originName;
            ac.destName = ac.destName ?? prev.destName;
            ac.originLat = ac.originLat ?? prev.originLat;
            ac.originLon = ac.originLon ?? prev.originLon;
            ac.destLat = ac.destLat ?? prev.destLat;
            ac.destLon = ac.destLon ?? prev.destLon;
          }

          stickyRef.current.set(ac.hex, {
            airline: ac.airline,
            typeName: ac.typeName,
            origin: ac.origin,
            destination: ac.destination,
            originName: ac.originName,
            destName: ac.destName,
            originLat: ac.originLat,
            originLon: ac.originLon,
            destLat: ac.destLat,
            destLon: ac.destLon,
          });

          list.push(ac);
        }

        if (stickyRef.current.size > 500) {
          const hexSet = new Set(list.map((a) => a.hex));
          for (const key of [...stickyRef.current.keys()].slice(0, 100)) {
            if (!hexSet.has(key)) stickyRef.current.delete(key);
          }
        }

        // Sort by distance from center, limit to MAX_AIRCRAFT for performance
        list.sort((a, b) => {
          const da = a.lat != null && a.lon != null ? haversineKm(lat, lon, a.lat, a.lon) : 9999;
          const db = b.lat != null && b.lon != null ? haversineKm(lat, lon, b.lat, b.lon) : 9999;
          return da - db;
        });

        setAircraft(list.slice(0, MAX_AIRCRAFT));
        setConnected(true);
        setLastUpdate(now);
      } catch {
        if (!cancelled) setConnected(false);
      }
    };

    void fetchAircraft();
    timerRef.current = setInterval(() => void fetchAircraft(), pollMs);

    return () => {
      cancelled = true;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [lat, lon, radiusMiles, pollMs]);

  return { aircraft, count: aircraft.length, connected, lastUpdate };
}
