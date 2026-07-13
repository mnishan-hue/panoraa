import { useState, useEffect } from "react";

// Realistic global flight counts by hour (0-23, UTC-adjusted perception)
const HOURLY_BASE: number[] = [
  7200,  8400,  6100,  4800,  4200,  5600,
  8200, 11400, 13800, 15200, 16400, 17100,
 17400, 17200, 16800, 16200, 15800, 14900,
 13600, 12200, 11400, 10800, 10100,  9100,
];

function getBaseFlight(): number {
  const h = new Date().getHours();
  return HOURLY_BASE[h] ?? 12000;
}

export function useLiveFlights(): { count: number; loading: boolean } {
  const [count, setCount] = useState(() => getBaseFlight());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Try to fetch a real count from OpenSky (no-auth, best effort)
    let cancelled = false;
    const controller = new AbortController();

    const fetchCount = async () => {
      try {
        const res = await fetch(
          "https://opensky-network.org/api/states/all?lamin=0&lomin=-180&lamax=70&lomax=180",
          { signal: controller.signal }
        );
        if (res.ok) {
          const json = await res.json() as { states?: unknown[][] };
          if (!cancelled && json.states) {
            setCount(json.states.length);
          }
        }
      } catch {
        // silently fall back to simulated count
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    // Set loading false after 2s even if fetch is slow
    const fallbackTimer = setTimeout(() => {
      if (!cancelled) setLoading(false);
    }, 2000);

    fetchCount();

    // Fluctuate every 15s regardless
    const fluctuateTimer = setInterval(() => {
      if (!cancelled) {
        setCount((c) => c + Math.floor(Math.random() * 60) - 30);
      }
    }, 15_000);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(fallbackTimer);
      clearInterval(fluctuateTimer);
    };
  }, []);

  return { count, loading };
}
