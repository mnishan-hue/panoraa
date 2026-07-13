import { useState, useEffect, useCallback, useRef } from "react";
import * as satellite from "satellite.js";
import { Bell, BellOff, X, ChevronDown, ChevronUp, Navigation } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const ISS_NORAD_ID = 25544;

interface PassInfo {
  rise: Date;
  peak: Date;
  set: Date;
  maxElevation: number;
  riseAzimuth: number;
  setAzimuth: number;
  duration: number;
}

function azimuthLabel(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(deg / 45) % 8];
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return "NOW";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, "0")}m`;
  if (m > 0) return `${m}m ${s.toString().padStart(2, "0")}s`;
  return `${s}s`;
}

function getLookAngles(satrec: satellite.SatRec, observerGd: satellite.GeodeticLocation, date: Date) {
  const posVel = satellite.propagate(satrec, date);
  if (!posVel) return null;
  const pos = posVel.position;
  if (!pos || typeof pos === "boolean") return null;
  const gmst = satellite.gstime(date);
  const posEcf = satellite.eciToEcf(pos as satellite.EciVec3<number>, gmst);
  const look = satellite.ecfToLookAngles(observerGd, posEcf);
  return {
    el: satellite.radiansToDegrees(look.elevation),
    az: (satellite.radiansToDegrees(look.azimuth) + 360) % 360,
  };
}

function predictPasses(satrec: satellite.SatRec, lat: number, lon: number): PassInfo[] {
  const passes: PassInfo[] = [];
  const observerGd: satellite.GeodeticLocation = {
    latitude: satellite.degreesToRadians(lat),
    longitude: satellite.degreesToRadians(lon),
    height: 0,
  };

  const stepMs = 30_000;
  const windowMs = 4 * 24 * 60 * 60 * 1000;
  const startMs = Date.now() - 5 * 60 * 1000;

  let prevEl = -90;
  let inPass = false;
  let riseMs = 0;
  let riseAz = 0;
  let peakEl = 0;
  let peakMs = 0;

  for (let ms = startMs; ms <= startMs + windowMs; ms += stepMs) {
    const d = new Date(ms);
    const look = getLookAngles(satrec, observerGd, d);
    if (!look) { prevEl = -90; continue; }
    const { el, az } = look;

    if (!inPass && el > 0 && prevEl <= 0) {
      let lo = ms - stepMs, hi = ms;
      for (let k = 0; k < 8; k++) {
        const mid = Math.round((lo + hi) / 2);
        const lk = getLookAngles(satrec, observerGd, new Date(mid));
        if (lk && lk.el > 0) hi = mid; else lo = mid;
      }
      inPass = true;
      riseMs = hi;
      riseAz = getLookAngles(satrec, observerGd, new Date(hi))?.az ?? az;
      peakEl = el;
      peakMs = ms;
    }

    if (inPass && el > peakEl) { peakEl = el; peakMs = ms; }

    if (inPass && el <= 0 && prevEl > 0) {
      let lo = ms - stepMs, hi = ms;
      for (let k = 0; k < 8; k++) {
        const mid = Math.round((lo + hi) / 2);
        const lk = getLookAngles(satrec, observerGd, new Date(mid));
        if (lk && lk.el > 0) lo = mid; else hi = mid;
      }
      const setMs = lo;
      const setAz = getLookAngles(satrec, observerGd, new Date(setMs))?.az ?? az;
      if (peakEl >= 5) {
        passes.push({
          rise: new Date(riseMs), peak: new Date(peakMs), set: new Date(setMs),
          maxElevation: peakEl, riseAzimuth: riseAz, setAzimuth: setAz,
          duration: Math.round((setMs - riseMs) / 1000),
        });
        if (passes.length >= 5) break;
      }
      inPass = false; peakEl = 0;
    }
    prevEl = el;
  }
  return passes;
}

function OrbitIcon({ isOverhead, isImminent }: { isOverhead: boolean; isImminent: boolean }) {
  const color = isOverhead ? "#4ade80" : isImminent ? "#fbbf24" : "#a78bfa";
  return (
    <div className="relative w-10 h-10 shrink-0">
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 40 40">
        <ellipse
          cx="20" cy="20" rx="18" ry="10"
          fill="none" stroke={color} strokeWidth="1" strokeOpacity="0.3"
          strokeDasharray="4 3"
        />
        <motion.circle
          cx="20" cy="10"
          r="3" fill={color}
          animate={{ rotate: 360 }}
          style={{ originX: "20px", originY: "20px" }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-3 h-3 rounded-full" style={{ background: color, opacity: 0.2, filter: "blur(2px)" }} />
      </div>
    </div>
  );
}

export default function IssPassAlert() {
  const [passes, setPasses] = useState<PassInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState("");
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const notifFiredRef = useRef(false);

  const locationLabel = localStorage.getItem("panoraa_label") || "Mumbai";
  const lat = parseFloat(localStorage.getItem("panoraa_lat") || "19.0896");
  const lon = parseFloat(localStorage.getItem("panoraa_lon") || "72.8656");

  const fetchAndPredict = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/tle");
      if (!res.ok) throw new Error(`TLE fetch failed: ${res.status}`);
      const data: Array<{ name: string; line1: string; line2: string; noradId: number }> = await res.json();
      const issTle =
        data.find((t) => t.noradId === ISS_NORAD_ID) ??
        data.find((t) => t.name.includes("ISS") || t.name.includes("ZARYA") || t.name.includes("SPACE STATION"));
      if (!issTle) throw new Error("ISS TLE not found");
      setPasses(predictPasses(satellite.twoline2satrec(issTle.line1, issTle.line2), lat, lon));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [lat, lon]);

  useEffect(() => { fetchAndPredict(); }, [fetchAndPredict]);

  useEffect(() => {
    if (passes.length === 0) return;
    const next = passes[0];
    const tick = () => {
      const msUntil = next.rise.getTime() - Date.now();
      setCountdown(formatCountdown(msUntil));
      if (notifEnabled && !notifFiredRef.current && msUntil > 0 && msUntil <= 10 * 60 * 1000) {
        notifFiredRef.current = true;
        if (Notification.permission === "granted") {
          new Notification("ISS passes over you in 10 minutes!", {
            body: `Rises ${azimuthLabel(next.riseAzimuth)} → ${azimuthLabel(next.setAzimuth)}, peak ${Math.round(next.maxElevation)}°`,
            icon: "/panoraa-logo-icon-transparent.png",
          });
        }
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [passes, notifEnabled]);

  const toggleNotifications = async () => {
    if (notifEnabled) { setNotifEnabled(false); notifFiredRef.current = false; return; }
    const perm = Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
    if (perm === "granted") { notifFiredRef.current = false; setNotifEnabled(true); }
  };

  if (dismissed) return null;
  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0d1120]/90 border border-white/8 backdrop-blur-xl"
      >
        <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
        <span className="text-xs text-white/40 font-['Space_Grotesk']">Calculating ISS passes…</span>
      </motion.div>
    );
  }
  if (error || passes.length === 0) return null;

  const next = passes[0];
  const now = Date.now();
  const msUntil = next.rise.getTime() - now;
  const isOverhead = msUntil <= 0 && next.set.getTime() > now;
  const isImminent = msUntil > 0 && msUntil <= 10 * 60 * 1000;

  const accentColor = isOverhead
    ? { text: "text-green-400", bg: "bg-green-400", glow: "rgba(74,222,128,0.15)", border: "border-green-500/25", ring: "bg-green-500/15" }
    : isImminent
    ? { text: "text-yellow-400", bg: "bg-yellow-400", glow: "rgba(251,191,36,0.15)", border: "border-yellow-500/25", ring: "bg-yellow-500/15" }
    : { text: "text-purple-400", bg: "bg-purple-400", glow: "rgba(167,139,250,0.12)", border: "border-purple-500/20", ring: "bg-purple-500/10" };

  const riseTime = next.rise.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const setTime = next.set.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const durationStr = `${Math.floor(next.duration / 60)}m ${next.duration % 60}s`;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className={`relative rounded-2xl border ${accentColor.border} overflow-hidden`}
        style={{
          background: `linear-gradient(135deg, #0d1120 0%, #0d1120 100%)`,
          boxShadow: `0 0 0 1px rgba(255,255,255,0.04), 0 8px 32px -8px rgba(0,0,0,0.6), 0 0 40px -10px ${accentColor.glow}`,
          backdropFilter: "blur(20px)",
        }}
      >
        {/* Top glow strip */}
        <div
          className={`absolute top-0 left-0 right-0 h-px`}
          style={{ background: `linear-gradient(90deg, transparent, ${isOverhead ? "rgba(74,222,128,0.5)" : isImminent ? "rgba(251,191,36,0.5)" : "rgba(167,139,250,0.4)"}, transparent)` }}
        />

        {/* Main row */}
        <div className="flex items-center gap-3 px-4 py-3.5">
          {/* Orbit animation */}
          <OrbitIcon isOverhead={isOverhead} isImminent={isImminent} />

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[11px] font-bold uppercase tracking-widest font-['Space_Grotesk'] text-white/40">
                ISS Pass
              </span>
              {(isImminent || isOverhead) && (
                <span className={`inline-flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${accentColor.ring} ${accentColor.text}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${accentColor.bg} animate-pulse`} />
                  {isOverhead ? "LIVE NOW" : "SOON"}
                </span>
              )}
            </div>

            {isOverhead ? (
              <div className={`text-base font-bold font-['Space_Grotesk'] ${accentColor.text}`}>
                Overhead until {setTime}
              </div>
            ) : (
              <div className="text-base font-bold text-white font-['Space_Grotesk'] tabular-nums">
                {countdown}
              </div>
            )}

            <div className="flex items-center gap-3 mt-1 text-[10px] text-white/35 font-mono">
              <span>{riseTime}–{setTime}</span>
              <span className="text-white/15">·</span>
              <span className="flex items-center gap-0.5">
                <Navigation className="w-2.5 h-2.5" />
                {azimuthLabel(next.riseAzimuth)}→{azimuthLabel(next.setAzimuth)}
              </span>
              <span className="text-white/15">·</span>
              <span>↑{Math.round(next.maxElevation)}°</span>
              <span className="text-white/15">·</span>
              <span>{durationStr}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={toggleNotifications}
              title={notifEnabled ? "Disable reminder" : "Remind me 10 min before"}
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                notifEnabled
                  ? `${accentColor.ring} ${accentColor.text}`
                  : "bg-white/5 text-white/30 hover:bg-white/10 hover:text-white/60"
              }`}
            >
              {notifEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setExpanded((e) => !e)}
              className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/30 hover:text-white/60 transition-all cursor-pointer"
            >
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/30 hover:text-white/60 transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Upcoming passes */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4">
                <div
                  className="h-px mb-3 mx-0"
                  style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)" }}
                />
                <div className="text-[9px] text-white/25 uppercase tracking-widest font-['Space_Grotesk'] mb-2">
                  Upcoming passes
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {passes.slice(0, 4).map((p, i) => {
                    const isNow = p.rise.getTime() - Date.now() <= 0 && p.set.getTime() > Date.now();
                    return (
                      <div
                        key={i}
                        className={`rounded-xl p-2.5 border transition-colors ${
                          i === 0
                            ? `${accentColor.ring} ${accentColor.border}`
                            : "bg-white/[0.02] border-white/5"
                        }`}
                      >
                        <div className={`text-[9px] font-bold uppercase tracking-wide mb-1.5 ${i === 0 ? accentColor.text : "text-white/30"}`}>
                          {isNow ? "Live" : i === 0 ? "Next" : `#${i + 1}`}
                        </div>
                        <div className="text-xs font-bold text-white font-mono tabular-nums">
                          {p.rise.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                        <div className="text-[9px] text-white/30 mt-0.5">
                          {p.rise.toLocaleDateString([], { weekday: "short", day: "numeric" })}
                        </div>
                        <div className="mt-1.5 space-y-0.5">
                          <div className="text-[9px] text-white/40 font-mono">↑{Math.round(p.maxElevation)}° peak</div>
                          <div className="text-[9px] text-white/30 font-mono">{azimuthLabel(p.riseAzimuth)}→{azimuthLabel(p.setAzimuth)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {notifEnabled && (
                  <div className={`mt-3 flex items-center gap-1.5 text-[10px] ${accentColor.text}`}>
                    <Bell className="w-2.5 h-2.5" />
                    Reminder set for 10 min before next pass
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
}
