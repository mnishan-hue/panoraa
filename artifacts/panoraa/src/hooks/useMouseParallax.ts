import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/**
 * Tracks mouse position and eases it toward a target, exposing the result
 * as CSS custom properties (`--px` / `--py`, unitless numbers) written
 * directly to the DOM element every animation frame.
 *
 * This intentionally avoids React state: consumers attach the returned ref
 * to a container element, then read `var(--px)` / `var(--py)` in `calc()`
 * expressions (they inherit to all descendants via normal CSS cascade).
 * That keeps the ~60fps easing loop entirely off the React render path, so
 * it never triggers a re-render (and re-paint of unrelated layers) on its
 * own — only the compositor has to do anything per frame.
 */
export function useMouseParallax<T extends HTMLElement = HTMLDivElement>(
  strength = 1,
): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    let rafId: number;
    const animate = () => {
      const dx = (targetRef.current.x - currentRef.current.x) * 0.06;
      const dy = (targetRef.current.y - currentRef.current.y) * 0.06;
      if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
        currentRef.current = {
          x: currentRef.current.x + dx,
          y: currentRef.current.y + dy,
        };
        const el = ref.current;
        if (el) {
          el.style.setProperty("--px", currentRef.current.x.toFixed(4));
          el.style.setProperty("--py", currentRef.current.y.toFixed(4));
        }
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      targetRef.current = {
        x: ((e.clientX - cx) / cx) * strength,
        y: ((e.clientY - cy) / cy) * strength,
      };
    };
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, [strength]);

  return ref;
}
