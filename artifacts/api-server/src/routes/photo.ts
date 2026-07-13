
import { Router, type IRouter } from "express";

const router: IRouter = Router();

const UA = "Panoraa/1.0 (+https://panoraa.replit.app/contact)";
const TTL_MS = 24 * 3600_000;

export interface PhotoResult {
  url: string | null;
  link: string | null;
  photographer: string | null;
}

interface CacheEntry {
  data: PhotoResult;
  at: number;
}

const photoCache = new Map<string, CacheEntry>();

function isFresh(e: CacheEntry | undefined): e is CacheEntry {
  return !!e && Date.now() - e.at < TTL_MS;
}

async function fetchByPath(path: string): Promise<PhotoResult> {
  const res = await fetch(`https://api.planespotters.net/pub/photos/${path}`, {
    signal: AbortSignal.timeout(8000),
    headers: { "User-Agent": UA },
  });
  if (!res.ok) return { url: null, link: null, photographer: null };
  const json = (await res.json()) as {
    photos?: Array<{
      thumbnail_large?: { src?: string };
      thumbnail?: { src?: string };
      link?: string;
      photographer?: string;
    }>;
  };
  const photo = json?.photos?.[0];
  if (!photo) return { url: null, link: null, photographer: null };
  return {
    url: photo.thumbnail_large?.src ?? photo.thumbnail?.src ?? null,
    link: photo.link ?? null,
    photographer: photo.photographer ?? null,
  };
}

router.get("/photo/:hex", async (req, res) => {
  const hex = req.params.hex.toLowerCase();
  const reg = typeof req.query.reg === "string" ? req.query.reg.trim() : null;

  const cacheKey = reg ? `reg:${reg.toUpperCase()}` : `hex:${hex}`;
  const cached = photoCache.get(cacheKey);
  if (isFresh(cached)) {
    res.json(cached.data);
    return;
  }

  try {
    let data: PhotoResult = { url: null, link: null, photographer: null };

    if (reg) {
      data = await fetchByPath(`reg/${encodeURIComponent(reg)}`);
    }

    if (!data.url) {
      data = await fetchByPath(`hex/${encodeURIComponent(hex)}`);
    }

    photoCache.set(cacheKey, { data, at: Date.now() });
    res.json(data);
  } catch (err) {
    req.log.warn({ err, hex, reg }, "planespotters photo lookup failed");
    res.status(502).json({ url: null, link: null, photographer: null });
  }
});

export default router;
