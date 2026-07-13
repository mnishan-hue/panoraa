import { useState, useEffect } from "react";

export interface PhotoResult {
  url: string | null;
  link: string | null;
  photographer: string | null;
}

const cache = new Map<string, PhotoResult>();

export function usePhoto(hex: string | null, registration?: string | null) {
  const cacheKey = registration ? `reg:${registration}` : hex ? `hex:${hex}` : null;
  const [photo, setPhoto] = useState<PhotoResult | null>(cacheKey ? (cache.get(cacheKey) ?? null) : null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!hex) { setPhoto(null); return; }
    const key = registration ? `reg:${registration}` : `hex:${hex}`;
    const cached = cache.get(key);
    if (cached) { setPhoto(cached); return; }

    setLoading(true);
    const url = registration
      ? `/api/photo/${encodeURIComponent(hex)}?reg=${encodeURIComponent(registration)}`
      : `/api/photo/${encodeURIComponent(hex)}`;

    fetch(url)
      .then((r) => r.json() as Promise<PhotoResult>)
      .then((data) => { cache.set(key, data); setPhoto(data); })
      .catch(() => setPhoto(null))
      .finally(() => setLoading(false));
  }, [hex, registration]);

  return { photo, loading };
}
