import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Loader2 } from "lucide-react";

type Payment = {
  id: string;
  userId: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  amountPaise: number;
  status: string;
  plan: string;
  createdAt: string;
};

const STATUS_COLORS: Record<string, string> = {
  paid: "bg-emerald-500/15 text-emerald-400",
  pending: "bg-amber-500/15 text-amber-400",
  failed: "bg-red-500/15 text-red-400",
  refunded: "bg-purple-500/15 text-purple-400",
};

const PLAN_COLORS: Record<string, string> = {
  monthly: "bg-primary/10 text-primary",
  yearly: "bg-emerald-500/10 text-emerald-400",
  trial: "bg-amber-500/10 text-amber-400",
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.payments()
      .then(setPayments)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const fmtAmt = (paise: number) => `₹${(paise / 100).toFixed(2)}`;

  const totalRevenue = payments
    .filter((p) => p.status === "paid")
    .reduce((s, p) => s + p.amountPaise, 0);

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Payments</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {payments.filter((p) => p.status === "paid").length} successful ·{" "}
            <span className="text-emerald-400 font-medium">{fmtAmt(totalRevenue)}</span> total
          </p>
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Loading payments…</span>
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
                {["Payment ID", "Plan", "Amount", "Status", "Date"].map((h) => (
                  <th key={h} className="text-left text-xs font-medium text-muted-foreground px-5 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-muted-foreground py-12">
                    No payments yet
                  </td>
                </tr>
              )}
              {payments.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-border/50 last:border-0 hover:bg-accent/30 transition-colors"
                >
                  <td className="px-5 py-3.5">
                    <div className="font-mono text-xs text-foreground">
                      {p.razorpayPaymentId || "—"}
                    </div>
                    <div className="font-mono text-xs text-muted-foreground">
                      {p.razorpayOrderId || "—"}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs capitalize ${PLAN_COLORS[p.plan] || "bg-secondary text-foreground"}`}>
                      {p.plan}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-foreground">
                    {fmtAmt(p.amountPaise)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs capitalize ${STATUS_COLORS[p.status] || "bg-secondary text-foreground"}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-muted-foreground text-xs">
                    {fmtDate(p.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
