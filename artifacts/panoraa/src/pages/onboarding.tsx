import { useState, useEffect, useMemo } from "react";
import { PanoraaLogo } from "@/components/PanoraaLogo";
import { SkyBackground } from "@/components/SkyBackground";
import { computeSky } from "@/lib/skyEngine";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { useAuthFetch } from "@/hooks/useAuthFetch";
import { useUserProfile } from "@/hooks/useUserProfile";
import { ONBOARDING_STORAGE_KEY } from "@/pages/landing";
import {
  Plane, Eye, Building2, MapPin, Sparkles, ChevronRight,
  Globe, GraduationCap, Award, Activity, Search, Map,
  Zap, Star, Clock, Moon, EyeOff, Navigation, Layers, TrendingUp, ArrowLeft,
} from "lucide-react";

interface Option {
  label: string;
  value: string;
  icon: React.ReactNode;
  desc?: string;
}

interface Question {
  id: string;
  heading: string;
  sub: string;
  options: Option[];
  cols?: string;
}

const QUESTIONS: Question[] = [
  {
    id: "userType",
    heading: "Which best describes you?",
    sub: "Panoraa adapts to your level — from curious first-timers to seasoned aviators.",
    cols: "grid-cols-1 sm:grid-cols-2",
    options: [
      { label: "Aviation Enthusiast", value: "aviation_enthusiast", icon: <Plane className="w-5 h-5" />, desc: "I love tracking flights overhead" },
      { label: "Aspiring Pilot", value: "aspiring_pilot", icon: <GraduationCap className="w-5 h-5" />, desc: "Training or studying aviation" },
      { label: "Licensed Pilot", value: "licensed_pilot", icon: <Award className="w-5 h-5" />, desc: "I fly or work in aviation" },
      { label: "Curious Explorer", value: "explorer", icon: <Globe className="w-5 h-5" />, desc: "Just love knowing what's up there" },
      { label: "Other", value: "other", icon: <Sparkles className="w-5 h-5" />, desc: "Something else entirely" },
    ],
  },
  {
    id: "excitement",
    heading: "What excites you most about aircraft?",
    sub: "We'll highlight what matters most to you right on the dashboard.",
    cols: "grid-cols-1 sm:grid-cols-2",
    options: [
      { label: "Following live flights", value: "live_flights", icon: <Activity className="w-5 h-5" />, desc: "Watching planes move in real time" },
      { label: "Identifying aircraft types", value: "aircraft_types", icon: <Search className="w-5 h-5" />, desc: "Knowing exactly what model flies over" },
      { label: "Watching planes overhead", value: "overhead", icon: <Eye className="w-5 h-5" />, desc: "Spotting them right above me" },
      { label: "Airline routes & destinations", value: "routes", icon: <Map className="w-5 h-5" />, desc: "Where they're coming from and going" },
    ],
  },
  {
    id: "lookupFrequency",
    heading: "How often do you look up when you hear a plane?",
    sub: "Be honest — we won't judge. This helps us set your default view.",
    cols: "grid-cols-1 sm:grid-cols-2",
    options: [
      { label: "Every single time", value: "always", icon: <Zap className="w-5 h-5" />, desc: "Can't help myself" },
      { label: "Most of the time", value: "often", icon: <Star className="w-5 h-5" />, desc: "Unless I'm really busy" },
      { label: "Occasionally", value: "sometimes", icon: <Clock className="w-5 h-5" />, desc: "When something grabs my attention" },
      { label: "Rarely", value: "rarely", icon: <Moon className="w-5 h-5" />, desc: "Only if it sounds unusual" },
      { label: "Almost never", value: "never", icon: <EyeOff className="w-5 h-5" />, desc: "But Panoraa is changing that" },
    ],
  },
  {
    id: "showFirst",
    heading: "What would you like Panoraa to show first?",
    sub: "You can always change this later — we just want your first view to be perfect.",
    cols: "grid-cols-1 sm:grid-cols-2",
    options: [
      { label: "Live aircraft above me", value: "live_aircraft", icon: <Plane className="w-5 h-5" />, desc: "Real-time sky overhead" },
      { label: "Flight routes & destinations", value: "routes", icon: <Navigation className="w-5 h-5" />, desc: "Where every plane is headed" },
      { label: "Aircraft details & history", value: "details", icon: <Layers className="w-5 h-5" />, desc: "Type, registration, history" },
      { label: "Airline information", value: "airline", icon: <Building2 className="w-5 h-5" />, desc: "Which carriers are flying over" },
      { label: "Nearby airports", value: "airports", icon: <MapPin className="w-5 h-5" />, desc: "Departure and arrival fields" },
      { label: "Everything at once", value: "everything", icon: <Sparkles className="w-5 h-5" />, desc: "Give me the full picture" },
    ],
  },
  {
    id: "wantToKnow",
    heading: "A plane is flying over you right now. What do you want to know first?",
    sub: "This is the moment Panoraa was built for. What's your instinct?",
    cols: "grid-cols-1 sm:grid-cols-2",
    options: [
      { label: "Where it's going", value: "destination", icon: <Navigation className="w-5 h-5" />, desc: "Its final destination" },
      { label: "Where it came from", value: "origin", icon: <ArrowLeft className="w-5 h-5" />, desc: "Its departure airport" },
      { label: "What aircraft it is", value: "aircraft_type", icon: <Plane className="w-5 h-5" />, desc: "Model, registration, age" },
      { label: "Which airline operates it", value: "airline", icon: <Building2 className="w-5 h-5" />, desc: "The carrier flying it" },
      { label: "How high it's flying", value: "altitude", icon: <TrendingUp className="w-5 h-5" />, desc: "Altitude and speed" },
      { label: "Everything", value: "everything", icon: <Sparkles className="w-5 h-5" />, desc: "All of the above, instantly" },
    ],
  },
];

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const FINALE_LINES: Record<string, string> = {
  aviation_enthusiast: "Every plane above you is now an open book.",
  aspiring_pilot: "See the skies like a pilot — starting right now.",
  licensed_pilot: "You know these skies. Now see them live.",
  explorer: "Something incredible is flying over you at this very moment.",
  other: "The sky above you just got a whole lot more interesting.",
};

function Spinner({ label = "Setting up your sky…" }: { label?: string }) {
  const sky = useMemo(() => computeSky(0), []);
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <SkyBackground sky={sky} />
      <div className="relative z-10 flex flex-col items-center gap-4">
        <PanoraaLogo size="lg" showName={false} />
        <div className="w-6 h-6 border-2 border-purple-500/40 border-t-purple-400 rounded-full animate-spin" />
        <p className="text-white/30 text-sm">{label}</p>
      </div>
    </div>
  );
}

function FinaleScreen({ name, userType, onOpen }: { name: string; userType: string; onOpen: () => void }) {
  return (
    <motion.div
      key="finale"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className="flex flex-col items-center justify-center text-center px-6 py-12 min-h-[60vh]"
    >
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
        className="relative mb-10"
      >
        <div className="absolute inset-0 rounded-full bg-purple-500/20 blur-2xl scale-150 animate-pulse" />
        <div className="absolute inset-0 rounded-full bg-blue-500/10 blur-3xl scale-[2] animate-pulse" style={{ animationDelay: "0.5s" }} />
        <PanoraaLogo size="2xl" showName={false} />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        className="mb-3"
      >
        <h1 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold leading-tight">
          {name ? (
            <>
              Welcome,{" "}
              <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">{name}.</span>
            </>
          ) : (
            "Your sky is ready."
          )}
        </h1>
      </motion.div>

      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.55 }}
        className="text-white/50 text-lg max-w-sm mb-3"
      >
        {FINALE_LINES[userType] ?? FINALE_LINES.other}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.7 }}
        className="flex items-center gap-2 mb-12 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium"
      >
        <Sparkles className="w-4 h-4" />
        1-hour free trial activated · No card required
      </motion.div>

      <motion.button
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.85 }}
        onClick={onOpen}
        className="group relative flex items-center gap-3 px-10 py-5 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-lg font-bold shadow-[0_0_40px_-8px_rgba(139,92,246,0.7)] hover:shadow-[0_0_55px_-6px_rgba(139,92,246,0.9)] transition-all duration-300 cursor-pointer"
      >
        <span>Open Panoraa</span>
        <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
      </motion.button>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 18 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-white"
            style={{
              left: `${10 + (i * 83 % 80)}%`,
              top: `${5 + (i * 57 % 88)}%`,
              opacity: 0.15 + (i % 4) * 0.1,
            }}
            animate={{ opacity: [0.1, 0.5, 0.1], scale: [0.8, 1.4, 0.8] }}
            transition={{ duration: 2.5 + (i % 3), repeat: Infinity, delay: i * 0.18 }}
          />
        ))}
      </div>
    </motion.div>
  );
}

async function applyAnswers(
  authFetch: ReturnType<typeof useAuthFetch>,
  user: ReturnType<typeof useUser>["user"],
  answers: Record<string, string>,
) {
  await authFetch(`${BASE}/api/users/provision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: user?.primaryEmailAddress?.emailAddress ?? "",
      // prefer name captured in pre-auth flow, fall back to Clerk profile
      name: answers.name || user?.fullName || user?.firstName || "",
      avatarUrl: user?.imageUrl ?? "",
    }),
  });
  await authFetch(`${BASE}/api/users/onboarding`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(answers),
  });
  await authFetch(`${BASE}/api/subscriptions/trial`, { method: "POST" });
}

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const authFetch = useAuthFetch();
  const { data: profile, isLoading: profileLoading } = useUserProfile();

  // Check immediately if we have stored answers — prevents question flash
  const [autoApplying, setAutoApplying] = useState<boolean>(() => {
    try {
      return !!localStorage.getItem(ONBOARDING_STORAGE_KEY);
    } catch {
      return false;
    }
  });

  // If user already completed onboarding, go straight to dashboard
  useEffect(() => {
    if (!profileLoading && profile?.onboardingCompleted === "true") {
      setLocation("/dashboard");
    }
  }, [profile, profileLoading, setLocation]);

  // Apply pre-saved answers from before sign-up (set immediately, no question flash)
  useEffect(() => {
    if (!user || profileLoading) return;
    if (profile?.onboardingCompleted === "true") return;

    let stored: Record<string, string> | null = null;
    try {
      const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY);
      if (raw) stored = JSON.parse(raw) as Record<string, string>;
    } catch {
      // ignore
    }

    if (!stored) {
      setAutoApplying(false);
      return;
    }

    setSaving(true);
    applyAnswers(authFetch, user, stored)
      .catch(() => {})
      .finally(() => {
        try { localStorage.removeItem(ONBOARDING_STORAGE_KEY); } catch { /* ignore */ }
        setSaving(false);
        setAutoApplying(false);
        setAnswers(stored!);
        setShowFinale(true);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profileLoading]);

  const onboardingSky = useMemo(() => computeSky(0), []);

  const question = QUESTIONS[step];
  const isLast = step === QUESTIONS.length - 1;
  const progress = (step / QUESTIONS.length) * 100;

  const btnControls = useAnimation();

  const handleSelect = (value: string) => setSelected(value);

  const handleNext = async () => {
    if (!selected) {
      void btnControls.start({
        x: [0, -7, 7, -5, 5, -3, 3, 0],
        transition: { duration: 0.38 },
      });
      return;
    }
    const newAnswers = { ...answers, [question.id]: selected };
    setAnswers(newAnswers);
    setSelected(null);

    if (!isLast) {
      setStep((s) => s + 1);
      return;
    }

    setSaving(true);
    try {
      await applyAnswers(authFetch, user, newAnswers);
    } catch {
      // non-fatal
    } finally {
      setSaving(false);
      setShowFinale(true);
    }
  };

  const handleSkip = () => setLocation("/dashboard");

  // Derive display name: prefer answers.name (pre-auth), then Clerk profile
  const displayName = answers.name || user?.firstName || user?.fullName?.split(" ")[0] || "";
  const userType = answers.userType ?? "other";

  // Show spinner while: checking profile, auto-applying stored answers, or saving
  if (profileLoading || autoApplying || (saving && !showFinale)) {
    return <Spinner />;
  }

  return (
    <div className="min-h-screen text-white flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <SkyBackground sky={onboardingSky} />
      <div className="fixed inset-0 pointer-events-none bg-black/25" />

      <div className="relative z-10 w-full max-w-2xl">
        <AnimatePresence mode="wait">
          {showFinale ? (
            <FinaleScreen
              key="finale"
              name={displayName}
              userType={userType}
              onOpen={() => setLocation("/dashboard")}
            />
          ) : (
            <motion.div
              key="questions"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.4 }}
            >
              <div className="text-center mb-12">
                <div className="flex justify-center mb-6">
                  <PanoraaLogo size="xl" />
                </div>
                <p className="text-white/40 text-sm">Let's personalise your experience</p>
              </div>

              <div className="mb-10">
                {/* Step dots */}
                <div className="flex items-center justify-center gap-2 mb-4">
                  {QUESTIONS.map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{
                        width: i === step ? 22 : 8,
                        backgroundColor:
                          i < step
                            ? "#7c3aed"
                            : i === step
                            ? "#818cf8"
                            : "rgba(255,255,255,0.08)",
                      }}
                      transition={{ duration: 0.28, ease: "easeOut" }}
                      style={{ height: 8, borderRadius: 4 }}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-xs text-white/30 mb-2">
                  <span>Question {step + 1} of {QUESTIONS.length}</span>
                  <button onClick={handleSkip} className="text-white/30 hover:text-white/60 transition-colors cursor-pointer">
                    Skip setup →
                  </button>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                  />
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                >
                  <div className="text-center mb-8">
                    <h2 className="font-['Space_Grotesk'] text-2xl md:text-3xl font-bold leading-tight mb-2">
                      {question.heading}
                    </h2>
                    <p className="text-sm text-white/40 leading-relaxed">{question.sub}</p>
                  </div>

                  <div className={`grid ${question.cols ?? "grid-cols-1 sm:grid-cols-2"} gap-3`}>
                    {question.options.map((opt) => {
                      const isSelected = selected === opt.value;
                      const isDimmed = selected !== null && !isSelected;
                      return (
                        <motion.button
                          key={opt.value}
                          onClick={() => handleSelect(opt.value)}
                          animate={{
                            opacity: isDimmed ? 0.48 : 1,
                            scale: isSelected ? 1.025 : 1,
                          }}
                          whileHover={{ scale: isSelected ? 1.025 : 1.015 }}
                          whileTap={{ scale: 0.975 }}
                          transition={{ duration: 0.18, ease: "easeOut" }}
                          className={`group flex items-center gap-4 p-4 rounded-2xl border text-left cursor-pointer ${
                            isSelected
                              ? "border-purple-500/60 bg-purple-500/10 shadow-[0_0_24px_-6px_rgba(168,85,247,0.38)]"
                              : "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/20"
                          }`}
                        >
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isSelected ? "bg-purple-500/20 text-purple-300" : "bg-white/5 text-white/40 group-hover:text-white/60"
                          }`}>
                            {opt.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`font-semibold font-['Space_Grotesk'] text-sm transition-colors ${
                              isSelected ? "text-white" : "text-white/70 group-hover:text-white"
                            }`}>
                              {opt.label}
                            </div>
                            {opt.desc && (
                              <div className="text-xs text-white/30 mt-0.5 leading-snug">{opt.desc}</div>
                            )}
                          </div>
                          {isSelected && (
                            <motion.div
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ type: "spring", stiffness: 340, damping: 22 }}
                              className="ml-auto shrink-0 w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center"
                            >
                              <div className="w-2 h-2 rounded-full bg-white" />
                            </motion.div>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>

              <motion.div className="mt-8 flex justify-center" layout>
                <motion.button
                  animate={btnControls}
                  onClick={handleNext}
                  whileHover={selected && !saving ? { scale: 1.04 } : {}}
                  whileTap={selected && !saving ? { scale: 0.97 } : {}}
                  className={`flex items-center gap-3 px-8 py-4 rounded-full font-semibold text-base transition-colors cursor-pointer ${
                    selected && !saving
                      ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-[0_0_28px_-6px_rgba(139,92,246,0.55)]"
                      : "bg-white/5 text-white/30"
                  }`}
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Setting up your sky…
                    </>
                  ) : (
                    <>
                      {isLast ? "Finish setup" : "Next"}
                      <ChevronRight className="w-5 h-5" />
                    </>
                  )}
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
