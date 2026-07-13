import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FlipHorizontal, FlipVertical, RotateCcw, Sun, Crosshair,
  ChevronDown, ChevronUp, X, Eye, EyeOff, Settings2, Star,
  Plane, Satellite, MapPin, Maximize2, Minimize2, AlertCircle,
  ExternalLink, Navigation
} from "lucide-react";
import { Link } from "wouter";
import { useAircraft } from "@/hooks/useAircraft";
import { useTle } from "@/hooks/useTle";
import { useWakeLock } from "@/hooks/useWakeLock";
import { Renderer } from "@/lib/renderer";
import { DEFAULT_CONFIG, mergeConfig } from "@/lib/config";
import type { SpeedUnit, AltitudeUnit } from "@/lib/config";
import { EmergencyAlert } from "@/components/EmergencyAlert";
import { SubscriptionGate } from "@/components/SubscriptionGate";
import { nextISSPass } from "@/lib/celestial";
import { CONSTELLATIONS } from "@/lib/stars";
import type { Aircraft } from "@/lib/aircraft";
import { searchAirports, nearbyAirports, fetchAirport, type AirportSummary } from "@/lib/airports";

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

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { headers: { "Accept": "application/json", "Accept-Language": "en" }, signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return "Your Location";
    const data = await res.json() as { address?: { city?: string; town?: string; village?: string; county?: string; state?: string; country?: string } };
    const a = data.address ?? {};
    return a.city ?? a.town ?? a.village ?? a.county ?? a.state ?? "Your Location";
  } catch { return "Your Location"; }
}

const DEFAULT_LAT = 19.0896;
const DEFAULT_LON = 72.8656;
const DEFAULT_GEO_LABEL = "Mumbai";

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

function fmtCoord(lat: number, lon: number) {
  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lon).toFixed(4)}° ${lonDir}`;
}

interface ProjectionSettings {
  mirrorX: boolean;
  mirrorY: boolean;
  rotationDeg: number;
  labelRotationDeg: number;
  brightness: number;
  radiusMiles: number;
  showStars: boolean;
  showSun: boolean;
  showMoon: boolean;
  showSatellites: boolean;
  showPlanets: boolean;
  showAirport: boolean;
  rangeRings: boolean;
  compass: boolean;
  trailSeconds: number;
  glyphSizePx: number;
  hideOnGround: boolean;
  starLabelMagLimit: number;
  constellations: Record<string, boolean>;
  speedUnit: SpeedUnit;
  altitudeUnit: AltitudeUnit;
  skyTimeOffsetMin: number;
}

const DEFAULT_SETTINGS: ProjectionSettings = {
  mirrorX: false,
  mirrorY: false,
  rotationDeg: 0,
  labelRotationDeg: 0,
  brightness: 1.0,
  radiusMiles: 25,
  showStars: true,
  showSun: true,
  showMoon: true,
  showSatellites: true,
  showPlanets: true,
  showAirport: true,
  rangeRings: true,
  compass: true,
  trailSeconds: 45,
  glyphSizePx: 22,
  hideOnGround: true,
  starLabelMagLimit: 0.3,
  constellations: {},
  speedUnit: "kt",
  altitudeUnit: "ft",
  skyTimeOffsetMin: 0,
};

const LS_KIOSK_UNITS = "panoraa_units";

function Slider({ label, value, min, max, step, onChange, unit = "" }: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; unit?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-white/50">{label}</span>
        <span className="font-mono text-white">{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1 rounded-full appearance-none bg-white/10 cursor-pointer
          [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3
          [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full
          [&::-webkit-slider-thumb]:bg-purple-500 [&::-webkit-slider-thumb]:cursor-pointer" />
    </div>
  );
}

function Toggle({ label, value, onChange, icon }: {
  label: string; value: boolean; onChange: (v: boolean) => void; icon?: React.ReactNode;
}) {
  return (
    <button onClick={() => onChange(!value)}
      className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs transition-colors ${
        value ? "bg-purple-500/20 border border-purple-500/30 text-purple-300" : "bg-white/5 border border-white/5 text-white/50 hover:bg-white/10"
      }`}>
      <div className="flex items-center gap-2">{icon}<span>{label}</span></div>
      <div className={`w-7 h-4 rounded-full transition-colors relative ${value ? "bg-purple-500" : "bg-white/20"}`}>
        <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all ${value ? "left-3.5" : "left-0.5"}`} />
      </div>
    </button>
  );
}

function SkyInner() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const settingsRef = useRef<ProjectionSettings>(DEFAULT_SETTINGS);
  const trailRef = useRef(new Map<string, Array<{ lat: number; lon: number; ts: number }>>());
  const radiusDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persisted = loadPersistedLocation();

  const [settings, setSettings] = useState<ProjectionSettings>(DEFAULT_SETTINGS);
  const [unit, setUnit] = useState<"km" | "mi">("km");
  const [radiusDisplay, setRadiusDisplay] = useState(50);
  const [lat, setLat] = useState(persisted?.lat ?? DEFAULT_LAT);
  const [lon, setLon] = useState(persisted?.lon ?? DEFAULT_LON);
  const [geoLabel, setGeoLabel] = useState(persisted?.label ?? DEFAULT_GEO_LABEL);
  const [geoError, setGeoError] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeoResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<"display" | "sky" | "position">("display");
  const [hudVisible, setHudVisible] = useState(true);
  const [acCount, setAcCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [selectedAc, setSelectedAc] = useState<Aircraft | null>(null);
  const [airportLabel, setAirportLabel] = useState<string>("SFO");
  const [airportQuery, setAirportQuery] = useState("");
  const [airportResults, setAirportResults] = useState<AirportSummary[]>([]);
  const [airportSearchOpen, setAirportSearchOpen] = useState(false);
  const [airportAuto, setAirportAuto] = useState(true);
  const airportDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const radiusMilesForHook = unit === "km" ? radiusDisplay / 1.60934 : radiusDisplay;

  const toggleUnit = useCallback(() => {
    setUnit((u) => {
      const next = u === "km" ? "mi" : "km";
      setRadiusDisplay((r) => next === "mi"
        ? Math.max(1, Math.round(r / 1.60934))
        : Math.max(1, Math.round(r * 1.60934)));
      return next;
    });
  }, []);

  const tles = useTle();
  const { aircraft, connected } = useAircraft({ lat, lon, radiusMiles: radiusMilesForHook, pollMs: 3000 });

  const updateSetting = useCallback(<K extends keyof ProjectionSettings>(key: K, value: ProjectionSettings[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      settingsRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => { settingsRef.current = settings; }, [settings]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new Renderer(canvas, () => mergeConfig(DEFAULT_CONFIG, {
      ...settingsRef.current,
      centerLat: lat,
      centerLon: lon,
    }));
    rendererRef.current = renderer;
    renderer.start();
    const handleResize = () => renderer.resize();
    window.addEventListener("resize", handleResize);
    return () => {
      renderer.stop();
      rendererRef.current = null;
      window.removeEventListener("resize", handleResize);
    };
  }, [lat, lon]);

  useEffect(() => {
    if (rendererRef.current) rendererRef.current.setTles(tles);
  }, [tles]);

  // Auto-select the nearest real-world airport (worldwide, via OurAirports) whenever
  // the projection location moves, unless the user has manually picked one.
  useEffect(() => {
    if (!airportAuto) return;
    let cancelled = false;
    (async () => {
      const near = await nearbyAirports(lat, lon, 1);
      if (cancelled || !near.length) return;
      const full = await fetchAirport(near[0].icao);
      if (cancelled || !full) return;
      rendererRef.current?.setAirports([full]);
      setAirportLabel(near[0].iata || near[0].icao);
    })();
    return () => { cancelled = true; };
  }, [lat, lon, airportAuto]);

  const handleAirportSearch = useCallback((q: string) => {
    setAirportQuery(q);
    if (airportDebounce.current) clearTimeout(airportDebounce.current);
    if (!q.trim()) { setAirportResults([]); setAirportSearchOpen(false); return; }
    airportDebounce.current = setTimeout(async () => {
      const results = await searchAirports(q);
      setAirportResults(results);
      setAirportSearchOpen(results.length > 0);
    }, 350);
  }, []);

  const pickAirport = useCallback(async (a: AirportSummary) => {
    setAirportAuto(false);
    setAirportQuery("");
    setAirportResults([]);
    setAirportSearchOpen(false);
    const full = await fetchAirport(a.icao);
    if (full) {
      rendererRef.current?.setAirports([full]);
      setAirportLabel(a.iata || a.icao);
    }
  }, []);

  useEffect(() => {
    if (rendererRef.current && aircraft.length) {
      rendererRef.current.update(aircraft);
      setAcCount(aircraft.filter((a) => !a.onGround).length);

      // Update trail history (store last 5 min / 100 positions per aircraft)
      const now = Date.now();
      const cutoff = now - 5 * 60 * 1000;
      for (const ac of aircraft) {
        if (ac.lat == null || ac.lon == null) continue;
        const trail = trailRef.current.get(ac.hex) ?? [];
        trail.push({ lat: ac.lat, lon: ac.lon, ts: now });
        trailRef.current.set(ac.hex, trail.filter((p) => p.ts > cutoff).slice(-100));
      }

      // If selected aircraft is still in the new data, keep it updated
      if (selectedAc) {
        const updated = aircraft.find((a) => a.hex === selectedAc.hex);
        if (updated) setSelectedAc(updated);
      }
    }
  }, [aircraft, selectedAc]);

  const findNearest = useCallback(() => {
    const airborne = aircraft.filter((a) => !a.onGround && a.lat != null && a.lon != null);
    if (!airborne.length) return;
    const nearest = airborne.reduce((best, ac) => {
      const d = haversineKm(lat, lon, ac.lat!, ac.lon!);
      const bd = haversineKm(lat, lon, best.lat!, best.lon!);
      return d < bd ? ac : best;
    });
    setSelectedAc(nearest);
  }, [aircraft, lat, lon]);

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
    setGeoLabel(label);
    saveLocation(newLat, newLon, label);
    setSearchQuery("");
    setSearchResults([]);
    setSearchOpen(false);
  }, []);

  const requestGeo = useCallback(() => {
    setGeoError(false);
    navigator.geolocation?.getCurrentPosition(
      async (pos) => {
        const newLat = pos.coords.latitude;
        const newLon = pos.coords.longitude;
        setLat(newLat);
        setLon(newLon);
        const label = await reverseGeocode(newLat, newLon);
        setGeoLabel(label);
        saveLocation(newLat, newLon, label);
      },
      () => { setGeoError(true); },
      { timeout: 8000 }
    );
  }, []);

  useEffect(() => {
    if (!persisted) requestGeo();
  }, []);

  const resetIdleTimer = useCallback(() => {
    setControlsVisible(true);
    setShowHint(false);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      if (!panelOpen) setControlsVisible(false);
    }, 3500);
  }, [panelOpen]);

  useEffect(() => {
    window.addEventListener("mousemove", resetIdleTimer);
    window.addEventListener("keydown", resetIdleTimer);
    return () => {
      window.removeEventListener("mousemove", resetIdleTimer);
      window.removeEventListener("keydown", resetIdleTimer);
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [resetIdleTimer]);

  useEffect(() => {
    const hintTimer = setTimeout(() => setShowHint(false), 4000);
    return () => clearTimeout(hintTimer);
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && panelOpen) setPanelOpen(false);
      if (e.key === "m") updateSetting("mirrorX", !settingsRef.current.mirrorX);
      if (e.key === "v") updateSetting("mirrorY", !settingsRef.current.mirrorY);
      if (e.key === "h") setHudVisible((v) => !v);
      if (e.key === "s") setPanelOpen((v) => !v);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [panelOpen, updateSetting]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Kiosk mode: ?kiosk=1 auto-engages fullscreen + keeps the screen awake,
  // for a wall/ceiling display that's left running unattended.
  const isKiosk = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("kiosk") === "1";
  const { held: wakeLockHeld, supported: wakeLockSupported } = useWakeLock(isKiosk || isFullscreen);
  useEffect(() => {
    if (!isKiosk) return;
    setHudVisible(false);
    const t = setTimeout(() => { document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {}); }, 300);
    return () => clearTimeout(t);
  }, [isKiosk]);

  // Next ISS pass, refreshed whenever new TLE data lands.
  const [issPassMs, setIssPassMs] = useState<number | null>(null);
  useEffect(() => {
    if (!tles.length) { setIssPassMs(null); return; }
    setIssPassMs(nextISSPass(Date.now(), lat, lon, tles, 10, 48));
  }, [tles, lat, lon]);
  const [issCountdown, setIssCountdown] = useState("");
  useEffect(() => {
    if (issPassMs == null) { setIssCountdown(""); return; }
    const tick = () => {
      const ms = issPassMs - Date.now();
      if (ms <= 0) { setIssCountdown("passing now"); return; }
      const totalMin = Math.round(ms / 60000);
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      setIssCountdown(h > 0 ? `${h}h ${m}m` : `${m}m`);
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, [issPassMs]);
  const jumpToIss = useCallback(() => {
    if (issPassMs == null) return;
    updateSetting("skyTimeOffsetMin", Math.round((issPassMs - Date.now()) / 60000));
  }, [issPassMs, updateSetting]);

  const setPreset = (preset: { name: string; lat: number; lon: number }) => {
    setLat(preset.lat);
    setLon(preset.lon);
    setGeoLabel(preset.name);
    saveLocation(preset.lat, preset.lon, preset.name);
  };

  return (
    <div className="fixed inset-0 bg-black overflow-hidden" style={{ cursor: controlsVisible || panelOpen ? "default" : "none" }}
      onMouseMove={resetIdleTimer}>
      <canvas ref={canvasRef} className="w-full h-full block" />

      <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
        <EmergencyAlert aircraft={aircraft} />
      </div>

      <AnimatePresence>
        {showHint && !controlsVisible && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.5 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 pointer-events-none">
            <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-full px-5 py-2.5 text-xs text-white/40 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-white/30 animate-pulse" />
              Move mouse to reveal controls
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(controlsVisible || panelOpen) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }} className="fixed inset-0 pointer-events-none"
            style={{ cursor: "default" }}>

            <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black/60 to-transparent pointer-events-auto"
              style={{ cursor: "default" }}>
              <div className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3">
                  <Link href="/dashboard"
                    className="flex items-center gap-2 text-white/50 hover:text-white transition-colors text-sm cursor-pointer">
                    <X className="w-4 h-4" />
                    <span className="hidden sm:block">Exit</span>
                  </Link>
                  <div className="h-3 w-px bg-white/20" />
                  <div className="flex items-center gap-1.5">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center">
                      <Star className="w-3.5 h-3.5 text-white fill-white" />
                    </div>
                    <span className="text-white/70 text-sm font-['Space_Grotesk'] font-semibold">PANORAA</span>
                    <span className="text-white/30 text-xs ml-1">Projection Mode</span>
                  </div>
                </div>

                {hudVisible && (
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                      connected ? "bg-green-500/10 border-green-500/20 text-green-400" : "bg-red-500/10 border-red-500/20 text-red-400"
                    }`}>
                      <span className="relative flex h-1.5 w-1.5">
                        <span className={`animate-ping absolute h-full w-full rounded-full opacity-75 ${connected ? "bg-green-500" : "bg-red-500"}`} />
                        <span className={`relative h-1.5 w-1.5 rounded-full ${connected ? "bg-green-500" : "bg-red-500"}`} />
                      </span>
                      {connected ? "LIVE" : "OFFLINE"}
                    </div>
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/60">
                      <Plane className="w-3 h-3" />
                      <span className="text-white font-bold">{acCount}</span>
                    </div>
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/60">
                      <Satellite className="w-3 h-3" />
                      <span className="text-white font-bold">{tles.length}</span>
                    </div>
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/60">
                      <MapPin className="w-3 h-3" />
                      <span>{geoLabel}</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {wakeLockSupported && wakeLockHeld && (
                    <div title="Screen will stay awake" className="w-8 h-8 rounded-full bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-300">
                      <span className="text-xs">☀︎</span>
                    </div>
                  )}
                  <button onClick={() => setHudVisible((v) => !v)}
                    className="w-8 h-8 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-colors cursor-pointer">
                    {hudVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button onClick={toggleFullscreen}
                    className="w-8 h-8 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-colors cursor-pointer">
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                  <button onClick={() => setPanelOpen((v) => !v)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-600/80 hover:bg-purple-600 border border-purple-500/50 text-white text-xs font-semibold transition-colors cursor-pointer backdrop-blur-sm">
                    <Settings2 className="w-3.5 h-3.5" />
                    Settings
                    {panelOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            </div>

            <AnimatePresence>
              {panelOpen && (
                <motion.div
                  initial={{ x: "100%", opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: "100%", opacity: 0 }}
                  transition={{ type: "spring", stiffness: 350, damping: 35 }}
                  className="absolute top-0 right-0 bottom-0 w-72 bg-[#080b14]/90 backdrop-blur-2xl border-l border-white/10 flex flex-col pointer-events-auto overflow-hidden"
                  style={{ cursor: "default" }}>

                  <div className="px-4 pt-16 pb-3 border-b border-white/10">
                    <div className="flex gap-1 bg-white/5 rounded-xl p-1">
                      {(["display", "sky", "position"] as const).map((tab) => (
                        <button key={tab} onClick={() => setPanelTab(tab)}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                            panelTab === tab ? "bg-purple-600 text-white" : "text-white/40 hover:text-white/70"
                          }`}>
                          {tab}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                    {panelTab === "display" && (
                      <>
                        <div className="space-y-3">
                          <div className="text-xs font-bold text-white/30 uppercase tracking-widest">Mirror & Rotation</div>
                          <div className="grid grid-cols-2 gap-2">
                            <button onClick={() => updateSetting("mirrorX", !settings.mirrorX)}
                              className={`flex flex-col items-center gap-2 py-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                settings.mirrorX ? "bg-purple-500/20 border-purple-500/40 text-purple-300" : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10"
                              }`}>
                              <FlipHorizontal className="w-5 h-5" />
                              Mirror X
                            </button>
                            <button onClick={() => updateSetting("mirrorY", !settings.mirrorY)}
                              className={`flex flex-col items-center gap-2 py-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                settings.mirrorY ? "bg-purple-500/20 border-purple-500/40 text-purple-300" : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10"
                              }`}>
                              <FlipVertical className="w-5 h-5" />
                              Mirror Y
                            </button>
                          </div>
                          <Slider label="Rotation" value={settings.rotationDeg} min={0} max={359} step={1}
                            onChange={(v) => updateSetting("rotationDeg", v)} unit="°" />
                          <Slider label="Label Rotation" value={settings.labelRotationDeg} min={-180} max={180} step={1}
                            onChange={(v) => updateSetting("labelRotationDeg", v)} unit="°" />
                          <button onClick={() => {
                            updateSetting("rotationDeg", 0);
                            updateSetting("labelRotationDeg", 0);
                            updateSetting("mirrorX", false);
                            updateSetting("mirrorY", false);
                          }} className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-white/60 hover:bg-white/10 text-xs transition-colors cursor-pointer">
                            <RotateCcw className="w-3.5 h-3.5" /> Reset orientation
                          </button>
                        </div>

                        <div className="space-y-3">
                          <div className="text-xs font-bold text-white/30 uppercase tracking-widest">Rendering</div>
                          <Slider label="Brightness" value={settings.brightness} min={0.1} max={2} step={0.05}
                            onChange={(v) => updateSetting("brightness", v)} />
                          <div className="space-y-1.5">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-white/50">Radius</span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-white">{radiusDisplay} {unit}</span>
                                <button onClick={toggleUnit}
                                  className="px-1.5 py-0.5 rounded-full bg-white/10 border border-white/10 text-white/50 hover:bg-white/20 hover:text-white transition-colors cursor-pointer font-mono text-[10px]">
                                  {unit === "km" ? "→ mi" : "→ km"}
                                </button>
                              </div>
                            </div>
                            <input type="range"
                              min={1}
                              max={unit === "km" ? 100 : 62}
                              step={1}
                              value={radiusDisplay}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                setRadiusDisplay(v);
                                if (radiusDebounceRef.current) clearTimeout(radiusDebounceRef.current);
                                radiusDebounceRef.current = setTimeout(() => {
                                  updateSetting("radiusMiles", unit === "km" ? v / 1.60934 : v);
                                }, 400);
                              }}
                              className="w-full h-1 rounded-full appearance-none bg-white/10 cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-purple-500 [&::-webkit-slider-thumb]:cursor-pointer" />
                            <div className="flex gap-1.5 pt-0.5">
                              {(unit === "km" ? [5, 10, 25, 50, 100] : [5, 10, 25, 40, 62]).map((v) => (
                                <button key={v} onClick={() => {
                                  setRadiusDisplay(v);
                                  updateSetting("radiusMiles", unit === "km" ? v / 1.60934 : v);
                                }}
                                  className={`flex-1 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer border ${
                                    radiusDisplay === v ? "bg-purple-500/30 border-purple-500/50 text-purple-300" : "bg-white/5 border-white/5 text-white/30 hover:bg-white/10 hover:text-white/60"
                                  }`}>
                                  {v}
                                </button>
                              ))}
                            </div>
                            {radiusDisplay <= 5 && (
                              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-500/10 border border-teal-500/20 text-[10px] text-teal-400">
                                <span className="text-teal-400">●</span>
                                Ceiling Mode — only planes directly overhead
                              </div>
                            )}
                          </div>
                          <Slider label="Glyph Size" value={settings.glyphSizePx} min={10} max={40} step={1}
                            onChange={(v) => updateSetting("glyphSizePx", v)} unit="px" />
                          <Slider label="Trail Length" value={settings.trailSeconds} min={0} max={120} step={5}
                            onChange={(v) => updateSetting("trailSeconds", v)} unit="s" />
                        </div>

                        <div className="space-y-2">
                          <div className="text-xs font-bold text-white/30 uppercase tracking-widest">Overlays</div>
                          <Toggle label="Range Rings" value={settings.rangeRings} onChange={(v) => updateSetting("rangeRings", v)} />
                          <Toggle label="Compass" value={settings.compass} onChange={(v) => updateSetting("compass", v)} />
                          <Toggle label="Airport" value={settings.showAirport} onChange={(v) => updateSetting("showAirport", v)} />
                          {settings.showAirport && (
                            <div className="relative pl-2 space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-white/30">
                                <span>Showing runways for <span className="text-white/60 font-mono font-bold">{airportLabel}</span></span>
                                {!airportAuto && (
                                  <button onClick={() => setAirportAuto(true)} className="text-purple-300 hover:text-purple-200 cursor-pointer">
                                    use nearest
                                  </button>
                                )}
                              </div>
                              <input
                                value={airportQuery}
                                onChange={(e) => handleAirportSearch(e.target.value)}
                                placeholder="Search any airport (ICAO, IATA, city)…"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] text-white/70 placeholder:text-white/20 focus:outline-none focus:border-purple-500/40"
                              />
                              {airportSearchOpen && airportResults.length > 0 && (
                                <div className="absolute z-20 top-full mt-1 w-full rounded-lg bg-black/90 border border-white/10 backdrop-blur-md overflow-hidden max-h-48 overflow-y-auto">
                                  {airportResults.map((a) => (
                                    <button key={a.icao} onClick={() => pickAirport(a)}
                                      className="w-full text-left px-2.5 py-1.5 text-[11px] hover:bg-white/10 cursor-pointer border-b border-white/5 last:border-0">
                                      <span className="font-mono font-bold text-white/70">{a.iata ?? a.icao}</span>{" "}
                                      <span className="text-white/40">{a.name}{a.municipality ? `, ${a.municipality}` : ""}</span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                          <Toggle label="Hide Ground Traffic" value={settings.hideOnGround} onChange={(v) => updateSetting("hideOnGround", v)} />
                        </div>

                        <div className="space-y-2">
                          <div className="text-xs font-bold text-white/30 uppercase tracking-widest">Units</div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-white/50">Speed</span>
                            <div className="flex gap-1">
                              {(["kt", "mph", "kmh"] as const).map((u) => (
                                <button key={u} onClick={() => updateSetting("speedUnit", u)}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer border ${
                                    settings.speedUnit === u ? "bg-purple-500/30 border-purple-500/50 text-purple-300" : "bg-white/5 border-white/5 text-white/30 hover:bg-white/10 hover:text-white/60"
                                  }`}>{u}</button>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-white/50">Altitude</span>
                            <div className="flex gap-1">
                              {(["ft", "m"] as const).map((u) => (
                                <button key={u} onClick={() => updateSetting("altitudeUnit", u)}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer border ${
                                    settings.altitudeUnit === u ? "bg-purple-500/30 border-purple-500/50 text-purple-300" : "bg-white/5 border-white/5 text-white/30 hover:bg-white/10 hover:text-white/60"
                                  }`}>{u}</button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    {panelTab === "sky" && (
                      <>
                        <div className="space-y-2">
                          <div className="text-xs font-bold text-white/30 uppercase tracking-widest">Celestial Objects</div>
                          <Toggle label="Stars" value={settings.showStars} onChange={(v) => updateSetting("showStars", v)}
                            icon={<Star className="w-3.5 h-3.5" />} />
                          <Toggle label="Sun" value={settings.showSun} onChange={(v) => updateSetting("showSun", v)}
                            icon={<Sun className="w-3.5 h-3.5" />} />
                          <Toggle label="Moon" value={settings.showMoon} onChange={(v) => updateSetting("showMoon", v)}
                            icon={<span className="text-xs">🌙</span>} />
                          <Toggle label="Satellites / ISS" value={settings.showSatellites} onChange={(v) => updateSetting("showSatellites", v)}
                            icon={<Satellite className="w-3.5 h-3.5" />} />
                          <Toggle label="Planets" value={settings.showPlanets} onChange={(v) => updateSetting("showPlanets", v)}
                            icon={<span className="text-xs">🪐</span>} />
                        </div>

                        <div className="space-y-2">
                          <div className="text-xs font-bold text-white/30 uppercase tracking-widest">Constellations</div>
                          {CONSTELLATIONS.map((c) => (
                            <Toggle key={c.id} label={c.name}
                              value={settings.constellations[c.id] !== false}
                              onChange={(v) => updateSetting("constellations", { ...settings.constellations, [c.id]: v })}
                              icon={<span className="text-xs">✦</span>} />
                          ))}
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white/30 uppercase tracking-widest">Star Labels</span>
                            <span className="text-xs font-mono text-white/40">brightest {settings.starLabelMagLimit.toFixed(1)}</span>
                          </div>
                          <input type="range" min={-1.5} max={2.8} step={0.1}
                            value={settings.starLabelMagLimit}
                            onChange={(e) => updateSetting("starLabelMagLimit", Number(e.target.value))}
                            className="w-full h-1 rounded-full appearance-none bg-white/10 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-purple-400" />
                        </div>

                        <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
                          <div className="text-xs font-bold text-purple-300 mb-1.5">ISS Tracking</div>
                          <p className="text-xs text-white/50 leading-relaxed">
                            The ISS appears as a large glowing teal dot labeled "ISS" when it passes overhead. Satellite positions are computed from live TLE data via Celestrak.
                          </p>
                          {issCountdown && (
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <div className="text-xs text-white/70">
                                Next pass in <span className="font-mono font-bold text-purple-300">{issCountdown}</span>
                              </div>
                              <button onClick={jumpToIss}
                                className="text-[10px] px-2 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 hover:bg-purple-500/30 transition-colors cursor-pointer font-semibold">
                                Jump to it
                              </button>
                            </div>
                          )}
                          {settings.skyTimeOffsetMin !== 0 && (
                            <button onClick={() => updateSetting("skyTimeOffsetMin", 0)}
                              className="mt-2 text-[10px] text-white/40 hover:text-white/70 underline cursor-pointer">
                              ← back to real time
                            </button>
                          )}
                        </div>
                      </>
                    )}

                    {panelTab === "position" && (
                      <>
                        <div className="space-y-3">
                          <div className="text-xs font-bold text-white/30 uppercase tracking-widest">Tracking Location</div>
                          <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
                            <div className="flex items-center gap-2 text-xs text-white/60">
                              <MapPin className="w-3.5 h-3.5 text-purple-400" />
                              <span className="font-medium">{geoLabel}</span>
                            </div>
                            <div className="text-xs font-mono text-white/40">
                              {fmtCoord(lat, lon)}
                            </div>
                          </div>

                          {geoError && (
                            <div className="flex items-start gap-2 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-xs text-yellow-300">
                              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>Location access denied. Allow it in your browser or pick a preset below.</span>
                            </div>
                          )}

                          <button
                            onClick={requestGeo}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-300 text-xs font-semibold hover:bg-purple-600/30 transition-colors cursor-pointer">
                            <Crosshair className="w-3.5 h-3.5" /> Use My Location
                          </button>

                          <div className="text-xs font-bold text-white/30 uppercase tracking-widest pt-1">Manual Coordinates</div>
                          <div className="space-y-2">
                            <div>
                              <label className="text-xs text-white/40 block mb-1">Latitude</label>
                              <input type="number" min={-90} max={90} step={0.001} value={lat}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  setLat(v);
                                  setGeoLabel("Custom");
                                  saveLocation(v, lon, "Custom");
                                }}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-purple-500/50" />
                            </div>
                            <div>
                              <label className="text-xs text-white/40 block mb-1">Longitude</label>
                              <input type="number" min={-180} max={180} step={0.001} value={lon}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  setLon(v);
                                  setGeoLabel("Custom");
                                  saveLocation(lat, v, "Custom");
                                }}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-purple-500/50" />
                            </div>
                          </div>

                          <div className="text-xs font-bold text-white/30 uppercase tracking-widest pt-1">Search Any City</div>
                          <div className="relative">
                            <div className="relative">
                              <input
                                type="text"
                                placeholder="Type a city, address…"
                                value={searchQuery}
                                onChange={(e) => handleSearch(e.target.value)}
                                onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 pr-8 text-xs text-white placeholder-white/25 focus:outline-none focus:border-purple-500/50" />
                              {searchLoading && (
                                <div className="absolute right-2.5 top-2 w-3.5 h-3.5 border-2 border-purple-500/60 border-t-transparent rounded-full animate-spin" />
                              )}
                              {!searchLoading && searchQuery && (
                                <button onClick={() => { setSearchQuery(""); setSearchResults([]); setSearchOpen(false); }}
                                  className="absolute right-2.5 top-2 text-white/30 hover:text-white/60 cursor-pointer text-xs">✕</button>
                              )}
                            </div>
                            {searchOpen && searchResults.length > 0 && (
                              <div className="absolute top-full left-0 right-0 mt-1 bg-[#0d1120] border border-white/10 rounded-xl overflow-hidden z-50 shadow-xl">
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
                        </div>
                      </>
                    )}
                  </div>

                  <div className="px-4 py-4 border-t border-white/10">
                    <div className="text-xs text-white/20 text-center">
                      Press <kbd className="bg-white/10 px-1.5 py-0.5 rounded text-white/40">S</kbd> to toggle panel
                      {" · "}
                      <kbd className="bg-white/10 px-1.5 py-0.5 rounded text-white/40">M</kbd> mirror X
                      {" · "}
                      <kbd className="bg-white/10 px-1.5 py-0.5 rounded text-white/40">H</kbd> HUD
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* "What is That?" FAB */}
      <AnimatePresence>
        {(controlsVisible || panelOpen) && !selectedAc && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={findNearest}
            title="Identify nearest aircraft"
            className={`fixed bottom-8 z-40 w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-500 active:scale-95 shadow-[0_0_28px_rgba(59,130,246,0.55)] flex items-center justify-center text-white transition-all cursor-pointer ${panelOpen ? "right-80" : "right-8"}`}
          >
            <Plane className="w-6 h-6" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Aircraft Detail Panel */}
      <AnimatePresence>
        {selectedAc && (
          <>
            {/* Backdrop on mobile */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/40 sm:hidden"
              onClick={() => setSelectedAc(null)}
            />
            <motion.div
              initial={{ x: "100%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0 }}
              transition={{ type: "spring", stiffness: 350, damping: 35 }}
              className="fixed top-0 right-0 bottom-0 w-80 max-w-full bg-[#111827]/97 backdrop-blur-2xl border-l border-white/10 z-50 flex flex-col overflow-hidden"
            >
              {/* Photo placeholder */}
              <div className="relative w-full h-44 bg-[#0d1120] flex items-center justify-center overflow-hidden shrink-0">
                <div className="flex flex-col items-center gap-2 text-white/20">
                  <Plane className="w-12 h-12" />
                  <span className="text-xs font-mono">{selectedAc.typeCode ?? "Unknown type"}</span>
                </div>
                {/* Gradient overlay at bottom */}
                <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#111827] to-transparent" />
                <button
                  onClick={() => setSelectedAc(null)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white/70 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                {/* Flight callsign */}
                <div>
                  <div className="text-2xl font-bold font-mono text-white leading-tight">
                    {selectedAc.flight ?? selectedAc.registration ?? selectedAc.hex.toUpperCase()}
                  </div>
                  <div className="text-sm text-white/50 mt-0.5">
                    {[selectedAc.airline, selectedAc.typeName].filter(Boolean).join(" · ") || "Aircraft"}
                  </div>
                </div>

                {/* Route */}
                {(selectedAc.origin || selectedAc.destination) && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-white/5 border border-white/8">
                    <div className="text-center">
                      <div className="text-lg font-bold font-mono text-white">{selectedAc.origin ?? "—"}</div>
                      {selectedAc.originName && <div className="text-[10px] text-white/30 truncate max-w-[80px]">{selectedAc.originName}</div>}
                    </div>
                    <Navigation className="w-4 h-4 text-blue-400 shrink-0 mx-1" />
                    <div className="text-center">
                      <div className="text-lg font-bold font-mono text-white">{selectedAc.destination ?? "—"}</div>
                      {selectedAc.destName && <div className="text-[10px] text-white/30 truncate max-w-[80px]">{selectedAc.destName}</div>}
                    </div>
                  </div>
                )}

                {/* Stats grid */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Altitude", value: selectedAc.onGround ? "Ground" : selectedAc.altBaro != null ? `${Math.round(selectedAc.altBaro).toLocaleString()} ft` : "—" },
                    { label: "Speed", value: selectedAc.gs != null ? `${Math.round(selectedAc.gs)} kts` : "—" },
                    { label: "Heading", value: selectedAc.track != null ? `${Math.round(selectedAc.track)}°` : "—" },
                    { label: "Squawk", value: selectedAc.squawk ?? "—" },
                  ].map(({ label, value }) => (
                    <div key={label} className="p-3 rounded-xl bg-white/[0.04] border border-white/8">
                      <div className="text-[10px] text-white/30 uppercase tracking-widest mb-1">{label}</div>
                      <div className="text-sm font-bold font-mono text-white">{value}</div>
                    </div>
                  ))}
                </div>

                {/* Trail info */}
                {trailRef.current.get(selectedAc.hex)?.length ? (
                  <div className="flex items-center gap-2 text-xs text-white/30 px-1">
                    <Navigation className="w-3.5 h-3.5 text-blue-400/60" />
                    <span>{trailRef.current.get(selectedAc.hex)!.length} position{trailRef.current.get(selectedAc.hex)!.length !== 1 ? "s" : ""} tracked (last 5 min)</span>
                  </div>
                ) : null}

                {/* Registration */}
                {selectedAc.registration && (
                  <div className="text-xs text-white/30 px-1">
                    Registration: <span className="text-white/50 font-mono">{selectedAc.registration}</span>
                  </div>
                )}
              </div>

              {/* FlightAware link */}
              {selectedAc.flight && (
                <div className="px-4 py-4 border-t border-white/10 shrink-0">
                  <a
                    href={`https://www.flightaware.com/live/flight/${selectedAc.flight.trim()}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-300 text-sm font-semibold hover:bg-blue-600/30 transition-colors cursor-pointer"
                  >
                    Track on FlightAware <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Sky() {
  return (
    <SubscriptionGate>
      <SkyInner />
    </SubscriptionGate>
  );
}
