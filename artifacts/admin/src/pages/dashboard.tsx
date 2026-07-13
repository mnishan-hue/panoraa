import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Users, CreditCard, Clock, IndianRupee, Loader2, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

type Stats = {
  totalUsers: number;
  activeSubscriptions: number;
  monthlySubscribers: number;
  yearlySubscribers: number;
  trialUsers: number;
  totalRevenuePaise: number;
  totalTransactions: number;
};

type Payment = {
  id: string;
  userId: string;
  amountPaise: number;
  status: string;
  plan: string;
  createdAt: string;
};

function StatCard({
  label, value, sub, icon: Icon, color = "primary",
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; color?: "primary" | "green" | "yellow" | "purple";
}) {
  const colorMap = {
    primary: "text-primary bg-primary/10",
    green: "text-emerald-400 bg-emerald-400/10",
    yellow: "text-amber-400 bg-amber-400/10",
    purple: "text-purple-400 bg-purple-400/10",
  };
  return (
    <div className="bg-card border border-card-border rounded-xl p-5">
      <div className="flex items-start justify-between mb-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colorMap[color]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-semibold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

function buildDailyRevenue(payments: Payment[]) {
  const map: Record<string, number> = {};
  for (const p of payments) {
    if (p.status !== "paid") continue;
    const day = new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    map[day] = (map[day] ?? 0) + p.amountPaise / 100;
  }
  const sorted = Object.entries(map).sort(([a], [b]) => {
    return new Date(a).getTime() - new Date(b).getTime();
  });
  return sorted.map(([date, amount]) => ({ date, amount: Math.round(amount) }));
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-card-border rounded-lg px-3 py-2 text-sm shadow-lg">
      <p className="text-muted-foreground mb-0.5">{label}</p>
      <p className="font-semibold text-foreground">₹{payload[0].value}</p>
    </div>
  );
};

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.stats(), api.payments()])
      .then(([s, p]) => { setStats(s); setPayments(p); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const fmt = (paise: number) => {
    const r = paise / 100;
    return r >= 1000 ? `₹${(r / 1000).toFixed(1)}k` : `₹${r.toFixed(0)}`;
  };

  const dailyRevenue = buildDailyRevenue(payments);
  const recentPayments = payments.filter((p) => p.status === "paid").slice(0, 5);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Real-time platform overview</p>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Loading…</span>
        </div>
      )}

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg p-4 mb-6">
          {error} — <button onClick={() => window.location.reload()} className="underline">retry</button>
        </div>
      )}

      {stats && (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard label="Total Users" value={stats.totalUsers} icon={Users} color="primary" />
            <StatCard
              label="Active Subscriptions"
              value={stats.activeSubscriptions}
              sub={`${stats.monthlySubscribers} monthly · ${stats.yearlySubscribers} yearly`}
              icon={CreditCard}
              color="green"
            />
            <StatCard label="Trial Users" value={stats.trialUsers} icon={Clock} color="yellow" />
            <StatCard
              label="Total Revenue"
              value={fmt(stats.totalRevenuePaise)}
              sub={`${stats.totalTransactions} transactions`}
              icon={IndianRupee}
              color="purple"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Revenue chart */}
            <div className="lg:col-span-2 bg-card border border-card-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-5">
                <TrendingUp className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-medium text-foreground">Daily Revenue (₹)</h2>
              </div>
              {dailyRevenue.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
                  No paid transactions yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={dailyRevenue} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 18%)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(215 20% 45%)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "hsl(215 20% 45%)" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: "hsl(217 33% 16%)" }} />
                    <Bar dataKey="amount" fill="hsl(239 84% 67%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Subscription breakdown */}
            <div className="bg-card border border-card-border rounded-xl p-5">
              <h2 className="text-sm font-medium text-foreground mb-5">Subscription Breakdown</h2>
              <div className="space-y-4">
                {[
                  { label: "Monthly", value: stats.monthlySubscribers, color: "bg-primary", badge: "₹249/mo" },
                  { label: "Yearly", value: stats.yearlySubscribers, color: "bg-emerald-500", badge: "₹2000/yr" },
                  { label: "Trial", value: stats.trialUsers, color: "bg-amber-500", badge: "Free" },
                ].map(({ label, value, color, badge }) => {
                  const total = Math.max(stats.activeSubscriptions, 1);
                  const pct = Math.round((value / total) * 100);
                  return (
                    <div key={label}>
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">{label}</span>
                          <span className="text-xs text-muted-foreground/60">{badge}</span>
                        </div>
                        <span className="font-medium text-foreground">{value}</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-5 border-t border-border">
                <div className="text-xs text-muted-foreground mb-1">Conversion rate</div>
                <div className="text-xl font-semibold text-foreground">
                  {stats.totalUsers > 0
                    ? `${Math.round((stats.activeSubscriptions / stats.totalUsers) * 100)}%`
                    : "—"}
                </div>
                <div className="text-xs text-muted-foreground/60 mt-0.5">users with active plan</div>
              </div>
            </div>
          </div>

          {/* Recent paid transactions */}
          {recentPayments.length > 0 && (
            <div className="bg-card border border-card-border rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-border">
                <h2 className="text-sm font-medium text-foreground">Recent Transactions</h2>
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {recentPayments.map((p) => (
                    <tr key={p.id} className="border-b border-border/50 last:border-0 hover:bg-accent/30 transition-colors">
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs capitalize ${
                          p.plan === "monthly" ? "bg-primary/10 text-primary" :
                          p.plan === "yearly" ? "bg-emerald-500/10 text-emerald-400" :
                          "bg-amber-500/10 text-amber-400"
                        }`}>
                          {p.plan}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-medium text-foreground">₹{(p.amountPaise / 100).toFixed(0)}</td>
                      <td className="px-5 py-3 text-muted-foreground text-xs">
                        {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
