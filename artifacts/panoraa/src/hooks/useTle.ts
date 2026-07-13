import { useState, useEffect } from "react";
import type { Tle } from "@/lib/celestial";

export function useTle(): Tle[] {
  const [tles, setTles] = useState<Tle[]>([]);

  useEffect(() => {
    const fetchTles = async () => {
      try {
        const res = await fetch("/api/tle");
        if (res.ok) {
          const data = await res.json() as Tle[];
          setTles(data);
        }
      } catch {
        // use whatever we have
      }
    };

    void fetchTles();
    const timer = setInterval(() => void fetchTles(), 3600_000);
    return () => clearInterval(timer);
  }, []);

  return tles;
}
