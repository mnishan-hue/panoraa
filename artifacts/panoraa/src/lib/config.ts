export type Theme = "ambient" | "telemetry" | "focus";
export type LabelDensity = "all" | "nearestN" | "nearestOnly";
export type SpeedUnit = "kt" | "mph" | "kmh";
export type AltitudeUnit = "ft" | "m";

export interface Palette {
  bg: string;
  glyph: string;
  trail: string;
  accent: string;
  warn: string;
  grid: string;
  text: string;
}

export interface Fonts {
  label: string;
  mono: string;
}

export interface ShowFields {
  airline: boolean;
  flight: boolean;
  type: boolean;
  altitude: boolean;
  speed: boolean;
  verticalRate: boolean;
  destination: boolean;
  registration: boolean;
}

export interface Config {
  centerLat: number;
  centerLon: number;
  radiusMiles: number;
  rotationDeg: number;
  mirrorX: boolean;
  mirrorY: boolean;
  labelRotationDeg: number;
  minAltitudeFt: number;
  maxAltitudeFt: number;
  hideOnGround: boolean;
  interpolate: boolean;
  maxExtrapolationSec: number;
  staleSec: number;
  smoothing: number;
  maxFps: number;
  theme: Theme;
  palette: Palette;
  fonts: Fonts;
  glyphSizePx: number;
  altitudeColor: boolean;
  trailSeconds: number;
  brightness: number;
  labelDensity: LabelDensity;
  nearestN: number;
  showFields: ShowFields;
  rangeRings: boolean;
  compass: boolean;
  highlightEmergency: boolean;
  showAirport: boolean;
  showHud: boolean;
  showStars: boolean;
  showSun: boolean;
  showMoon: boolean;
  showSatellites: boolean;
  showPlanets: boolean;
  starMagLimit: number;
  starLabelMagLimit: number;
  constellations: Record<string, boolean>;
  skyTimeOffsetMin: number;
  showDestArc: boolean;
  showRouteDetail: boolean;
  speedUnit: SpeedUnit;
  altitudeUnit: AltitudeUnit;
}

export const DEFAULT_CONFIG: Config = {
  centerLat: 19.0896,
  centerLon: 72.8656,
  radiusMiles: 25,
  rotationDeg: 0,
  mirrorX: false,
  mirrorY: false,
  labelRotationDeg: 0,
  minAltitudeFt: 100,
  maxAltitudeFt: 60000,
  hideOnGround: true,
  interpolate: true,
  maxExtrapolationSec: 5,
  staleSec: 20,
  smoothing: 0.18,
  maxFps: 0,
  theme: "ambient",
  palette: {
    bg: "#000000",
    glyph: "#E8ECFF",
    trail: "#6B7280",
    accent: "#9B7ECF",
    warn: "#FF5A47",
    grid: "#3A4256",
    text: "#AEB6C6",
  },
  fonts: {
    label: "Inter, system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  glyphSizePx: 22,
  altitudeColor: true,
  trailSeconds: 45,
  brightness: 1,
  labelDensity: "all",
  nearestN: 5,
  showFields: {
    airline: true,
    flight: true,
    type: true,
    altitude: true,
    speed: true,
    verticalRate: false,
    destination: true,
    registration: false,
  },
  rangeRings: true,
  compass: true,
  highlightEmergency: true,
  showAirport: true,
  showHud: false,
  showStars: true,
  showSun: true,
  showMoon: true,
  showSatellites: true,
  showPlanets: true,
  starMagLimit: 2.6,
  starLabelMagLimit: 0.3,
  constellations: {},
  skyTimeOffsetMin: 0,
  showDestArc: true,
  showRouteDetail: true,
  speedUnit: "kt",
  altitudeUnit: "ft",
};

export function mergeConfig(base: Config, patch: Partial<Config>): Config {
  return {
    ...base,
    ...patch,
    palette: { ...base.palette, ...(patch.palette ?? {}) },
    fonts: { ...base.fonts, ...(patch.fonts ?? {}) },
    showFields: { ...base.showFields, ...(patch.showFields ?? {}) },
    constellations: { ...base.constellations, ...(patch.constellations ?? {}) },
  };
}
