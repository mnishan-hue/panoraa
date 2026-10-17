import { memo, useMemo } from "react";
import type { SkyConfig } from "@/lib/skyEngine";
import { useMouseParallax } from "@/hooks/useMouseParallax";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** CSS keyframes shared by every layer below. */
const KEYFRAMES = `
  @keyframes panoraa-fly {
    from { transform: translateX(-15vw); }
    to   { transform: translateX(115vw); }
  }
  @keyframes panoraa-star-twinkle {
    0%,100% { opacity: var(--sd,0.1); transform: scale(0.85); }
    50%      { opacity: var(--sb,0.7); transform: scale(1.3); }
  }
  @keyframes panoraa-cloud-sway {
    0%,100% { transform: translate(-50%,-50%) translateX(0px); }
    50%      { transform: translate(-50%,-50%) translateX(10px); }
  }
  @keyframes panoraa-sun-breathe {
    0%,100% { opacity:0.88; transform:scale(1); }
    50%      { opacity:1;    transform:scale(1.05); }
  }
  @keyframes panoraa-moon-glow {
    0%,100% { box-shadow:0 0 22px 8px rgba(200,220,255,0.18); }
    50%      { box-shadow:0 0 40px 16px rgba(200,220,255,0.32); }
  }
  @keyframes panoraa-dust-drift {
    0%,100% { transform: translate(0,0); }
    50%      { transform: translate(var(--dx), var(--dy)); }
  }
  @keyframes panoraa-orbit {
    from { transform:rotate(0deg); }

    to   { transform:rotate(360deg); }
  }
`;

/** Builds a `translate(calc(var(--px)*Npx), calc(var(--py)*Npx))` string. */
function parallaxTranslate(xMul: number, yMul: number) {
  return `translate3d(calc(var(--px, 0) * ${xMul}px), calc(var(--py, 0) * ${yMul}px), 0)`;
}

const stars = Array.from({ length: 90 }, (_, i) => ({
  id: i,
  x: (i * 127.3 + 13.7) % 100,
  y: (i * 83.1 + 7.3) % 100,
  size: 0.8 + (i % 3) * 0.9,
  delay: (i * 0.17) % 4,
  dur: 2.2 + (i % 5) * 0.6,
}));

const planes = [
  { id: 0, y: 11, scale: 0.4, angle: 3, dur: 15, delay: 0, contrail: 110 },
  { id: 1, y: 19, scale: 0.37, angle: -4, dur: 17, delay: 4, contrail: 95 },
  { id: 2, y: 27, scale: 0.43, angle: 6, dur: 14, delay: 9, contrail: 120 },
  { id: 3, y: 15, scale: 0.35, angle: -2, dur: 18, delay: 13, contrail: 90 },
  { id: 4, y: 44, scale: 0.67, angle: 8, dur: 24, delay: 2, contrail: 55 },
  { id: 5, y: 54, scale: 0.71, angle: -6, dur: 26, delay: 8, contrail: 50 },
  { id: 6, y: 61, scale: 0.64, angle: 10, dur: 23, delay: 15, contrail: 60 },
  { id: 7, y: 71, scale: 1.0, angle: 12, dur: 36, delay: 1, contrail: 18 },
  { id: 8, y: 79, scale: 0.9, angle: -9, dur: 40, delay: 10, contrail: 14 },
];

const clouds = [
  { id: 0, x: -6, y: 75, w: 350, h: 130, blur: 30, op: 0.72 },
  { id: 1, x: 8, y: 83, w: 260, h: 100, blur: 22, op: 0.55 },
  { id: 2, x: 3, y: 90, w: 200, h: 85, blur: 18, op: 0.4 },
  { id: 3, x: 72, y: 73, w: 380, h: 140, blur: 32, op: 0.75 },
  { id: 4, x: 82, y: 81, w: 280, h: 110, blur: 25, op: 0.58 },
  { id: 5, x: 88, y: 88, w: 220, h: 90, blur: 20, op: 0.42 },
  { id: 6, x: -10, y: 38, w: 220, h: 90, blur: 20, op: 0.35 },
  { id: 7, x: -5, y: 46, w: 180, h: 70, blur: 16, op: 0.28 },
  { id: 8, x: 84, y: 42, w: 260, h: 100, blur: 22, op: 0.38 },
  { id: 9, x: 90, y: 50, w: 200, h: 80, blur: 18, op: 0.3 },
  { id: 10, x: 25, y: 8, w: 200, h: 60, blur: 16, op: 0.2 },
  { id: 11, x: 55, y: 6, w: 180, h: 55, blur: 14, op: 0.18 },
];

const ORBIT_RINGS = [
  { sz: 340, dur: 30, rev: false, color: "rgba(96,165,250,0.09)", dotSz: 6, dotClr: "#60a5fa", dotGlow: "rgba(96,165,250,0.8)" },
  { sz: 480, dur: 50, rev: true, color: "rgba(168,85,247,0.07)", dotSz: 4, dotClr: "#c084fc", dotGlow: "rgba(192,132,252,0.8)" },
  { sz: 630, dur: 70, rev: false, color: "rgba(34,211,238,0.045)", dotSz: 3, dotClr: "#22d3ee", dotGlow: "rgba(34,211,238,0.7)" },
];

const dustParticles = Array.from({ length: 50 }, (_, i) => ({
  id: i,
  x: (i * 131.7 + 42.1) % 100,
  y: (i * 97.3 + 11.5) % 100,
  size: 1 + (i % 2) * 0.5,
  delay: (i * 0.23) % 5,
  dur: 15 + (i % 4) * 5,
  driftX: (i % 3 - 1) * 20,
  driftY: (i % 2 - 1) * 20,
}));

const LivingVoid = memo(function LivingVoid({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none"
      style={{ transform: parallaxTranslate(10, 10), willChange: "transform" }}
    >
      {dustParticles.map((p) => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            borderRadius: "50%",
            background: "white",
            opacity: 0.15 + (p.id % 3) * 0.05,
            filter: "blur(0.5px)",
            animation: reducedMotion
              ? "none"
              : `panoraa-dust-drift ${p.dur}s ease-in-out ${p.delay}s infinite`,
            ["--dx" as string]: `${p.driftX}px`,
            ["--dy" as string]: `${p.driftY}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
});

/**
 * Each layer below is memoized so a parent re-render (e.g. `sky` easing
 * between phases) only touches the layers whose own props actually
 * changed, instead of re-diffing every star/cloud/plane every time.
 */

const Stars = memo(function Stars({
  opacity,
  reducedMotion,
}: {
  opacity: number;
  reducedMotion: boolean;
}) {
  if (opacity <= 0.02) return null;
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        opacity,
        transform: parallaxTranslate(4, 4),
        willChange: "transform",
      }}
    >
      {stars.map((s) => (
        <div
          key={s.id}
          style={{
            position: "absolute",
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            borderRadius: "50%",
            background: "white",
            ["--sd" as string]: 0.06 + (s.id % 3) * 0.06,
            ["--sb" as string]: 0.5 + (s.id % 4) * 0.12,
            animation: reducedMotion
              ? "none"
              : `panoraa-star-twinkle ${s.dur}s ease-in-out ${s.delay}s infinite`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
});

const MoonLayer = memo(function MoonLayer({
  opacity,
  y,
  reducedMotion,
}: {
  opacity: number;
  y: number;
  reducedMotion: boolean;
}) {
  if (opacity <= 0.05) return null;
  return (
    <div
      className="absolute"
      style={{
        top: `${y * 68}%`,
        right: "11%",
        width: 50,
        height: 50,
        borderRadius: "50%",
        background:
          "radial-gradient(circle at 36% 36%, #f4f8ff 0%, #c4d4f0 55%, #98b4e0 100%)",
        opacity,
        animation: reducedMotion ? "none" : "panoraa-moon-glow 4.5s ease-in-out infinite",
        transform: parallaxTranslate(-6, -4),
        willChange: "transform",
      }}
    />
  );
});

const SunLayer = memo(function SunLayer({
  opacity,
  y,
  isGolden,
  reducedMotion,
}: {
  opacity: number;
  y: number;
  isGolden: boolean;
  reducedMotion: boolean;
}) {
  if (opacity <= 0.05) return null;
  return (
    <div
      className="absolute"
      style={{
        top: `${y * 88}%`,
        left: "10%",
        width: 62,
        height: 62,
        borderRadius: "50%",
        background: isGolden
          ? "radial-gradient(circle, #ffd040 0%, #ff8c20 55%, #ff4800 100%)"
          : "radial-gradient(circle, #fffbd0 0%, #ffe060 42%, #ffc020 100%)",
        opacity,
        boxShadow: isGolden
          ? "0 0 70px 35px rgba(255,140,0,0.32)"
          : "0 0 90px 45px rgba(255,224,80,0.28)",
        animation: reducedMotion ? "none" : "panoraa-sun-breathe 5s ease-in-out infinite",
        transform: parallaxTranslate(6, 4),
        willChange: "transform",
      }}
    />
  );
});

const CloudsLayer = memo(function CloudsLayer({
  opacity,
  color,
  reducedMotion,
}: {
  opacity: number;
  color: string;
  reducedMotion: boolean;
}) {
  if (opacity <= 0.04) return null;
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ transform: parallaxTranslate(14, 9), willChange: "transform" }}
    >
      {clouds.map((c) => (
        <div
          key={c.id}
          style={{
            position: "absolute",
            left: `${c.x}%`,
            top: `${c.y}%`,
            width: c.w,
            height: c.h,
            borderRadius: "50%",
            background: `radial-gradient(ellipse at center, ${color} 0%, transparent 70%)`,
            filter: `blur(${c.blur}px)`,
            opacity: opacity * c.op,
            transform: "translate(-50%, -50%)",
            animation: reducedMotion
              ? "none"
              : `panoraa-cloud-sway ${28 + c.id * 6}s ease-in-out ${c.id * 1.8}s infinite`,
          }}
        />
      ))}
    </div>
  );
});

const OrbitRings = memo(function OrbitRings({
  show,
  reducedMotion,
}: {
  show: boolean;
  reducedMotion: boolean;
}) {
  if (!show || reducedMotion) return null;
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {ORBIT_RINGS.map((ring, i) => (
        <div key={i} style={{ position: "absolute", width: ring.sz, height: ring.sz }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `1px solid ${ring.color}`,
              animation: `panoraa-orbit ${ring.dur}s linear infinite`,
              animationDirection: ring.rev ? "reverse" : "normal",
              willChange: "transform",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              animation: `panoraa-orbit ${ring.dur}s linear infinite`,
              animationDirection: ring.rev ? "reverse" : "normal",
              willChange: "transform",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: -ring.dotSz / 2,
                left: "50%",
                transform: "translateX(-50%)",
                width: ring.dotSz,
                height: ring.dotSz,
                borderRadius: "50%",
                background: ring.dotClr,
                boxShadow: `0 0 ${ring.dotSz * 2}px ${ring.dotSz}px ${ring.dotGlow}`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
});

const PlanesLayer = memo(function PlanesLayer({
  planeColor,
  contrailBase,
  contrailMax,
  reducedMotion,
}: {
  planeColor: string;
  contrailBase: string;
  contrailMax: number;
  reducedMotion: boolean;
}) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ transform: parallaxTranslate(22, 14), willChange: "transform" }}
    >
      {planes.map((p) => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            top: `${p.y}%`,
            left: 0,
            willChange: "transform",
            animation: reducedMotion ? "none" : `panoraa-fly ${p.dur}s linear ${p.delay}s infinite`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              transform: `rotate(${p.angle}deg)`,
            }}
          >
            <div
              style={{
                width: p.contrail,
                height: p.scale < 0.5 ? 1.5 : p.scale < 0.75 ? 2 : 2.5,
                marginRight: -1,
                flexShrink: 0,
                background: `linear-gradient(to right, transparent 0%, ${contrailBase}${contrailMax}) 100%)`,
                borderRadius: 2,
              }}
            />
            <svg
              width={Math.round(24 * p.scale)}
              height={Math.round(24 * p.scale)}
              viewBox="0 0 24 24"
              fill={planeColor}
              style={{ flexShrink: 0 }}
            >
              <path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2A1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1l3.5 1v-1.5L13 19v-5.5z" />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
});

/**
 * Full animated sky background (gradient, stars, moon, sun, clouds, orbit
 * rings, planes with contrails) shared by the landing page and any other
 * screen that should keep the exact same sky continuing behind it.
 *
 * Parallax is applied via CSS custom properties (`--px`/`--py`) written
 * directly to this component's own root element every animation frame
 * (see `useMouseParallax`), never through React state — so mouse movement
 * never triggers a re-render here, only cheap compositor work.
 */
export function SkyBackground({ sky, rotation = 0 }: { sky: SkyConfig; rotation?: number }) {
  const parallaxRef = useMouseParallax<HTMLDivElement>(1);
  const reducedMotion = useReducedMotion();


  const isNight = sky.starOpacity > 0.4;
  const isGolden = sky.phase === "golden_hour" || sky.phase === "dawn";
  const planeColor = isNight ? "rgba(200,215,255,0.45)" : "rgba(30,60,120,0.45)";
  const contrailBase = isGolden
    ? "rgba(255,195,130,"
    : isNight
    ? "rgba(200,210,255,"
    : "rgba(255,255,255,";
  const contrailMax = isNight ? 0.1 : isGolden ? 0.16 : 0.2;

  return (
    <div
      ref={parallaxRef}
      className="fixed inset-0 overflow-hidden pointer-events-none"
      style={{
        ["--px" as string]: 0,
        ["--py" as string]: 0,
        transform: `rotate(${rotation}deg)`,
        transition: "transform 1.5s cubic-bezier(0.22, 1, 0.36, 1)",
        willChange: "transform",
      } as React.CSSProperties}
    >
      {/* CSS keyframe injector */}
      <style>{KEYFRAMES}</style>

      {/* Layer 0: Sky gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom, ${sky.bgTop} 0%, ${sky.bgMid} 52%, ${sky.bgBottom} 100%)`,
          transition: "background 4s ease",
        }}
      />
      <LivingVoid reducedMotion={reducedMotion} />
      {/* Horizon atmosphere glow */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 50% 108%, ${sky.atmosphereGlow}55 0%, transparent 52%)`,
        }}
      />

      {/* Layer 1: Stars */}
      <Stars opacity={sky.starOpacity} reducedMotion={reducedMotion} />

      {/* Layer 2: Moon */}
      <MoonLayer opacity={sky.moonOpacity} y={sky.moonY} reducedMotion={reducedMotion} />

      {/* Layer 3: Sun */}
      <SunLayer opacity={sky.sunOpacity} y={sky.sunY} isGolden={isGolden} reducedMotion={reducedMotion} />

      {/* Layer 4: Clouds */}
      <CloudsLayer opacity={sky.cloudOpacity} color={sky.cloudColor} reducedMotion={reducedMotion} />

      {/* Layer 5: Orbital rings (night / dusk only) */}
      <OrbitRings show={sky.showOrbits} reducedMotion={reducedMotion} />

      {/* Layer 6: Planes with contrails */}
      <PlanesLayer
        planeColor={planeColor}
        contrailBase={contrailBase}
        contrailMax={contrailMax}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}
