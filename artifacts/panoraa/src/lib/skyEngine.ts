export type SkyPhase = 'night' | 'dawn' | 'morning' | 'midday' | 'afternoon' | 'golden_hour' | 'dusk';

export interface SkyConfig {
  phase: SkyPhase;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  atmosphereGlow: string;
  cloudOpacity: number;
  cloudColor: string;
  starOpacity: number;
  moonOpacity: number;
  sunOpacity: number;
  sunY: number;
  moonY: number;
  showOrbits: boolean;
  label: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [
    parseInt(c.slice(0, 2), 16),
    parseInt(c.slice(2, 4), 16),
    parseInt(c.slice(4, 6), 16),
  ];
}

function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return `rgb(${Math.round(ar + (br - ar) * t)},${Math.round(ag + (bg - ag) * t)},${Math.round(ab + (bb - ab) * t)})`;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smoothStep(t: number) {
  return t * t * (3 - 2 * t);
}

interface HourKey {
  hour: number;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  atmosphereGlow: string;
  cloudOpacity: number;
  cloudColor: string;
  starOpacity: number;
  moonOpacity: number;
  sunOpacity: number;
  sunY: number;
  moonY: number;
}

const KEYFRAMES: HourKey[] = [
  { hour: 0,  bgTop: '#020818', bgMid: '#040e20', bgBottom: '#050c1e', atmosphereGlow: '#0a1a40', cloudOpacity: 0,    cloudColor: '#e8f0f8', starOpacity: 1,   moonOpacity: 0.9, sunOpacity: 0,   sunY: 0.95, moonY: 0.25 },
  { hour: 4,  bgTop: '#03091a', bgMid: '#050c22', bgBottom: '#060e24', atmosphereGlow: '#0c1e44', cloudOpacity: 0,    cloudColor: '#e8f0f8', starOpacity: 1,   moonOpacity: 0.7, sunOpacity: 0,   sunY: 0.95, moonY: 0.45 },
  { hour: 5,  bgTop: '#120b2e', bgMid: '#3a1845', bgBottom: '#b0430a', atmosphereGlow: '#e0641a', cloudOpacity: 0.3,  cloudColor: '#f5c89a', starOpacity: 0.6, moonOpacity: 0.3, sunOpacity: 0,   sunY: 0.92, moonY: 0.55 },
  { hour: 6,  bgTop: '#1c1040', bgMid: '#602040', bgBottom: '#e06a20', atmosphereGlow: '#f09a40', cloudOpacity: 0.5,  cloudColor: '#f9c880', starOpacity: 0.2, moonOpacity: 0.1, sunOpacity: 0.5, sunY: 0.85, moonY: 0.65 },
  { hour: 7,  bgTop: '#1a5a9a', bgMid: '#3d9bd4', bgBottom: '#b0daf5', atmosphereGlow: '#d0ecf8', cloudOpacity: 0.8,  cloudColor: '#f0f8ff', starOpacity: 0,   moonOpacity: 0,   sunOpacity: 0.8, sunY: 0.7,  moonY: 0.85 },
  { hour: 9,  bgTop: '#0f4e8e', bgMid: '#2882c4', bgBottom: '#90d0f0', atmosphereGlow: '#c8e8f8', cloudOpacity: 0.75, cloudColor: '#f5faff', starOpacity: 0,   moonOpacity: 0,   sunOpacity: 1,   sunY: 0.45, moonY: 0.9  },
  { hour: 11, bgTop: '#0b4e96', bgMid: '#1a7abf', bgBottom: '#5ec0e8', atmosphereGlow: '#90d8f0', cloudOpacity: 0.6,  cloudColor: '#ffffff', starOpacity: 0,   moonOpacity: 0,   sunOpacity: 1,   sunY: 0.2,  moonY: 0.95 },
  { hour: 13, bgTop: '#094080', bgMid: '#1870b8', bgBottom: '#58bae0', atmosphereGlow: '#88d0ec', cloudOpacity: 0.55, cloudColor: '#ffffff', starOpacity: 0,   moonOpacity: 0,   sunOpacity: 1,   sunY: 0.12, moonY: 1    },
  { hour: 15, bgTop: '#0c4a8a', bgMid: '#1c78b5', bgBottom: '#62bcd8', atmosphereGlow: '#8ad0e8', cloudOpacity: 0.6,  cloudColor: '#f8fbff', starOpacity: 0,   moonOpacity: 0,   sunOpacity: 0.9, sunY: 0.25, moonY: 1    },
  { hour: 17, bgTop: '#0e4070', bgMid: '#2264a0', bgBottom: '#78a8c8', atmosphereGlow: '#f0b060', cloudOpacity: 0.65, cloudColor: '#f8e0b0', starOpacity: 0,   moonOpacity: 0,   sunOpacity: 0.8, sunY: 0.6,  moonY: 1    },
  { hour: 18, bgTop: '#1a0a2e', bgMid: '#8b3852', bgBottom: '#f47030', atmosphereGlow: '#f8a040', cloudOpacity: 0.8,  cloudColor: '#f4a060', starOpacity: 0.1, moonOpacity: 0,   sunOpacity: 0.6, sunY: 0.82, moonY: 0.95 },
  { hour: 19, bgTop: '#0e0922', bgMid: '#5c2448', bgBottom: '#e05a28', atmosphereGlow: '#e88030', cloudOpacity: 0.75, cloudColor: '#e09060', starOpacity: 0.3, moonOpacity: 0.1, sunOpacity: 0.3, sunY: 0.92, moonY: 0.85 },
  { hour: 20, bgTop: '#080818', bgMid: '#200e40', bgBottom: '#5c1a60', atmosphereGlow: '#8040a0', cloudOpacity: 0.25, cloudColor: '#c080d0', starOpacity: 0.7, moonOpacity: 0.5, sunOpacity: 0,   sunY: 0.98, moonY: 0.7  },
  { hour: 21, bgTop: '#040812', bgMid: '#08121e', bgBottom: '#0c182a', atmosphereGlow: '#101e38', cloudOpacity: 0,    cloudColor: '#e8f0f8', starOpacity: 1,   moonOpacity: 0.8, sunOpacity: 0,   sunY: 1,    moonY: 0.5  },
  { hour: 24, bgTop: '#020818', bgMid: '#040e20', bgBottom: '#050c1e', atmosphereGlow: '#0a1a40', cloudOpacity: 0,    cloudColor: '#e8f0f8', starOpacity: 1,   moonOpacity: 0.9, sunOpacity: 0,   sunY: 0.95, moonY: 0.25 },
];

function interpolateKeyframes(hour: number): Omit<HourKey, 'hour'> {
  const h = ((hour % 24) + 24) % 24;
  let a = KEYFRAMES[KEYFRAMES.length - 2];
  let b = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].hour && h < KEYFRAMES[i + 1].hour) {
      a = KEYFRAMES[i];
      b = KEYFRAMES[i + 1];
      break;
    }
  }
  const t = smoothStep((h - a.hour) / (b.hour - a.hour));
  return {
    bgTop: lerpColor(a.bgTop, b.bgTop, t),
    bgMid: lerpColor(a.bgMid, b.bgMid, t),
    bgBottom: lerpColor(a.bgBottom, b.bgBottom, t),
    atmosphereGlow: lerpColor(a.atmosphereGlow, b.atmosphereGlow, t),
    cloudOpacity: lerp(a.cloudOpacity, b.cloudOpacity, t),
    cloudColor: lerpColor(a.cloudColor, b.cloudColor, t),
    starOpacity: lerp(a.starOpacity, b.starOpacity, t),
    moonOpacity: lerp(a.moonOpacity, b.moonOpacity, t),
    sunOpacity: lerp(a.sunOpacity, b.sunOpacity, t),
    sunY: lerp(a.sunY, b.sunY, t),
    moonY: lerp(a.moonY, b.moonY, t),
  };
}

export function getSkyPhase(hour: number): SkyPhase {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 7)  return 'dawn';
  if (h >= 7 && h < 11) return 'morning';
  if (h >= 11 && h < 14) return 'midday';
  if (h >= 14 && h < 18) return 'afternoon';
  if (h >= 18 && h < 20) return 'golden_hour';
  if (h >= 20 && h < 21) return 'dusk';
  return 'night';
}

export function computeSky(fixedHour?: number): SkyConfig {
  const now = new Date();
  const hour = fixedHour ?? (now.getHours() + now.getMinutes() / 60);
  const phase = getSkyPhase(hour);
  const kf = interpolateKeyframes(hour);
  const PHASE_LABELS: Record<SkyPhase, string> = {
    night: 'Night sky',
    dawn: 'Dawn',
    morning: 'Morning',
    midday: 'Midday',
    afternoon: 'Afternoon',
    golden_hour: 'Golden hour',
    dusk: 'Dusk',
  };
  return {
    phase,
    label: PHASE_LABELS[phase],
    showOrbits: phase === 'night' || phase === 'dusk',
    ...kf,
  };
}
