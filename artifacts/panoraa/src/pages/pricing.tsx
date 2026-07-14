import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { useAuthFetch } from "@/hooks/useAuthFetch";
import { Check, Star, Zap, Loader2, Tag, X, Moon } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const VITE_RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID as string;

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

interface Plan {
  id: "monthly" | "yearly";
  name: string;
  price: number;
  originalPrice?: number;
  period: string;
  badge?: string;
  features: string[];
}

const PLANS: Plan[] = [
  {
    id: "monthly",
    name: "Monthly",
    price: 249,
    period: "per month",
    features: [
      "Unlimited Projection Mode",
      "Live aircraft tracking",
      "ISS & satellite passes",
      "Emergency squawk alerts",
      "Aircraft photos & enrichment",
      "Session history",
    ],
  },
  {
    id: "yearly",
    name: "Yearly",
    price: 2000,
    period: "per year",
    badge: "Save ₹988",
    features: [
      "Everything in Monthly",
      "Priority support",
      "Early access to new features",
      "₹167/mo effective rate",
    ],
  },
];

export default function Pricing() {
  const { user, isSignedIn } = useUser();
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponStatus, setCouponStatus] = useState<{ valid: boolean; message: string; discount?: number; type?: string } | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [activePlan, setActivePlan] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const authFetch = useAuthFetch();

  const showNotice = (message: string) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = setTimeout(() => setNotice(null), 4500);
  };

  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);

  const validateCoupon = async (plan: string) => {
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const res = await authFetch(`${BASE}/api/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), plan }),
      });
      const data = await res.json() as { valid: boolean; error?: string; discountType?: string; discountValue?: number };
      if (data.valid) {
        setCouponCode(couponInput.trim().toUpperCase());
        setCouponStatus({ valid: true, message: `Coupon applied!`, discount: data.discountValue, type: data.discountType });
      } else {
        setCouponStatus({ valid: false, message: data.error ?? "Invalid coupon" });
      }
    } catch {
      setCouponStatus({ valid: false, message: "Failed to validate coupon" });
    } finally {
      setCheckingCoupon(false);
    }
  };

  const startTrial = async () => {
    if (!isSignedIn) { setLocation("/sign-up"); return; }
    setLoading("trial");
    try {
      await authFetch(`${BASE}/api/users/provision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user?.primaryEmailAddress?.emailAddress ?? "",
          name: user?.fullName ?? "",
          avatarUrl: user?.imageUrl ?? "",
        }),
      });
      const res = await authFetch(`${BASE}/api/subscriptions/trial`, { method: "POST" });
      if (res.status === 409) {
        showNotice("You've already used your free hour 🌙 Pick a plan below to keep exploring the sky.");
        return;
      }
      if (!res.ok) throw new Error("Failed to activate trial");
      setLocation("/sky");
    } catch {
      showNotice("Couldn't start your trial. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  const subscribe = async (plan: "monthly" | "yearly") => {
    if (!isSignedIn) { setLocation("/sign-up"); return; }
    setLoading(plan);
    setActivePlan(plan);

    try {
      const loaded = await loadRazorpay();
      if (!loaded) { showNotice("Couldn't load the payment gateway. Please try again."); return; }

      const res = await authFetch(`${BASE}/api/subscriptions/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, couponCode: couponCode || undefined }),
      });
      const order = await res.json() as {
        orderId: string; amount: number; currency: string;
        keyId: string; plan: string; discount: number;
        originalAmount: number; couponApplied: string | null;
      };
      if (!order.orderId) throw new Error("Order creation failed");

      const rzp = new window.Razorpay({
        key: VITE_RAZORPAY_KEY_ID ?? order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Panoraa",
        description: plan === "monthly" ? "Monthly Subscription" : "Yearly Subscription",
        order_id: order.orderId,
        prefill: {
          email: user?.primaryEmailAddress?.emailAddress ?? "",
          name: user?.fullName ?? "",
        },
        theme: { color: "#7c3aed" },
        handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          const verifyRes = await authFetch(`${BASE}/api/subscriptions/verify-payment`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              plan,
              couponCode: couponCode || undefined,
            }),
          });
          if (verifyRes.ok) {
            setLocation("/sky");
          } else {
            showNotice("Payment verified but activation failed. Contact support.");
          }
        },
        modal: { ondismiss: () => { setLoading(null); setActivePlan(null); } },
      });

      rzp.open();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment failed";
      showNotice(msg);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#080b14] text-white">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/15 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[50%] bg-purple-600/15 blur-[150px] rounded-full" />
      </div>

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.2 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)]"
          >
            <div className="flex items-center gap-3 pl-4 pr-3 py-3 rounded-2xl bg-[#0d1120]/95 backdrop-blur border border-white/10 shadow-2xl">
              <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0">
                <Moon className="w-4 h-4 text-purple-300" />
              </div>
              <p className="text-sm text-white/80 leading-snug">{notice}</p>
              <button onClick={() => setNotice(null)} className="text-white/30 hover:text-white shrink-0 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="relative z-10 border-b border-white/5 px-6 py-5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center">
                <Star className="w-4 h-4 text-white fill-white" />
              </div>
              <span className="font-['Space_Grotesk'] font-bold text-lg tracking-tight">PANORAA</span>
            </div>
          </Link>
          <Link href="/dashboard" className="text-sm text-white/50 hover:text-white transition-colors">← Back to Dashboard</Link>
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-6 py-20">
        {/* Title */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-16">
          <h1 className="font-['Space_Grotesk'] text-5xl md:text-6xl font-bold mb-4">
            Unlock the <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">Full Sky</span>
          </h1>
          <p className="text-white/50 text-lg max-w-xl mx-auto">
            Your first hour of Projection Mode is completely free. After that, choose a plan that suits you.
          </p>
        </motion.div>

        {/* Free Trial Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="mb-10 p-6 rounded-2xl border border-green-500/20 bg-green-500/5 flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0">
              <Zap className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <div className="font-bold text-white font-['Space_Grotesk'] text-lg">Start with 1 hour free</div>
              <div className="text-sm text-white/50">No credit card required. Full Projection Mode, no limits.</div>
            </div>
          </div>
          <button
            onClick={startTrial}
            disabled={loading === "trial"}
            className="shrink-0 px-7 py-3 rounded-full bg-green-500 hover:bg-green-400 text-white font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading === "trial" ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Try Free for 1 Hour
          </button>
        </motion.div>

        {/* Coupon input */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mb-8">
          <div className="flex items-center gap-3 max-w-sm mx-auto">
            <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-3">
              <Tag className="w-4 h-4 text-white/30 shrink-0" />
              <input
                value={couponInput}
                onChange={e => { setCouponInput(e.target.value.toUpperCase()); setCouponStatus(null); setCouponCode(""); }}
                placeholder="Coupon code"
                className="flex-1 bg-transparent text-white text-sm placeholder:text-white/30 outline-none"
              />
              {couponInput && (
                <button onClick={() => { setCouponInput(""); setCouponStatus(null); setCouponCode(""); }} className="text-white/30 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              onClick={() => validateCoupon(activePlan ?? "monthly")}
              disabled={!couponInput.trim() || checkingCoupon}
              className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-40"
            >
              {checkingCoupon ? <Loader2 className="w-4 h-4 animate-spin" /> : "Apply"}
            </button>
          </div>
          {couponStatus && (
            <p className={`text-center text-xs mt-2 ${couponStatus.valid ? "text-green-400" : "text-red-400"}`}>
              {couponStatus.message}
            </p>
          )}
        </motion.div>

        {/* Plans */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {PLANS.map((plan, i) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1 }}
              className={`relative rounded-3xl border p-8 flex flex-col ${
                plan.id === "yearly"
                  ? "border-purple-500/40 bg-gradient-to-br from-purple-900/20 to-blue-900/10"
                  : "border-white/10 bg-white/[0.03]"
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-xs font-bold text-white whitespace-nowrap">
                  {plan.badge}
                </div>
              )}

              <div className="mb-6">
                <div className="text-sm font-medium text-white/50 uppercase tracking-widest mb-2">{plan.name}</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-bold font-['Space_Grotesk'] text-white">₹{plan.price.toLocaleString("en-IN")}</span>
                  <span className="text-white/40 text-sm">/{plan.period}</span>
                </div>
                {couponStatus?.valid && couponCode && (
                  <div className="mt-2 text-xs text-green-400">
                    Coupon applied · discount will reflect at checkout
                  </div>
                )}
              </div>

              <ul className="space-y-3 flex-1 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-3 text-sm text-white/70">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <div className="space-y-2">
                <button
                  disabled
                  className={`w-full py-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 opacity-50 cursor-not-allowed ${
                    plan.id === "yearly"
                      ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white"
                      : "bg-white/10 text-white border border-white/10"
                  }`}
                >
                  Get {plan.name} — ₹{plan.price.toLocaleString("en-IN")}
                </button>
                <p className="text-center text-[11px] text-amber-400/80 flex items-center justify-center gap-1">
                  <span>⚡</span> Payment system launching soon — start with the free trial above
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        <p className="text-center text-xs text-white/30 mt-10">
          Payments secured by Razorpay · Prices in INR · Cancel anytime
        </p>
      </main>
    </div>
  );
}
