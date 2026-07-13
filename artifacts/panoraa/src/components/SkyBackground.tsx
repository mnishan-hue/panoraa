import { useMemo } from "react";
import type { SkyConfig } from "@/lib/skyEngine";
import { useMouseParallax } from "@/hooks/useMouseParallax";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * Full animated sky background (gradient, stars, moon, sun, clouds, orbit
 * rings, planes with contrails) shared by the landing page and any other
 * screen that should keep the exact same sky continuing behind it.
 */
export function SkyBackground({ sky }: { sky: SkyConfig }) {
  const parallax = useMouseParallax(1);
  const reducedMotion = useReducedMotion();

  const stars = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        id: i,
        x: (i * 127.3 + 13.7) % 100,
        y: (i * 83.1 + 7.3) % 100,
        size: 0.8 + (i % 3) * 0.9,
        delay: (i * 0.17) % 4,
        dur: 2.2 + (i % 5) * 0.6,
      })),
    [],
  );

  const planes = useMemo(
    () => [
      { id: 0, y: 11, scale: 0.4, angle: 3, dur: 15, delay: 0, contrail: 110 },
      { id: 1, y: 19, scale: 0.37, angle: -4, dur: 17, delay: 4, contrail: 95 },
      { id: 2, y: 27, scale: 0.43, angle: 6, dur: 14, delay: 9, contrail: 120 },
      { id: 3, y: 15, scale: 0.35, angle: -2, dur: 18, delay: 13, contrail: 90 },
      { id: 4, y: 44, scale: 0.67, angle: 8, dur: 24, delay: 2, contrail: 55 },
      { id: 5, y: 54, scale: 0.71, angle: -6, dur: 26, delay: 8, contrail: 50 },
      { id: 6, y: 61, scale: 0.64, angle: 10, dur: 23, delay: 15, contrail: 60 },
      { id: 7, y: 71, scale: 1.0, angle: 12, dur: 36, delay: 1, contrail: 18 },
      { id: 8, y: 79, scale: 0.9, angle: -9, dur: 40, delay: 10, contrail: 14 },
    ],
    [],
  );

  const clouds = useMemo(
    () => [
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
    ],
    [],
  );

  const isNight = sky.starOpacity > 0.4;
  const planeColor = isNight ? "rgba(200,215,255,0.45)" : "rgba(30,60,120,0.45)";
  const contrailBase =
    sky.phase === "golden_hour" || sky.phase === "dawn"
      ? "rgba(255,195,130,"
      : isNight
      ? "rgba(200,210,255,"
      : "rgba(255,255,255,";
  const contrailMax = isNight ? 0.1 : sky.phase === "golden_hour" ? 0.16 : 0.2;
  const px = parallax.x;
  const py = parallax.y;

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      {/* CSS keyframe injector */}
      <style>{`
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
        @keyframes panoraa-orbit {
          from { transform:rotate(0deg); }
          to   { transform:rotate(360deg); }
        }
      `}</style>

      {/* Layer 0: Sky gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom, ${sky.bgTop} 0%, ${sky.bgMid} 52%, ${sky.bgBottom} 100%)`,
          transition: "background 4s ease",
        }}
      />

      {/* Horizon atmosphere glow */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 50% 108%, ${sky.atmosphereGlow}55 0%, transparent 52%)`,
        }}
      />

      {/* Layer 1: Stars */}
      {sky.starOpacity > 0.02 && (
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            opacity: sky.starOpacity,
            transform: `translate(${px * 4}px, ${py * 4}px)`,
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
      )}

      {/* Layer 2: Moon */}
      {sky.moonOpacity > 0.05 && (
        <div
          className="absolute"
          style={{
            top: `${sky.moonY * 68}%`,
            right: "11%",
            width: 50,
            height: 50,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 36% 36%, #f4f8ff 0%, #c4d4f0 55%, #98b4e0 100%)",
            opacity: sky.moonOpacity,
            animation: reducedMotion ? "none" : "panoraa-moon-glow 4.5s ease-in-out infinite",
            transform: `translate(${px * -6}px, ${py * -4}px)`,
          }}
        />
      )}

      {/* Layer 3: Sun */}
      {sky.sunOpacity > 0.05 && (
        <div
          className="absolute"
          style={{
            top: `${sky.sunY * 88}%`,
            left: "10%",
            width: 62,
            height: 62,
            borderRadius: "50%",
            background:
              sky.phase === "golden_hour" || sky.phase === "dawn"
                ? "radial-gradient(circle, #ffd040 0%, #ff8c20 55%, #ff4800 100%)"
                : "radial-gradient(circle, #fffbd0 0%, #ffe060 42%, #ffc020 100%)",
            opacity: sky.sunOpacity,
            boxShadow:
              sky.phase === "golden_hour" || sky.phase === "dawn"
                ? "0 0 70px 35px rgba(255,140,0,0.32)"
                : "0 0 90px 45px rgba(255,224,80,0.28)",
            animation: reducedMotion ? "none" : "panoraa-sun-breathe 5s ease-in-out infinite",
            transform: `translate(${px * 6}px, ${py * 4}px)`,
          }}
        />
      )}

      {/* Layer 4: Clouds */}
      {sky.cloudOpacity > 0.04 && (
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ transform: `translate(${px * 14}px, ${py * 9}px)` }}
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
                background: `radial-gradient(ellipse at center, ${sky.cloudColor} 0%, transparent 70%)`,
                filter: `blur(${c.blur}px)`,
                opacity: sky.cloudOpacity * c.op,
                transform: "translate(-50%, -50%)",
                animation: reducedMotion
                  ? "none"
                  : `panoraa-cloud-sway ${28 + c.id * 6}s ease-in-out ${c.id * 1.8}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Layer 5: Orbital rings (night / dusk only) */}
      {sky.showOrbits && !reducedMotion && (
        <div className="absolute inset-0 flex items-center justify-center">
          {[
            { sz: 340, dur: 30, rev: false, color: "rgba(96,165,250,0.09)", dotSz: 6, dotClr: "#60a5fa", dotGlow: "rgba(96,165,250,0.8)" },
            { sz: 480, dur: 50, rev: true, color: "rgba(168,85,247,0.07)", dotSz: 4, dotClr: "#c084fc", dotGlow: "rgba(192,132,252,0.8)" },
            { sz: 630, dur: 70, rev: false, color: "rgba(34,211,238,0.045)", dotSz: 3, dotClr: "#22d3ee", dotGlow: "rgba(34,211,238,0.7)" },
          ].map((ring, i) => (
            <div key={i} style={{ position: "absolute", width: ring.sz, height: ring.sz }}>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  border: `1px solid ${ring.color}`,
                  animation: `panoraa-orbit ${ring.dur}s linear infinite`,
                  animationDirection: ring.rev ? "reverse" : "normal",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  animation: `panoraa-orbit ${ring.dur}s linear infinite`,
                  animationDirection: ring.rev ? "reverse" : "normal",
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
      )}

      {/* Layer 6: Planes with contrails */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ transform: `translate(${px * 22}px, ${py * 14}px)` }}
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
    </div>
  );
}
