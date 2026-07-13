import { useState, useEffect, useRef, useCallback } from "react";

export interface ParallaxOffset {
  x: number;
  y: number;
}

export function useMouseParallax(strength = 1): ParallaxOffset {
  const [offset, setOffset] = useState<ParallaxOffset>({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const targetRef = useRef<ParallaxOffset>({ x: 0, y: 0 });
  const currentRef = useRef<ParallaxOffset>({ x: 0, y: 0 });

  const animate = useCallback(() => {
    const dx = (targetRef.current.x - currentRef.current.x) * 0.06;
    const dy = (targetRef.current.y - currentRef.current.y) * 0.06;
    if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
      currentRef.current = {
        x: currentRef.current.x + dx,
        y: currentRef.current.y + dy,
      };
      setOffset({ ...currentRef.current });
    }
    rafRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [animate]);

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

  return offset;
}
