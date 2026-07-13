interface PanoraaLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  showName?: boolean;
  className?: string;
}

const ICON_PX: Record<NonNullable<PanoraaLogoProps["size"]>, number> = {
  xs:    36,
  sm:    48,
  md:    56,
  lg:    72,
  xl:    96,
  "2xl": 140,
};

const TEXT_CLS: Record<NonNullable<PanoraaLogoProps["size"]>, string> = {
  xs:    "text-xl",
  sm:    "text-2xl",
  md:    "text-3xl",
  lg:    "text-4xl",
  xl:    "text-5xl",
  "2xl": "text-7xl",
};

const GAP_CLS: Record<NonNullable<PanoraaLogoProps["size"]>, string> = {
  xs:    "gap-2",
  sm:    "gap-2.5",
  md:    "gap-3",
  lg:    "gap-3.5",
  xl:    "gap-4",
  "2xl": "gap-5",
};

// Unique gradient IDs per component instance to avoid SVG collision when
// multiple PanoraaLogos are on the same page.
let _uid = 0;

import { useMemo } from "react";

export function PanoraaLogo({ size = "sm", showName = true, className = "" }: PanoraaLogoProps) {
  const uid = useMemo(() => ++_uid, []);
  const px = ICON_PX[size];

  const ringId    = `pr-ring-${uid}`;
  const pGradId   = `pr-p-${uid}`;
  const dotGradId = `pr-dot-${uid}`;

  const icon = (
    <svg
      width={px}
      height={px}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={ringId} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor="#38bdf8" />
          <stop offset="45%"  stopColor="#818cf8" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <linearGradient id={pGradId} x1="10" y1="20" x2="90" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id={dotGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%"   stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
      </defs>

      {/* Outer orbital ring */}
      <circle cx="50" cy="50" r="44" stroke={`url(#${ringId})`} strokeWidth="4.5" />

      {/* Small dot marker on the ring at ~40° */}
      <circle cx="78" cy="22" r="4.5" fill={`url(#${dotGradId})`} />

      {/* "P" letter centred in the circle */}
      <text
        x="50"
        y="68"
        fontSize="58"
        fontWeight="700"
        fontFamily="'Space Grotesk', system-ui, sans-serif"
        textAnchor="middle"
        fill={`url(#${pGradId})`}
      >
        P
      </text>
    </svg>
  );

  if (!showName) return <div className={className}>{icon}</div>;

  return (
    <div className={`flex items-center ${GAP_CLS[size]} ${className}`}>
      {icon}
      <span
        className={`font-['Space_Grotesk'] font-bold tracking-wide leading-none ${TEXT_CLS[size]}`}
        style={{
          background: "linear-gradient(90deg,#60a5fa 0%,#ffffff 45%,#c084fc 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}
      >
        Panoraa
      </span>
    </div>
  );
}
