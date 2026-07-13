import { useEffect, useState, useCallback } from "react";
import { api, type Subscription } from "@/lib/api";
import {
  Loader2, Search, CheckCircle2, XCircle, ChevronRight, X,
  CreditCard, Clock, Calendar, Ban, RotateCcw, Plus,
} from "lucide-react";

type User = {
  id: string;
  clerkId: string;
  email: string;
  displayName: string | null;
  userType: string | null;
  onboardingCompleted: boolean;
  createdAt: string;
};

function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function planBadge(plan: string) {
  const map: Record<string, string> = {
    monthly: "bg-primary/10 text-primary",
    yearly: "bg-emerald-500/10 text-emerald-400",
    trial: "bg-amber-500/10 text-amber-400",
  };
  return map[plan] ?? "bg-secondary text-muted-foreground";
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    active: "bg-emerald-500/10 text-emerald-400",
    trial: "bg-amber-500/10 text-amber-400",
    cancelled: "bg-red-500/10 text-red-400",
    expired: "bg-secondary text-muted-foreground",
    pending: "bg-blue-500/10 text-blue-400",
  };
  return map[status] ?? "bg-secondary text-muted-foreground";
}

function SubManagePanel({
  user,
  onClose,
}: {
  user: User;
  onClose: () => void;
}) {
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [working, setWorking] = useState<string | null>(null);
  const [extendDays, setExtendDays] = useState(30);
  const [showExtend, setShowExtend] = useState<string | null>(null);

  const loadSubs = useCallback(() => {
    setLoading(true);
    api.userSubscriptions(user.id)
      .then(setSubs)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user.id]);

  useEffect(() => { loadSubs(); }, [loadSubs]);

  const handleCancel = async (sub: Subscription) => {
    if (!confirm(`Cancel ${sub.plan} subscription?`)) return;
    setWorking(sub.id);
    try {
      await api.updateSubscription(sub.id, { status: "cancelled" });
      loadSubs();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setWorking(null);
    }
  };

  const handleReactivate = async (sub: Subscription) => {
    setWorking(sub.id);
    try {
      await api.updateSubscription(sub.id, { status: "active" });
      loadSubs();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setWorking(null);
    }
  };

  const handleExtend = async (sub: Subscription) => {
    setWorking(sub.id);
    try {
      const base = sub.currentPeriodEnd
        ? new Date(sub.currentPeriodEnd)
        : new Date();
      const newEnd = new Date(base.getTime() + extendDays * 86400_000);
      await api.updateSubscription(sub.id, {
        currentPeriodEnd: newEnd.toISOString(),
        status: "active",
      });
      setShowExtend(null);
      loadSubs();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setWorking(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="w-full max-w-md bg-background border-l border-border flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="font-semibold text-foreground">{user.displayName || user.email}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{user.email}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User meta */}
        <div className="px-6 py-4 border-b border-border grid grid-cols-2 gap-3">
          {[
            { label: "Joined", value: fmtDate(user.createdAt) },
            { label: "User type", value: user.userType?.replace("_", " ") ?? "—" },
            { label: "Onboarded", value: user.onboardingCompleted ? "Yes" : "No" },
            { label: "Clerk ID", value: user.clerkId.slice(0, 12) + "…" },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-sm text-foreground capitalize">{value}</p>
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-muted-foreground" />
              Subscriptions
            </h3>
            {subs.length > 0 && (
              <span className="text-xs text-muted-foreground">{subs.length} total</span>
            )}
          </div>

          {loading && (
            <div className="flex items-center gap-2 text-muted-foreground py-4">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Loading…</span>
            </div>
          )}

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">{error}</div>
          )}

          {!loading && subs.length === 0 && (
            <div className="text-sm text-muted-foreground py-4 text-center">
              No subscriptions found
            </div>
          )}

          <div className="space-y-3">
            {subs.map((sub) => (
              <div
                key={sub.id}
                className="rounded-xl border border-border bg-card p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-md capitalize ${planBadge(sub.plan)}`}>
                      {sub.plan}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-md capitalize ${statusBadge(sub.status)}`}>
                      {sub.status}
                    </span>
                  </div>
                  {working === sub.id && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-muted-foreground">Start</p>
                    <p className="text-foreground">{fmtDate(sub.currentPeriodStart)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Expires</p>
                    <p className={`font-medium ${
                      sub.currentPeriodEnd && new Date(sub.currentPeriodEnd) < new Date()
                        ? "text-red-400" : "text-foreground"
                    }`}>
                      {fmtDate(sub.currentPeriodEnd)}
                    </p>
                  </div>
                </div>

                {/* Extend UI */}
                {showExtend === sub.id ? (
                  <div className="rounded-lg bg-accent/40 p-3 space-y-2">
                    <p className="text-xs text-muted-foreground">Extend by how many days?</p>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={extendDays}
                        onChange={(e) => setExtendDays(Number(e.target.value))}
                        className="w-20 bg-background border border-border rounded-md px-2 py-1 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                      <span className="text-xs text-muted-foreground">days</span>
                      <button
                        onClick={() => handleExtend(sub)}
                        disabled={!!working}
                        className="ml-auto text-xs bg-primary text-primary-foreground px-3 py-1 rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setShowExtend(null)}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => setShowExtend(sub.id)}
                      disabled={!!working}
                      className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50"
                    >
                      <Plus className="w-3 h-3" />
                      Extend
                    </button>
                    {sub.status === "active" || sub.status === "trial" ? (
                      <button
                        onClick={() => handleCancel(sub)}
                        disabled={!!working}
                        className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                      >
                        <Ban className="w-3 h-3" />
                        Cancel
                      </button>
                    ) : (
                      <button
                        onClick={() => handleReactivate(sub)}
                        disabled={!!working}
                        className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reactivate
                      </button>
                    )}
                    <span className="ml-auto text-xs text-muted-foreground/40 font-mono">
                      {sub.id.slice(0, 8)}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<User | null>(null);

  useEffect(() => {
    api.users()
      .then(setUsers)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = users.filter(
    (u) =>
      u.email.toLowerCase().includes(query.toLowerCase()) ||
      (u.displayName?.toLowerCase() ?? "").includes(query.toLowerCase())
  );

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Users</h1>
          <p className="text-sm text-muted-foreground mt-1">{users.length} total users</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search users…"
            className="bg-card border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring w-56"
          />
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Loading users…</span>
        </div>
      )}

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg p-4">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">User</th>
                <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3 hidden md:table-cell">Type</th>
                <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3 hidden sm:table-cell">Onboarded</th>
                <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3 hidden lg:table-cell">Joined</th>
                <th className="w-10 px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-muted-foreground py-12">
                    No users found
                  </td>
                </tr>
              )}
              {filtered.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-border/50 last:border-0 hover:bg-accent/30 transition-colors cursor-pointer"
                  onClick={() => setSelected(u)}
                >
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-foreground">{u.displayName || "—"}</div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </td>
                  <td className="px-5 py-3.5 hidden md:table-cell">
                    {u.userType ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs bg-primary/10 text-primary capitalize">
                        {u.userType.replace("_", " ")}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 hidden sm:table-cell">
                    {u.onboardingCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <XCircle className="w-4 h-4 text-muted-foreground/40" />
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-muted-foreground text-xs hidden lg:table-cell">
                    {fmtDate(u.createdAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <ChevronRight className="w-4 h-4 text-muted-foreground/40" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <SubManagePanel user={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
