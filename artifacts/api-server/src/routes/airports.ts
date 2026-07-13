import { Router, type IRouter } from "express";

const router: IRouter = Router();

const AIRPORTS_CSV_URL =
  "https://davidmegginson.github.io/ourairports-data/airports.csv";
const RUNWAYS_CSV_URL =
  "https://davidmegginson.github.io/ourairports-data/runways.csv";

const CACHE_MS = 30 * 24 * 3600_000; // dataset is basically static; refresh monthly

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

export interface RunwayRecord {
  leIdent: string;
  heIdent: string;
  le: [number, number];
  he: [number, number];
  widthFt: number;
}

export interface AirportRecord extends AirportSummary {
  runways: RunwayRecord[];
}

interface Dataset {
  byIcao: Map<string, AirportRecord>;
  byIata: Map<string, string>; // iata -> icao
  all: AirportSummary[];
}

let dataset: Dataset | null = null;
let datasetAt = 0;
let loading: Promise<Dataset> | null = null;

/** Minimal RFC4180 CSV line splitter (handles quoted fields with commas/escaped quotes). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function indexHeader(header: string[]): Record<string, number> {
  const idx: Record<string, number> = {};
  header.forEach((h, i) => (idx[h] = i));
  return idx;
}

const SKIP_TYPES = new Set(["closed", "balloonport"]);

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return res.text();
}

async function buildDataset(): Promise<Dataset> {
  const [airportsCsv, runwaysCsv] = await Promise.all([
    fetchText(AIRPORTS_CSV_URL),
    fetchText(RUNWAYS_CSV_URL),
  ]);

  const byIcao = new Map<string, AirportRecord>();
  const byIata = new Map<string, string>();
  const all: AirportSummary[] = [];

  const aRows = parseCsv(airportsCsv);
  const aHeader = indexHeader(aRows[0]);
  for (let i = 1; i < aRows.length; i++) {
    const r = aRows[i];
    if (r.length < 2) continue;
    const type = r[aHeader["type"]] ?? "";
    if (SKIP_TYPES.has(type)) continue;
    const ident = (r[aHeader["ident"]] ?? "").toUpperCase();
    if (!ident) continue;
    const lat = parseFloat(r[aHeader["latitude_deg"]]);
    const lon = parseFloat(r[aHeader["longitude_deg"]]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const iata = (r[aHeader["iata_code"]] ?? "").trim().toUpperCase() || null;
    const summary: AirportSummary = {
      icao: ident,
      iata,
      name: r[aHeader["name"]] ?? ident,
      municipality: r[aHeader["municipality"]]?.trim() || null,
      country: r[aHeader["iso_country"]] ?? "",
      lat,
      lon,
      type,
    };
    all.push(summary);
    byIcao.set(ident, { ...summary, runways: [] });
    if (iata) byIata.set(iata, ident);
  }

  const rRows = parseCsv(runwaysCsv);
  const rHeader = indexHeader(rRows[0]);
  for (let i = 1; i < rRows.length; i++) {
    const r = rRows[i];
    if (r.length < 2) continue;
    if (r[rHeader["closed"]] === "1") continue;
    const ident = (r[rHeader["airport_ident"]] ?? "").toUpperCase();
    const ap = byIcao.get(ident);
    if (!ap) continue;

    const leLat = parseFloat(r[rHeader["le_latitude_deg"]]);
    const leLon = parseFloat(r[rHeader["le_longitude_deg"]]);
    const heLat = parseFloat(r[rHeader["he_latitude_deg"]]);
    const heLon = parseFloat(r[rHeader["he_longitude_deg"]]);
    if (![leLat, leLon, heLat, heLon].every(Number.isFinite)) continue;

    const widthFt = parseFloat(r[rHeader["width_ft"]]) || 100;
    ap.runways.push({
      leIdent: r[rHeader["le_ident"]] || "",
      heIdent: r[rHeader["he_ident"]] || "",
      le: [leLat, leLon],
      he: [heLat, heLon],
      widthFt,
    });
  }

  return { byIcao, byIata, all };
}

async function getDataset(): Promise<Dataset> {
  const now = Date.now();
  if (dataset && now - datasetAt < CACHE_MS) return dataset;
  if (loading) return loading;

  loading = buildDataset()
    .then((ds) => {
      dataset = ds;
      datasetAt = Date.now();
      loading = null;
      return ds;
    })
    .catch((err) => {
      loading = null;
      throw err;
    });

  return loading;
}

function haversineMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 3958.7613;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

router.get("/airports/search", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (q.length < 2) {
    res.json([]);
    return;
  }
  try {
    const ds = await getDataset();
    const needle = q.toUpperCase();
    const results = ds.all
      .filter(
        (a) =>
          a.icao.includes(needle) ||
          (a.iata && a.iata.includes(needle)) ||
          a.name.toUpperCase().includes(needle) ||
          (a.municipality && a.municipality.toUpperCase().includes(needle)),
      )
      .sort((a, b) => {
        // exact code matches first
        const aExact = a.icao === needle || a.iata === needle ? 0 : 1;
        const bExact = b.icao === needle || b.iata === needle ? 0 : 1;
        return aExact - bExact;
      })
      .slice(0, 20);
    res.json(results);
  } catch (err) {
    req.log.error({ err }, "airport search failed");
    res.status(503).json({ error: "airport data unavailable" });
  }
});

router.get("/airports/nearby", async (req, res) => {
  const lat = parseFloat(String(req.query.lat));
  const lon = parseFloat(String(req.query.lon));
  const limit = Math.min(parseInt(String(req.query.limit ?? "5"), 10) || 5, 20);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    res.status(400).json({ error: "lat and lon query params are required" });
    return;
  }
  const runwayTypes = new Set(["large_airport", "medium_airport", "small_airport"]);
  try {
    const ds = await getDataset();
    const results = ds.all
      .filter((a) => runwayTypes.has(a.type))
      .map((a) => ({ a, dist: haversineMiles(lat, lon, a.lat, a.lon) }))
      .sort((x, y) => x.dist - y.dist)
      .slice(0, limit)
      .map(({ a, dist }) => ({ ...a, distanceMi: Math.round(dist * 10) / 10 }));
    res.json(results);
  } catch (err) {
    req.log.error({ err }, "airport nearby lookup failed");
    res.status(503).json({ error: "airport data unavailable" });
  }
});

router.get("/airports/:ident", async (req, res) => {
  const ident = req.params.ident.toUpperCase();
  try {
    const ds = await getDataset();
    const icao = ds.byIcao.has(ident) ? ident : ds.byIata.get(ident);
    const ap = icao ? ds.byIcao.get(icao) : undefined;
    if (!ap) {
      res.status(404).json({ error: "airport not found" });
      return;
    }
    res.json(ap);
  } catch (err) {
    req.log.error({ err }, "airport lookup failed");
    res.status(503).json({ error: "airport data unavailable" });
  }
});

export default router;
