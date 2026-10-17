
import { Router, type IRouter } from "express";

const router: IRouter = Router();

interface TleEntry {
  name: string;
  line1: string;
  line2: string;
}

let cache: TleEntry[] | null = null;
let cacheAt = 0;
const CACHE_MS = 3600_000;
let fetchPromise: Promise<TleEntry[]> | null = null;

async function fetchTles(): Promise<TleEntry[]> {
  const now = Date.now();
  if (cache && now - cacheAt < CACHE_MS) return cache;

  if (fetchPromise) return fetchPromise;

  fetchPromise = (async () => {
    try {
      const url = "https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=tle";
      const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(`Celestrak responded ${res.status}`);
      const text = await res.text();

      const lines = text.trim().split(/\r?\n/);
      const entries: TleEntry[] = [];
      for (let i = 0; i + 2 < lines.length; i += 3) {
        const name = lines[i].trim();
        const line1 = lines[i + 1]?.trim();
        const line2 = lines[i + 2]?.trim();
        if (line1?.startsWith("1 ") && line2?.startsWith("2 ")) {
          entries.push({ name, line1, line2 });
        }
      }

      cache = entries;
      cacheAt = Date.now();
      return entries;
    } finally {
      fetchPromise = null;
    }
  })();

  return fetchPromise;
}

router.get("/tle", async (req, res) => {
  try {
    const tles = await fetchTles();
    res.json(tles);
  } catch (err) {
    req.log.error({ err }, "TLE fetch failed");
    if (cache) {
      res.json(cache);
    } else {
      res.status(503).json({ error: "TLE data unavailable" });
    }
  }
});

export default router;
