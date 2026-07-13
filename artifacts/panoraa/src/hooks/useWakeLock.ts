import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Holds the Screen Wake Lock while `active` is true, so the display never
 * dims or sleeps during an unattended ceiling projection session. Chrome/Edge
 * release the lock automatically when the tab is hidden, so we re-acquire it
 * on `visibilitychange`. iOS Safari has no Wake Lock API — `supported` will
 * be false there and callers should fall back to fullscreen-only behavior.
 */
export function useWakeLock(active: boolean) {
  const [held, setHeld] = useState(false);
  const sentinelRef = useRef<WakeLockSentinel | null>(null);
  const supported = typeof navigator !== "undefined" && "wakeLock" in navigator;

  const acquire = useCallback(async () => {
    if (!supported || sentinelRef.current) return;
    try {
      const sentinel = await navigator.wakeLock.request("screen");
      sentinelRef.current = sentinel;
      setHeld(true);
      sentinel.addEventListener("release", () => {
        if (sentinelRef.current === sentinel) sentinelRef.current = null;
        setHeld(false);
      });
    } catch {
      setHeld(false);
    }
  }, [supported]);

  const release = useCallback(async () => {
    try { await sentinelRef.current?.release(); } catch {}
    sentinelRef.current = null;
    setHeld(false);
  }, []);

  useEffect(() => {
    if (active) acquire(); else release();
    return () => { release(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (!supported) return;
    const onVisibility = () => {
      if (active && document.visibilityState === "visible" && !sentinelRef.current) acquire();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [active, acquire, supported]);

  return { held, supported };
}
