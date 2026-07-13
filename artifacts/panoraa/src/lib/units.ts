export type SpeedUnit = "kt" | "mph" | "kmh";
export type AltitudeUnit = "ft" | "m";

export function convertSpeed(kt: number, unit: SpeedUnit): number {
  if (unit === "mph") return kt * 1.15078;
  if (unit === "kmh") return kt * 1.852;
  return kt;
}

export function formatSpeed(kt: number | null | undefined, unit: SpeedUnit): string {
  if (kt == null) return "—";
  return `${Math.round(convertSpeed(kt, unit)).toLocaleString("en-US")} ${unit}`;
}

export function convertAltitude(ft: number, unit: AltitudeUnit): number {
  return unit === "m" ? ft * 0.3048 : ft;
}

export function formatAltitude(ft: number | null | undefined, unit: AltitudeUnit): string {
  if (ft == null) return "—";
  return `${Math.round(convertAltitude(ft, unit)).toLocaleString("en-US")} ${unit}`;
}
