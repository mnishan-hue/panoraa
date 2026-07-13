import * as Astronomy from "astronomy-engine";
import * as satellite from "satellite.js";
import { STARS } from "./stars";

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

export type SkyKind = "sun" | "moon" | "star" | "satellite" | "iss" | "planet";

export interface SkyBody {
  kind: SkyKind;
  name?: string;
  id?: string;
  az: number;
  alt: number;
  mag?: number;
  illum?: number;
  waning?: boolean;
}

/** Naked-eye planets worth rendering in the sky layer, in rough order of
 * how often/bright they show up to the unaided eye. */
const PLANETS: { id: string; name: string; body: Astronomy.Body }[] = [
  { id: "venus", name: "Venus", body: Astronomy.Body.Venus },
  { id: "jupiter", name: "Jupiter", body: Astronomy.Body.Jupiter },
  { id: "mars", name: "Mars", body: Astronomy.Body.Mars },
  { id: "mercury", name: "Mercury", body: Astronomy.Body.Mercury },
  { id: "saturn", name: "Saturn", body: Astronomy.Body.Saturn },
];

export interface Tle {
  name: string;
  line1: string;
  line2: string;
}

export interface Sky {
  sun?: SkyBody;
  moon?: SkyBody;
  stars: SkyBody[];
  sats: SkyBody[];
  planets: SkyBody[];
}

export interface SkyOpts {
  sun: boolean;
  moon: boolean;
  stars: boolean;
  satellites: boolean;
  planets: boolean;
  magLimit: number;
  tles: Tle[];
}

function norm360(d: number): number {
  return ((d % 360) + 360) % 360;
}

function starAltAz(raDeg: number, decDeg: number, lstHours: number, latDeg: number) {
  const ra = raDeg * D2R;
  const dec = decDeg * D2R;
  const lat = latDeg * D2R;
  const H = lstHours * 15 * D2R - ra;
  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const cosAz = (Math.sin(dec) - Math.sin(alt) * Math.sin(lat)) / (Math.cos(alt) * Math.cos(lat));
  const sinAz = (-Math.sin(H) * Math.cos(dec)) / Math.cos(alt);
  const az = norm360(Math.atan2(sinAz, cosAz) * R2D);
  return { az, alt: alt * R2D };
}

function bodyAltAz(body: Astronomy.Body, date: Date, observer: Astronomy.Observer): { az: number; alt: number } {
  const eq = Astronomy.Equator(body, date, observer, true, true);
  const hor = Astronomy.Horizon(date, observer, eq.ra, eq.dec, "normal");
  return { az: hor.azimuth, alt: hor.altitude };
}

const satrecCache = new Map<string, satellite.SatRec>();
function getSatrec(tle: Tle): satellite.SatRec | null {
  const key = tle.line1 + tle.line2;
  let rec = satrecCache.get(key);
  if (!rec) {
    try {
      rec = satellite.twoline2satrec(tle.line1, tle.line2);
    } catch {
      return null;
    }
    satrecCache.set(key, rec);
  }
  return rec;
}

export function computeSky(date: Date, latDeg: number, lonDeg: number, o: SkyOpts): Sky {
  const observer = new Astronomy.Observer(latDeg, lonDeg, 0);
  const sky: Sky = { stars: [], sats: [], planets: [] };

  if (o.sun) {
    const { az, alt } = bodyAltAz(Astronomy.Body.Sun, date, observer);
    sky.sun = { kind: "sun", az, alt };
  }
  if (o.moon) {
    const { az, alt } = bodyAltAz(Astronomy.Body.Moon, date, observer);
    const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
    const phase = Astronomy.MoonPhase(date);
    sky.moon = { kind: "moon", az, alt, illum: illum.phase_fraction, waning: phase > 180 };
  }
  if (o.planets) {
    for (const p of PLANETS) {
      const { az, alt } = bodyAltAz(p.body, date, observer);
      if (alt < -2) continue;
      const mag = Astronomy.Illumination(p.body, date).mag;
      sky.planets.push({ kind: "planet", id: p.id, name: p.name, az, alt, mag });
    }
  }
  if (o.stars) {
    const lst = Astronomy.SiderealTime(date) + lonDeg / 15;
    for (const s of STARS) {
      if (s.mag > o.magLimit) continue;
      const { az, alt } = starAltAz(s.ra, s.dec, lst, latDeg);
      if (alt < -2) continue;
      sky.stars.push({ kind: "star", id: s.id, name: s.name, az, alt, mag: s.mag });
    }
  }
  if (o.satellites && o.tles.length) {
    const gmst = satellite.gstime(date);
    const observerGd = {
      longitude: lonDeg * D2R,
      latitude: latDeg * D2R,
      height: 0,
    };
    for (const tle of o.tles) {
      const rec = getSatrec(tle);
      if (!rec) continue;
      const pv = satellite.propagate(rec, date);
      const pos = pv?.position;
      if (!pos || typeof pos === "boolean") continue;
      const ecf = satellite.eciToEcf(pos, gmst);
      const look = satellite.ecfToLookAngles(observerGd, ecf);
      const alt = look.elevation * R2D;
      if (alt < 0) continue;
      const isISS = /ISS|ZARYA/i.test(tle.name);
      sky.sats.push({
        kind: isISS ? "iss" : "satellite",
        name: tle.name.replace(/\s*\(.*\)\s*$/, "").trim(),
        az: norm360(look.azimuth * R2D),
        alt,
      });
    }
  }
  return sky;
}

export function nextISSPass(
  fromMs: number,
  latDeg: number,
  lonDeg: number,
  tles: Tle[],
  minAlt = 10,
  horizonHours = 12,
): number | null {
  const iss = tles.find((t) => /ISS|ZARYA/i.test(t.name));
  if (!iss) return null;
  const rec = getSatrec(iss);
  if (!rec) return null;
  const observerGd = { longitude: lonDeg * D2R, latitude: latDeg * D2R, height: 0 };
  const stepMs = 30_000;
  for (let t = fromMs + stepMs; t < fromMs + horizonHours * 3600_000; t += stepMs) {
    const date = new Date(t);
    const pv = satellite.propagate(rec, date);
    const pos = pv?.position;
    if (!pos || typeof pos === "boolean") continue;
    const ecf = satellite.eciToEcf(pos, satellite.gstime(date));
    const alt = satellite.ecfToLookAngles(observerGd, ecf).elevation * R2D;
    if (alt >= minAlt) return t;
  }
  return null;
}
