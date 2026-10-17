import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plane, Satellite, Globe, Wifi, WifiOff, MapPin, ChevronUp, ChevronDown, Star, Zap, RefreshCw, ExternalLink, Camera, Search, Crosshair, X, Tv2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { PanoraaLogo } from "@/components/PanoraaLogo";
import { useAircraft } from "@/hooks/useAircraft";
import { useTle } from "@/hooks/useTle";
import { usePhoto } from "@/hooks/usePhoto";
import { useSubscription, isActiveSubscription } from "@/hooks/useSubscription";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useAuthFetch } from "@/hooks/useAuthFetch";
import { computeSky, getSkyPhase } from "@/lib/skyEngine";
import type { SkyConfig } from "@/lib/skyEngine";
import { Renderer } from "@/lib/renderer";
import { DEFAULT_CONFIG, mergeConfig } from "@/lib/config";
import { EmergencyAlert } from "@/components/EmergencyAlert";
import type { Config } from "@/lib/config";
import type { Aircraft } from "@/lib/aircraft";
import { nearbyAirports, fetchAirport } from "@/lib/airports";

function withAlpha(color: string, alpha: number): string {
  if (color.startsWith('rgb(')) return color.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
  const c = color.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const PHASE_TRANSITIONS: Record<string, { next: string; hour: number }> = {
  night:       { next: 'Dawn',        hour: 5  },
  dawn:        { next: 'Morning',     hour: 7  },
  morning:     { next: 'Midday',      hour: 11 },
  midday:      { next: 'Afternoon',   hour: 14 },
  afternoon:   { next: 'Golden Hour', hour: 18 },
  golden_hour: { next: 'Dusk',       hour: 20 },
  dusk:        { next: 'Night',       hour: 21 },
};

interface GeoResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

async function nominatimSearch(query: string): Promise<GeoResult[]> {
  if (!query.trim()) return [];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`,
      { headers: { "Accept": "application/json", "Accept-Language": "en" }, signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return [];
    return res.json() as Promise<GeoResult[]>;
  } catch { return []; }
}

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { headers: { "Accept": "application/json", "Accept-Language": "en" }, signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return "Your Location";
    const data = await res.json() as { address?: { city?: string; town?: string; village?: string; county?: string; state?: string } };
    const a = data.address ?? {};
    return a.city ?? a.town ?? a.village ?? a.county ?? a.state ?? "Your Location";
  } catch { return "Your Location"; }
}

const DEFAULT_LAT = 19.0896;
const DEFAULT_LON = 72.8656;
const DEFAULT_GEO_NAME = "Mumbai";

const LS_LAT = "panoraa_lat";
const LS_LON = "panoraa_lon";
const LS_LABEL = "panoraa_label";

function loadPersistedLocation() {
  try {
    const lat = localStorage.getItem(LS_LAT);
    const lon = localStorage.getItem(LS_LON);
    const label = localStorage.getItem(LS_LABEL);
    if (lat && lon && label) return { lat: parseFloat(lat), lon: parseFloat(lon), label };
  } catch {}
  return null;
}

function saveLocation(lat: number, lon: number, label: string) {
  try {
    localStorage.setItem(LS_LAT, String(lat));
    localStorage.setItem(LS_LON, String(lon));
    localStorage.setItem(LS_LABEL, label);
  } catch {}
}

function formatAlt(ac: Aircraft): string {
  if (ac.onGround) return "GND";
  const a = ac.altBaro ?? ac.altGeom;
  if (a == null) return "—";
  return `${(a / 1000).toFixed(1)}k ft`;
}

function formatSpeed(ac: Aircraft): string {
  if (ac.gs == null) return "—";
  return `${Math.round(ac.gs)} kt`;
}

function formatFlight(ac: Aircraft): string {
  return ac.flight?.trim() || ac.hex.toUpperCase();
}

function AircraftRow({ ac, selected, onClick }: { ac: Aircraft; selected: boolean; onClick: () => void }) {
  const alt = ac.altBaro ?? ac.altGeom ?? 0;
  const altPct = Math.min(100, Math.max(0, (alt / 42000) * 100));
  const barColor = alt > 30000 ? '#c4b5fd' : alt > 15000 ? '#93c5fd' : alt > 4000 ? '#5eead4' : '#fcd34d';
  const textColor = alt > 30000 ? 'text-purple-300' : alt > 15000 ? 'text-blue-300' : alt > 4000 ? 'text-teal-300' : 'text-yellow-300';
  return (
    <motion.button
      whileHover={{ scale: 1.01, x: 2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`w-full px-3 py-3 flex items-center gap-2.5 text-left transition-all rounded-xl ${selected ? "bg-white/[0.08] border border-white/10 shadow-lg shadow-black/20" : "bg-transparent hover:bg-white/[0.04] border border-transparent"}`}
    >
      {/* Altitude bar */}
      <div className="relative w-1.5 h-9 bg-white/[0.06] rounded-full shrink-0 overflow-hidden">
        <div
          className="absolute bottom-0 left-0 right-0 rounded-full transition-all duration-700"
          style={{ height: `${altPct}%`, background: barColor, boxShadow: `0 0 4px ${barColor}88` }}
        />
      </div>
      <div className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center shrink-0 border border-white/5">
        <Plane className={`w-3.5 h-3.5 ${textColor}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold font-['Space_Grotesk'] text-white">{formatFlight(ac)}</div>
        {ac.typeCode && <div className="text-xs text-white/40 font-mono">{ac.typeCode}</div>}
      </div>
      <div className="text-right">
        <div className={`text-xs font-mono ${textColor}`}>{formatAlt(ac)}</div>
        <div className="text-xs text-white/40 font-mono">{formatSpeed(ac)}</div>
      </div>
    </motion.button>
  );
}

function SkyContextBar({ sky, accent, transparent }: { sky: SkyConfig; accent: string; transparent: boolean }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  const h = now.getHours() + now.getMinutes() / 60;
  const trans = PHASE_TRANSITIONS[sky.phase] ?? PHASE_TRANSITIONS.night;
  let nextH = trans.hour;
  if (nextH <= h) nextH += 24;
  const diffMin = Math.round((nextH - h) * 60);
  const countdown = diffMin < 60
    ? `${trans.next} in ${diffMin}m`
    : `${trans.next} in ${Math.floor(diffMin / 60)}h ${diffMin % 60}m`;
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div
      className="absolute bottom-0 left-0 right-0 h-10 flex items-center justify-between px-5 z-20 pointer-events-none"
      style={{ background: transparent ? "transparent" : `linear-gradient(to top, ${withAlpha(sky.bgTop, 0.92)}, transparent)` }}
    >
      <span className="text-[10px] font-bold tracking-[0.16em] uppercase" style={{ color: accent }}>
        {sky.label}
      </span>
      <span className="text-[11px] font-mono text-white/50">{timeStr}</span>
      <span className="text-[10px] text-white/35">{countdown}</span>
    </div>
  );
}

function SkyCanvasPanel({ lat, lon, tles, config, sky, accent, transparent }: {
  lat: number; lon: number; tles: ReturnType<typeof useTle>; config: Config; sky: SkyConfig; accent: string; transparent: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const { aircraft, connected } = useAircraft({ lat, lon, radiusMiles: config.radiusMiles, pollMs: 3000 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new Renderer(canvas, () => configRef.current);
    rendererRef.current = renderer;
    renderer.start();
    const handleResize = () => renderer.resize();
    window.addEventListener("resize", handleResize);
    return () => {
      renderer.stop();
      rendererRef.current = null;
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    if (rendererRef.current) rendererRef.current.setTles(tles);
  }, [tles]);

  // Auto-select the nearest real-world airport worldwide (OurAirports) for runway overlay.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const near = await nearbyAirports(lat, lon, 1);
      if (cancelled || !near.length) return;
      const full = await fetchAirport(near[0].icao);
      if (cancelled || !full) return;
      rendererRef.current?.setAirports([full]);
    })();
    return () => { cancelled = true; };
  }, [lat, lon]);

  useEffect(() => {
    if (rendererRef.current && aircraft.length) rendererRef.current.update(aircraft);
  }, [aircraft]);

  return (
    <div className="relative w-full h-full">
      {/* ② Horizon glow — sits behind the canvas (skipped in transparent mode) */}
      {!transparent && (
        <div
          className="absolute inset-0 pointer-events-none z-0"
          style={{
            background: `linear-gradient(to top, ${withAlpha(sky.atmosphereGlow, 0.28)} 0%, ${withAlpha(sky.bgBottom, 0.14)} 22%, transparent 55%)`,
          }}
        />
      )}
      <canvas ref={canvasRef} className="w-full h-full block relative z-10" />

      {/* LIVE / OFFLINE badge */}
      <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/50 backdrop-blur-md border border-white/10 rounded-full px-3 py-1.5 z-20">
        {connected
          ? <><Wifi className="w-3 h-3 text-green-400" /><span className="text-xs text-green-400 font-mono">LIVE</span></>
          : <><WifiOff className="w-3 h-3 text-red-400" /><span className="text-xs text-red-400 font-mono">OFFLINE</span></>}
      </div>

      {/* ④ Sky context bar */}
      <SkyContextBar sky={sky} accent={accent} transparent={transparent} />
    </div>
  );
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const LS_BG_MODE = "panoraa_bg_mode";

function isNightNow(): boolean {
  const now = new Date();
  return getSkyPhase(now.getHours() + now.getMinutes() / 60) === "night";
}

export default function Dashboard() {
  // ① Live sky — updates every minute. Outside real night hours, the sky is
  // pinned to the night keyframe (hour 0) on purpose: this view is meant to be
  // cast/projected (see "Ceiling Mode" below), and a bright daytime gradient
  // doesn't project well.
  const [isRealNight, setIsRealNight] = useState(() => isNightNow());
  const [sky, setSky] = useState(() => (isNightNow() ? computeSky() : computeSky(0)));

  // Ceiling background defaults to Transparent by day and Night sky at night,
  // and automatically flips as real time crosses day/night — unless the user
  // has manually overridden it, in which case their explicit choice sticks
  // (persisted) regardless of time of day.
  const [bgModeOverride, setBgModeOverride] = useState<"night" | "transparent" | null>(() => {
    try {
      const v = localStorage.getItem(LS_BG_MODE);
      return v === "night" || v === "transparent" ? v : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const iv = setInterval(() => {
      const night = isNightNow();
      setIsRealNight(night);
      setSky(night ? computeSky() : computeSky(0));
    }, 60_000);
    return () => clearInterval(iv);
  }, []);

  const setBgModePersisted = useCallback((mode: "night" | "transparent") => {
    setBgModeOverride(mode);
    try { localStorage.setItem(LS_BG_MODE, mode); } catch {}
  }, []);

  const resetBgModeToAuto = useCallback(() => {
    setBgModeOverride(null);
    try { localStorage.removeItem(LS_BG_MODE); } catch {}
  }, []);

  const bgMode: "night" | "transparent" = bgModeOverride ?? (isRealNight ? "night" : "transparent");
  const isTransparentBg = bgMode === "transparent";

  // ③ Accent colour driven by sky phase
  const accent = useMemo(() => {
    if (sky.phase === 'dawn' || sky.phase === 'golden_hour') return '#f59e0b';
    if (sky.phase === 'morning' || sky.phase === 'midday' || sky.phase === 'afternoon') return '#3b82f6';
    return '#8b5cf6';
  }, [sky.phase]);

  const persisted = loadPersistedLocation();
  const [lat, setLat] = useState(persisted?.lat ?? DEFAULT_LAT);
  const [lon, setLon] = useState(persisted?.lon ?? DEFAULT_LON);
  const [geoName, setGeoName] = useState(persisted?.label ?? DEFAULT_GEO_NAME);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState(false);
  const [selectedHex, setSelectedHex] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"alt" | "speed">("alt");
  const [sortAsc, setSortAsc] = useState(false);
  const [unit, setUnit] = useState<"km" | "mi">("km");
  const [radius, setRadius] = useState(50);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeoResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [trialActivating, setTrialActivating] = useState(false);
  const [trialMsg, setTrialMsg] = useState<string | null>(null);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [, setLocation] = useLocation();

  const radiusMilesForHook = unit === "km" ? radius / 1.60934 : radius;

  const tles = useTle();
  const { aircraft, count, connected, lastUpdate } = useAircraft({ lat, lon, radiusMiles: radiusMilesForHook, pollMs: 3000 });
  const subQuery = useSubscription();
  const hasActiveSub = isActiveSubscription(subQuery.data);
  const profileQuery = useUserProfile();

  // Guard: redirect to onboarding if user hasn't completed it yet
  useEffect(() => {
    const profile = profileQuery.data;
    if (profileQuery.isSuccess && profile && profile.onboardingCompleted !== "true") {
      setLocation("/onboarding");
    }
  }, [profileQuery.isSuccess, profileQuery.data, setLocation]);

  const authFetch = useAuthFetch();

  const activateTrial = useCallback(async () => {
    setTrialActivating(true);
    setTrialMsg(null);
    try {
      await authFetch(`${BASE}/api/users/provision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const res = await authFetch(`${BASE}/api/subscriptions/trial`, { method: "POST" });
      if (res.status === 409) {
        setTrialMsg("Trial already used — upgrade to continue.");
      } else if (res.ok) {
        setTrialMsg("✓ 1-hour trial activated!");
        subQuery.refetch();
        setTimeout(() => setTrialMsg(null), 4000);
      } else {
        setTrialMsg("Could not activate trial. Try again.");
      }
    } catch {
      setTrialMsg("Network error. Please try again.");
    } finally {
      setTrialActivating(false);
    }
  }, [subQuery]);

  const selected = selectedHex ? aircraft.find((a) => a.hex === selectedHex) ?? null : null;
  const { photo } = usePhoto(selectedHex, selected?.registration ?? null);

  // ① Feed sky background + grid into the canvas renderer
  const isDay = sky.starOpacity < 0.15;
  const config = mergeConfig(DEFAULT_CONFIG, {
    centerLat: lat,
    centerLon: lon,
    radiusMiles: radiusMilesForHook,
    fonts: { label: "Inter, system-ui, sans-serif", mono: "JetBrains Mono, ui-monospace, monospace" },
    palette: {
      bg: isTransparentBg ? 'transparent' : sky.bgTop,
      grid: isDay ? 'rgba(80,130,210,0.28)' : '#3A4256',
      accent,
      text: isDay ? 'rgba(180,210,240,0.85)' : '#AEB6C6',
      glyph: '#E8ECFF',
      trail: isDay ? 'rgba(100,150,200,0.5)' : '#6B7280',
      warn: '#FF5A47',
    },
    brightness: isDay ? 0.82 : 1.0,
  });

  const handleSearch = useCallback((q: string) => {
    setSearchQuery(q);
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    if (!q.trim()) { setSearchResults([]); setSearchOpen(false); return; }
    searchDebounce.current = setTimeout(async () => {
      setSearchLoading(true);
      const results = await nominatimSearch(q);
      setSearchResults(results);
      setSearchOpen(results.length > 0);
      setSearchLoading(false);
    }, 350);
  }, []);

  const pickSearchResult = useCallback((r: GeoResult) => {
    const newLat = parseFloat(r.lat);
    const newLon = parseFloat(r.lon);
    const parts = r.display_name.split(",");
    const label = parts[0].trim();
    setLat(newLat);
    setLon(newLon);
    setGeoName(label);
    saveLocation(newLat, newLon, label);
    setSearchQuery("");
    setSearchResults([]);
    setSearchOpen(false);
    setSearchBarOpen(false);
  }, []);

  const requestGeo = useCallback(() => {
    setGeoLoading(true);
    setGeoError(false);
    navigator.geolocation?.getCurrentPosition(
      async (pos) => {
        const newLat = pos.coords.latitude;
        const newLon = pos.coords.longitude;
        setLat(newLat);
        setLon(newLon);
        const label = await reverseGeocode(newLat, newLon);
        setGeoName(label);
        setGeoLoading(false);
        saveLocation(newLat, newLon, label);
      },
      () => { setGeoLoading(false); setGeoError(true); },
      { timeout: 8000 }
    );
  }, []);

  useEffect(() => {
    if (!persisted) requestGeo();
  }, []);

  const toggleUnit = () => {
    setUnit((u) => {
      const next = u === "km" ? "mi" : "km";
      setRadius((r) => next === "mi"
        ? Math.max(1, Math.round(r / 1.60934))
        : Math.max(1, Math.round(r * 1.60934)));
      return next;
    });
  };

  const sorted = [...aircraft].sort((a, b) => {
    const va = sortBy === "alt" ? (a.altBaro ?? a.altGeom ?? 0) : (a.gs ?? 0);
    const vb = sortBy === "alt" ? (b.altBaro ?? b.altGeom ?? 0) : (b.gs ?? 0);
    return sortAsc ? va - vb : vb - va;
  });

  const toggleSort = (col: "alt" | "speed") => {
    if (sortBy === col) setSortAsc(!sortAsc);
    else { setSortBy(col); setSortAsc(false); }
  };

  const SortIcon = ({ col }: { col: "alt" | "speed" }) => sortBy === col
    ? (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
    : <ChevronDown className="w-3 h-3 opacity-20" />;

  return (
    <div className="h-screen bg-[#080b14] text-white flex flex-col overflow-hidden font-sans">
      <header className="flex items-center gap-4 px-5 py-3 border-b border-white/5 shrink-0 bg-[#080b14]/95 backdrop-blur-xl z-20">
        <Link href="/" className="flex items-center shrink-0">
          <PanoraaLogo size="xs" showName={false} />
        </Link>
        <div className="h-4 w-px bg-white/10 hidden sm:block" />
        <div className="flex items-center gap-2 text-sm text-white/60 relative">
          {searchBarOpen ? (
            <div className="relative flex items-center gap-1">
              <div className="relative">
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search city or place…"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  autoFocus
                  className="w-52 bg-white/5 border border-white/15 rounded-lg pl-7 pr-7 py-1 text-xs text-white placeholder-white/25 focus:outline-none focus:border-purple-500/50" />
                <Search className="absolute left-2 top-1.5 w-3 h-3 text-white/30" />
                {searchLoading && (
                  <div className="absolute right-2 top-1.5 w-3 h-3 border-2 border-purple-500/60 border-t-transparent rounded-full animate-spin" />
                )}
                {!searchLoading && searchQuery && (
                  <button onClick={() => { setSearchQuery(""); setSearchResults([]); setSearchOpen(false); }}
                    className="absolute right-2 top-1.5 text-white/30 hover:text-white/60 cursor-pointer text-[10px]">✕</button>
                )}
              </div>
              <button onClick={() => requestGeo()}
                title="Use my location"
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white/40 hover:text-white transition-colors cursor-pointer">
                <Crosshair className="w-3 h-3" />
              </button>
              <button onClick={() => { setSearchBarOpen(false); setSearchQuery(""); setSearchResults([]); setSearchOpen(false); }}
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white/40 hover:text-white transition-colors cursor-pointer">
                <X className="w-3 h-3" />
              </button>
              {searchOpen && searchResults.length > 0 && (
                <div className="absolute top-full left-0 mt-1.5 w-64 bg-[#0d1120] border border-white/10 rounded-xl overflow-hidden z-50 shadow-2xl">
                  {searchResults.map((r) => {
                    const parts = r.display_name.split(",");
                    const name = parts[0].trim();
                    const sub = parts.slice(1, 3).join(",").trim();
                    return (
                      <button key={r.place_id} onClick={() => pickSearchResult(r)}
                        className="w-full text-left px-3 py-2.5 hover:bg-white/5 transition-colors cursor-pointer border-b border-white/5 last:border-0">
                        <div className="text-xs text-white font-medium truncate">{name}</div>
                        <div className="text-[10px] text-white/30 truncate">{sub}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <button onClick={() => setSearchBarOpen(true)}
              className="flex items-center gap-1.5 hover:text-white/80 transition-colors cursor-pointer group">
              <MapPin className="w-3.5 h-3.5" />
              {geoLoading
                ? <span className="text-white/40 animate-pulse">Getting location…</span>
                : <span className="group-hover:text-white/80">{geoName}</span>}
              <Search className="w-3 h-3 opacity-0 group-hover:opacity-50 transition-opacity" />
            </button>
          )}
          {!searchBarOpen && (
            <>
              <span className="text-white/30">·</span>
              <span className="text-xs text-white/40 font-mono">
                {Math.abs(lat).toFixed(3)}°{lat >= 0 ? "N" : "S"}{" "}
                {Math.abs(lon).toFixed(3)}°{lon >= 0 ? "E" : "W"}
              </span>
            </>
          )}
          {geoError && !searchBarOpen && (
            <button onClick={requestGeo}
              className="text-xs text-yellow-400/70 hover:text-yellow-300 border border-yellow-500/20 bg-yellow-500/10 px-2 py-0.5 rounded-full transition-colors cursor-pointer">
              Allow location
            </button>
          )}
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-white/50 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full">
            <Plane className="w-3.5 h-3.5" />
            <span className="font-mono font-bold text-white">{count}</span> aircraft
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-white/50 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full">
            <Satellite className="w-3.5 h-3.5" />
            <span className="font-mono font-bold text-white">{tles.length}</span> TLEs
          </div>
          {!hasActiveSub && (
            <div className="relative hidden sm:block">
              <button
                onClick={activateTrial}
                disabled={trialActivating}
                className="text-xs font-semibold px-3 py-1.5 rounded-full border border-purple-500/40 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {trialActivating
                  ? <><div className="w-3 h-3 border-2 border-purple-400/40 border-t-purple-400 rounded-full animate-spin" /> Activating…</>
                  : <><Zap className="w-3 h-3" /> Start Free Trial</>}
              </button>
              {trialMsg && (
                <div className="absolute top-full mt-2 right-0 whitespace-nowrap text-[11px] px-3 py-1.5 rounded-lg bg-[#0d1120] border border-white/10 text-white/70 shadow-xl z-50">
                  {trialMsg}
                </div>
              )}
            </div>
          )}
          <Link href="/home"
            className="text-white/50 hover:text-white/90 px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors border border-white/10 hover:border-white/20 hover:bg-white/5">
            <Globe className="w-3.5 h-3.5" /> Homepage
          </Link>
          <Link href="/sky"
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors shadow-[0_0_20px_-5px_rgba(139,92,246,0.5)]">
            <Zap className="w-3.5 h-3.5" /> Project
          </Link>
        </div>
      </header>

      <EmergencyAlert aircraft={aircraft} />

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 relative" style={{ background: sky.bgTop }}>
          <SkyCanvasPanel lat={lat} lon={lon} tles={tles} config={config} sky={sky} accent={accent} transparent={isTransparentBg} />
        </div>

        {/* ③ Sidebar border tinted by sky accent */}
        <aside className="w-[300px] shrink-0 border-l border-white/10 bg-[#080b14]/60 backdrop-blur-xl flex-col overflow-hidden hidden lg:flex"
          style={{ borderColor: withAlpha(accent, 0.12) }}>
          <div className="px-4 py-4 border-b border-white/5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-['Space_Grotesk'] font-bold text-sm text-white">Aircraft Nearby</h3>
              <div className="flex items-center gap-1 text-xs text-white/30">
                {connected
                  ? <>
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute h-full w-full rounded-full opacity-75" style={{ background: accent }} />
                        <span className="relative h-1.5 w-1.5 rounded-full inline-flex" style={{ background: accent }} />
                      </span>
                      <span style={{ color: accent }}>Live</span>
                    </>
                  : <><RefreshCw className="w-3 h-3" /> Reconnecting</>}
                {lastUpdate > 0 && <span className="ml-1 opacity-50">{new Date(lastUpdate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>}
              </div>
            </div>
            <div className="flex gap-2 text-xs">
              <button onClick={() => toggleSort("alt")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full transition-colors border ${sortBy === "alt" ? "border-transparent bg-white/10 text-white font-semibold" : "bg-white/5 text-white/50 border-transparent hover:bg-white/10"}`}
                style={sortBy === "alt" ? { borderColor: withAlpha(accent, 0.5), color: accent, background: withAlpha(accent, 0.12) } : {}}>
                Altitude <SortIcon col="alt" />
              </button>
              <button onClick={() => toggleSort("speed")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full transition-colors border ${sortBy === "speed" ? "border-transparent bg-white/10 text-white font-semibold" : "bg-white/5 text-white/50 border-transparent hover:bg-white/10"}`}
                style={sortBy === "speed" ? { borderColor: withAlpha(accent, 0.5), color: accent, background: withAlpha(accent, 0.12) } : {}}>
                Speed <SortIcon col="speed" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
            {sorted.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-white/30 gap-3">
                <Globe className="w-10 h-10 opacity-30" />
                <span className="text-sm">{connected ? "No aircraft in range" : "Connecting…"}</span>
              </div>
            ) : (
              sorted.map((ac) => (
                <AircraftRow key={ac.hex} ac={ac} selected={ac.hex === selectedHex}
                  onClick={() => setSelectedHex(ac.hex === selectedHex ? null : ac.hex)} />
              ))
            )}
          </div>

          <AnimatePresence>
            {selected && (
              <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className="border-t border-white/10 bg-[#0c1022]/60 backdrop-blur-lg shrink-0 overflow-y-auto max-h-[60%]">

                {photo?.url && (
                  <div className="relative w-full h-32 overflow-hidden">
                    <img src={photo.url} alt={formatFlight(selected)}
                      className="w-full h-full object-cover opacity-80" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c1022] to-transparent" />
                    {photo.photographer && (
                      <div className="absolute bottom-2 right-2 flex items-center gap-1 text-[10px] text-white/40">
                        <Camera className="w-2.5 h-2.5" />
                        {photo.photographer}
                        {photo.link && (
                          <a href={photo.link} target="_blank" rel="noreferrer" className="hover:text-white/70">
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="font-['Space_Grotesk'] font-bold text-white text-xl">{formatFlight(selected)}</div>
                      {selected.airline && <div className="text-xs text-white/50">{selected.airline}</div>}
                    </div>
                    <button onClick={() => setSelectedHex(null)}
                      className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 text-xs cursor-pointer">✕</button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Altitude", value: formatAlt(selected) },
                      { label: "Speed", value: formatSpeed(selected) },
                      { label: "Type", value: selected.typeName ?? selected.typeCode ?? "—" },
                      { label: "Reg", value: selected.registration ?? "—" },
                      { label: "Track", value: selected.track != null ? `${selected.track}°` : "—" },
                      { label: "Squawk", value: selected.squawk ?? "—", highlight: selected.squawk && ["7700","7600","7500"].includes(selected.squawk) },
                    ].map(({ label, value, highlight }) => (
                      <div key={label} className={`rounded-xl p-3 ${highlight ? "bg-red-500/20 border border-red-500/30" : "bg-white/5"}`}>
                        <div className={`text-xs mb-1 ${highlight ? "text-red-400" : "text-white/40"}`}>{label}</div>
                        <div className={`text-sm font-mono font-bold ${highlight ? "text-red-300" : "text-white"}`}>{value}</div>
                      </div>
                    ))}
                  </div>

                  {selected.origin && selected.destination && (
                    <div className="mt-3 bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-sm">
                      <div className="text-xs text-blue-400/70 mb-1 font-medium uppercase tracking-wide">Route</div>
                      <div className="text-white font-bold font-['Space_Grotesk']">{selected.origin} → {selected.destination}</div>
                      {selected.destName && <div className="text-xs text-white/50 mt-1">{selected.destName}</div>}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="border-t border-white/5 p-4 shrink-0">
            {/* Ceiling Mode — dedicated prominent toggle */}
            <button
              onClick={() => setRadius(radius <= 5 ? 50 : 5)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all border cursor-pointer mb-3 group ${
                radius <= 5
                  ? "bg-teal-500/15 border-teal-500/40 text-teal-300 shadow-[0_0_14px_-3px_rgba(20,184,166,0.5)]"
                  : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:text-white/80 hover:border-white/20"
              }`}
            >
              <Tv2 className={`w-4 h-4 flex-shrink-0 transition-colors ${radius <= 5 ? "text-teal-400" : "text-white/40 group-hover:text-white/70"}`} />
              <div className="flex-1 text-left">
                <div className="leading-tight">Ceiling Mode</div>
                <div className={`text-[10px] font-normal mt-0.5 leading-tight ${radius <= 5 ? "text-teal-400/70" : "text-white/30"}`}>
                  {radius <= 5 ? "Active · aircraft directly above you" : "Project your sky onto your ceiling"}
                </div>
              </div>
              {radius <= 5 && (
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse flex-shrink-0" />
              )}
            </button>

            <div className="mb-3">
              <div className="flex items-center justify-between mb-1.5 px-0.5">
                <div className="text-[10px] text-white/30 uppercase tracking-wide">Ceiling background</div>
                {bgModeOverride !== null && (
                  <button onClick={resetBgModeToAuto} className="text-[10px] text-purple-300 hover:text-purple-200 cursor-pointer">
                    use automatic
                  </button>
                )}
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setBgModePersisted("night")}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                    bgMode === "night"
                      ? "bg-purple-500/20 border-purple-500/40 text-purple-300"
                      : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/70"
                  }`}
                >
                  Night sky
                </button>
                <button
                  onClick={() => setBgModePersisted("transparent")}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                    bgMode === "transparent"
                      ? "bg-purple-500/20 border-purple-500/40 text-purple-300"
                      : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/70"
                  }`}
                >
                  Transparent
                </button>
              </div>
              <div className="text-[10px] text-white/25 mt-1.5 px-0.5 leading-tight">
                {bgMode === "transparent"
                  ? "No painted background — best in a fully dark room."
                  : "Dark painted sky — visible even with some ambient light."}
                {bgModeOverride === null && " (automatic: transparent by day, night sky at night)"}
              </div>
            </div>

            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-white/50">Radius</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-white">{radius} {unit}</span>
                <button onClick={toggleUnit}
                  className="text-xs px-2 py-0.5 rounded-full bg-white/10 border border-white/10 text-white/50 hover:bg-white/20 hover:text-white transition-colors cursor-pointer font-mono">
                  {unit === "km" ? "→ mi" : "→ km"}
                </button>
              </div>
            </div>
            <input type="range"
              min={1}
              max={unit === "km" ? 100 : 62}
              step={1}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full h-1 rounded-full appearance-none bg-white/10 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500" />
            <div className="flex gap-1 pt-0.5">
              {(unit === "km" ? [5, 10, 25, 50, 100] : [5, 10, 25, 40, 62]).map((v) => (
                <button key={v} onClick={() => setRadius(v)}
                  className={`flex-1 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer border ${
                    radius === v ? "bg-blue-500/30 border-blue-500/50 text-blue-300" : "bg-white/5 border-white/5 text-white/30 hover:bg-white/10 hover:text-white/60"
                  }`}>
                  {v}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
