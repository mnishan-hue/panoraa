import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useUser } from "@clerk/react";
import { motion } from "framer-motion";
import { useAuthFetch } from "@/hooks/useAuthFetch";
import { Star, Clock, Zap, Calendar, ChevronRight, CreditCard, Activity } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface SubStatus {
  plan: string;
  status: string;
  currentPeriodEnd?: string;
  trialEndsAt?: string;
  minutesUsed: number;
  subscriptionId?: string;
}

interface Session {
  id: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds?: number;
  lat?: number;
  lon?: number;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function PlanBadge({ plan, status }: { plan: string; status: string }) {
  const colorMap: Record<string, string> = {
    monthly: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    yearly: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    trial: "bg-green-500/20 text-green-300 border-green-500/30",
    none: "bg-white/10 text-white/40 border-white/10",
  };
  const label = plan === "none" ? "No Plan" : plan.charAt(0).toUpperCase() + plan.slice(1);
  const statusLabel = status === "active" ? "Active" : status === "expired" ? "Expired" : status;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold uppercase tracking-wide ${colorMap[plan] ?? colorMap.none}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === "active" ? "bg-current" : "bg-current opacity-40"}`} />
      {label} · {statusLabel}
    </span>
  );
}

export default function Account() {
  const { user } = useUser();
  const [sub, setSub] = useState<SubStatus | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const authFetch = useAuthFetch();

  useEffect(() => {
    const load = async () => {
      try {
        const [subRes, sessRes] = await Promise.all([
          authFetch(`${BASE}/api/subscriptions/status`),
          authFetch(`${BASE}/api/sessions`),
        ]);
        if (subRes.ok) setSub(await subRes.json() as SubStatus);
        if (sessRes.ok) setSessions(await sessRes.json() as Session[]);
      } catch { /* ignore */ } finally {
        setLoading(false);
      }
    };
    void load();
  }, [authFetch]);

  const totalMinutes = sub?.minutesUsed ?? 0;
  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMins = totalMinutes % 60;

  return (
    <div className="min-h-screen bg-[#080b14] text-white">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
      </div>

      <header className="relative z-10 border-b border-white/5 px-6 py-5">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center">
              <Star className="w-4 h-4 text-white fill-white" />
            </div>
            <span className="font-['Space_Grotesk'] font-bold text-lg tracking-tight">PANORAA</span>
          </div>
          <Link href="/dashboard" className="text-sm text-white/50 hover:text-white transition-colors">← Dashboard</Link>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-6 py-12">
        {/* Profile card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-5 mb-10">
          {user?.imageUrl && (
            <img src={user.imageUrl} alt={user.firstName ?? "User"} className="w-16 h-16 rounded-full border-2 border-white/10" />
          )}
          <div>
            <h1 className="font-['Space_Grotesk'] text-2xl font-bold">{user?.fullName ?? user?.firstName ?? "Pilot"}</h1>
            <p className="text-white/40 text-sm">{user?.primaryEmailAddress?.emailAddress}</p>
          </div>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-white/10 border-t-purple-500 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Subscription status */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="p-6 rounded-2xl border border-white/[0.08] bg-white/[0.03]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                    <CreditCard className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <div className="font-semibold font-['Space_Grotesk']">Subscription</div>
                    <div className="text-xs text-white/40 mt-0.5">Current plan</div>
                  </div>
                </div>
                <PlanBadge plan={sub?.plan ?? "none"} status={sub?.status ?? "none"} />
              </div>

              {sub?.plan && sub.plan !== "none" && (
                <div className="grid grid-cols-2 gap-3 mt-4">
                  {sub.currentPeriodEnd && (
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                      <div className="text-xs text-white/30 mb-1">Renews / Expires</div>
                      <div className="text-sm font-semibold text-white">
                        {new Date(sub.currentPeriodEnd).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </div>
                    </div>
                  )}
                  {sub.trialEndsAt && (
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                      <div className="text-xs text-white/30 mb-1">Trial Ends</div>
                      <div className="text-sm font-semibold text-white">
                        {new Date(sub.trialEndsAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {(!sub || sub.plan === "none" || sub.status === "expired") && (
                <Link href="/pricing">
                  <div className="mt-4 flex items-center justify-between p-4 rounded-xl bg-purple-500/5 border border-purple-500/20 cursor-pointer hover:bg-purple-500/10 transition-colors">
                    <span className="text-sm text-purple-300">Upgrade to unlock Projection Mode</span>
                    <ChevronRight className="w-4 h-4 text-purple-400" />
                  </div>
                </Link>
              )}
            </motion.div>

            {/* Usage stats */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
              className="grid grid-cols-3 gap-4">
              {[
                { label: "Total Projection Time", value: totalMinutes < 60 ? `${totalMinutes}m` : `${totalHours}h ${remainingMins}m`, icon: Clock },
                { label: "Sessions", value: sessions.length.toString(), icon: Activity },
                { label: "Plan", value: (sub?.plan && sub.plan !== "none") ? sub.plan.charAt(0).toUpperCase() + sub.plan.slice(1) : "Free Trial", icon: Zap },
              ].map((stat) => (
                <div key={stat.label} className="p-5 rounded-2xl border border-white/[0.08] bg-white/[0.03] text-center">
                  <stat.icon className="w-5 h-5 text-purple-400 mx-auto mb-2" />
                  <div className="text-2xl font-bold font-['Space_Grotesk'] text-white">{stat.value}</div>
                  <div className="text-xs text-white/30 mt-1">{stat.label}</div>
                </div>
              ))}
            </motion.div>

            {/* Session history */}
            {sessions.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                className="p-6 rounded-2xl border border-white/[0.08] bg-white/[0.03]">
                <div className="flex items-center gap-3 mb-5">
                  <Calendar className="w-5 h-5 text-white/40" />
                  <h2 className="font-semibold font-['Space_Grotesk']">Recent Sessions</h2>
                </div>
                <div className="space-y-3">
                  {sessions.slice(0, 10).map((s) => (
                    <div key={s.id} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
                      <div>
                        <div className="text-sm font-medium text-white">
                          {new Date(s.startedAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
                        </div>
                        <div className="text-xs text-white/30 mt-0.5">
                          {new Date(s.startedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                          {s.lat && ` · ${s.lat.toFixed(2)}, ${s.lon?.toFixed(2)}`}
                        </div>
                      </div>
                      <div className="text-sm font-mono text-white/60">
                        {s.durationSeconds ? formatDuration(s.durationSeconds) : "—"}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
