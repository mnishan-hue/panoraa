import { Link } from "wouter";
import { motion } from "framer-motion";
import { Lock, Zap, Loader2, Moon, Sparkles } from "lucide-react";
import { useSubscription, isActiveSubscription } from "@/hooks/useSubscription";
import { useUser } from "@clerk/react";

interface Props {
  children: React.ReactNode;
}

export function SubscriptionGate({ children }: Props) {
  const { isSignedIn, isLoaded } = useUser();
  const { data: sub, isLoading } = useSubscription();

  if (!isLoaded || isLoading) {
    return (
      <div className="min-h-screen bg-[#080b14] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-[#080b14] flex flex-col items-center justify-center px-4 text-white text-center">
        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/15 blur-[120px] rounded-full" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[50%] bg-purple-600/15 blur-[150px] rounded-full" />
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mx-auto mb-6">
            <Lock className="w-8 h-8 text-purple-400" />
          </div>
          <h1 className="font-['Space_Grotesk'] text-2xl font-bold mb-3">Sign in to Projection Mode</h1>
          <p className="text-white/50 text-sm mb-8 leading-relaxed">Create a free account and get 1 hour of Projection Mode at no cost.</p>
          <div className="flex flex-col gap-3">
            <Link href="/sign-up">
              <button className="w-full py-3.5 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold text-sm transition-all cursor-pointer">
                Create Free Account
              </button>
            </Link>
            <Link href="/sign-in">
              <button className="w-full py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium text-sm transition-all cursor-pointer">
                Sign In
              </button>
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!isActiveSubscription(sub)) {
    const isExpiredTrial = sub?.plan === "trial" && sub?.status === "expired";
    const hasNoPlan = !sub || sub.plan === "none";

    return (
      <div className="min-h-screen bg-[#080b14] flex flex-col items-center justify-center px-4 text-white text-center">
        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/15 blur-[120px] rounded-full" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[50%] bg-purple-600/15 blur-[150px] rounded-full" />
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 max-w-sm">
          <div className="relative w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mx-auto mb-6">
            {isExpiredTrial ? (
              <>
                <Moon className="w-8 h-8 text-purple-300 fill-purple-300/20" />
                <motion.div
                  animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -top-1.5 -right-1.5"
                >
                  <Sparkles className="w-4 h-4 text-blue-300" />
                </motion.div>
              </>
            ) : (
              <Zap className="w-8 h-8 text-purple-400" />
            )}
          </div>
          <h1 className="font-['Space_Grotesk'] text-2xl font-bold mb-3">
            {isExpiredTrial ? "Your sky's gone quiet for now 🌙" : "Unlock Projection Mode"}
          </h1>
          <p className="text-white/50 text-sm mb-8 leading-relaxed">
            {isExpiredTrial
              ? "Your free hour of stargazing is up! Subscribe to wake the sky back up and keep tracking every plane and satellite overhead."
              : hasNoPlan
              ? "Start with 1 free hour — no credit card required. After that, choose a plan."
              : "Your subscription has lapsed. Renew to continue."}
          </p>
          <div className="flex flex-col gap-3">
            <Link href="/pricing">
              <button className="w-full py-3.5 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold text-sm transition-all shadow-[0_0_20px_-5px_rgba(139,92,246,0.5)] cursor-pointer">
                {isExpiredTrial ? "Subscribe to Continue" : hasNoPlan ? "Start Free Trial" : "View Plans"}
              </button>
            </Link>
            <Link href="/dashboard">
              <button className="w-full py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium text-sm transition-all cursor-pointer">
                Back to Dashboard
              </button>
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return <>{children}</>;
}
