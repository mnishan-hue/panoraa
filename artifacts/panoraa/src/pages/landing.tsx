import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@clerk/react";
import { PanoraaLogo } from "@/components/PanoraaLogo";
import { SkyBackground } from "@/components/SkyBackground";
import { computeSky } from "@/lib/skyEngine";
import { useMouseParallax } from "@/hooks/useMouseParallax";
import { useLiveFlights } from "@/hooks/useLiveFlights";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  Plane, Eye, Building2, MapPin, Sparkles, ChevronRight,
  Globe, GraduationCap, Award, Activity, Search, Map,
  Zap, Star, Clock, Moon, EyeOff, Navigation, Layers, TrendingUp, ArrowLeft,
  User,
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

export const ONBOARDING_STORAGE_KEY = "panoraa_preauth_answers";

const TOTAL_STEPS = QUESTIONS.length + 1; // +1 for name step

const FINALE_LINES: Record<string, string> = {
  aviation_enthusiast: "Every plane above you is now an open book.",
  aspiring_pilot: "See the skies like a pilot — starting right now.",
  licensed_pilot: "You know these skies. Now see them live.",
  explorer: "Something incredible is flying over you at this very moment.",
  other: "The sky above you just got a whole lot more interesting.",
};

function FinaleScreen({
  name,
  userType,
  onSignUp,
  onSignIn,
}: {
  name: string;
  userType: string;
  onSignUp: () => void;
  onSignIn: () => void;
}) {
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
        className="flex items-center gap-2 mb-10 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium"
      >
        <Sparkles className="w-4 h-4" />
        1-hour free trial · No card required
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.85 }}
        className="flex flex-col sm:flex-row gap-3 justify-center"
      >
        <button
          onClick={onSignUp}
          className="group relative flex items-center gap-3 px-10 py-5 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-lg font-bold shadow-[0_0_40px_-8px_rgba(139,92,246,0.7)] hover:shadow-[0_0_55px_-6px_rgba(139,92,246,0.9)] transition-all duration-300 cursor-pointer"
        >
          <span>Create free account</span>
          <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
        </button>
        <button
          onClick={onSignIn}
          className="flex items-center justify-center gap-2 px-8 py-4 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-medium text-base transition-all cursor-pointer"
        >
          I already have an account
        </button>
      </motion.div>
    </motion.div>
  );
}

function WelcomeScreen({ onBegin, onSignIn }: { onBegin: () => void; onSignIn: () => void }) {
  const sky = useMemo(() => computeSky(0), []);
  const parallaxRef = useMouseParallax<HTMLDivElement>(1);
  const { count, loading: flightLoading } = useLiveFlights();
  const reducedMotion = useReducedMotion();

  const isNight = sky.starOpacity > 0.4;
  const textPrimary   = isNight ? 'rgba(255,255,255,0.95)' : 'rgba(8,20,60,0.9)';
  const textSecondary = isNight ? 'rgba(255,255,255,0.42)' : 'rgba(8,20,80,0.5)';
  const textTertiary  = isNight ? 'rgba(255,255,255,0.22)' : 'rgba(8,20,80,0.3)';
  const borderColor   = isNight ? 'rgba(255,255,255,0.09)' : 'rgba(30,80,200,0.15)';

  return (
    <motion.div
      key="welcome"
      ref={parallaxRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.55 }}
      className="fixed inset-0 flex items-center justify-center overflow-hidden"
      style={{ ["--px" as string]: 0, ["--py" as string]: 0 } as React.CSSProperties}
    >
      <SkyBackground sky={sky} />

      {/* ── Layer 7: Content overlay ── */}
      <div
        className="relative z-20 flex flex-col items-center text-center max-w-2xl px-6 w-full"
        style={{
          transform: "translate3d(calc(var(--px, 0) * -7px), calc(var(--py, 0) * -4px), 0)",
          willChange: "transform",
        }}
      >

        {/* Logo */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative mb-8"
        >
          {isNight && (
            <>
              <div className="absolute inset-0 rounded-full bg-blue-500/20 blur-3xl scale-[2.5] animate-pulse" />
              <div
                className="absolute inset-0 rounded-full bg-purple-500/15 blur-2xl scale-[2] animate-pulse"
                style={{ animationDelay: "0.7s" }}
              />
            </>
          )}
          <PanoraaLogo size="2xl" showName={false} />
        </motion.div>

        {/* Live-tracking badge */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex items-center gap-2 px-4 py-1.5 rounded-full border mb-6 text-xs font-medium tracking-widest uppercase"
          style={{
            color: isNight ? "rgba(147,197,253,0.8)" : "rgba(30,80,200,0.7)",
            borderColor: isNight ? "rgba(96,165,250,0.2)" : "rgba(30,80,200,0.18)",
            background: isNight ? "rgba(96,165,250,0.06)" : "rgba(30,80,200,0.05)",
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
          Live aircraft & satellite tracking
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.45 }}
          className="font-['Space_Grotesk'] text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.06] mb-5"
          style={{ color: textPrimary }}
        >
          Welcome to the{" "}
          <span className="bg-gradient-to-r from-blue-400 via-violet-400 to-purple-400 bg-clip-text text-transparent">
            World of
          </span>
          <br />
          <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">
            Discovery
          </span>
        </motion.h1>

        {/* Subtext */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.62 }}
          className="text-lg md:text-xl leading-relaxed max-w-md mb-4"
          style={{ color: textSecondary }}
        >
          Every plane crossing your sky carries a story. Every satellite overhead
          is a window to the cosmos.{" "}
          <span style={{ color: isNight ? "rgba(255,255,255,0.72)" : "rgba(8,30,100,0.78)" }}>
            Panoraa shows you both.
          </span>
        </motion.p>

        {/* Live stats strip */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.78 }}
          className="flex flex-wrap items-center justify-center gap-5 mb-10 text-xs"
          style={{ color: textTertiary }}
        >
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-blue-400 tabular-nums">
              {flightLoading ? "…" : count.toLocaleString()}
            </span>
            live flights now
          </div>
          <div className="w-px h-4" style={{ background: isNight ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-purple-400">5,000+</span>
            satellites tracked
          </div>
          <div className="w-px h-4" style={{ background: isNight ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-cyan-400">Real-time</span>
            ADS-B data
          </div>
        </motion.div>

        {/* CTA */}
        <motion.button
          initial={{ opacity: 0, scale: 0.88, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={onBegin}
          className="group relative flex items-center gap-3 px-12 py-5 rounded-full text-white text-lg font-bold cursor-pointer overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #2563eb 0%, #4f46e5 50%, #7c3aed 100%)",
            boxShadow: "0 0 55px -8px rgba(99,102,241,0.7)",
          }}
        >
          <span
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            style={{ background: "linear-gradient(135deg, #1d4ed8 0%, #4338ca 50%, #6d28d9 100%)" }}
          />
          <span className="relative">Begin Your Journey</span>
          <ChevronRight className="relative w-6 h-6 group-hover:translate-x-1 transition-transform duration-200" />
        </motion.button>

        {/* Sign in link */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 1.1 }}
          className="mt-5 text-sm"
          style={{ color: textTertiary }}
        >
          Already have an account?{" "}
          <button
            onClick={onSignIn}
            className="underline underline-offset-2 cursor-pointer transition-opacity hover:opacity-80"
            style={{ color: isNight ? "rgba(255,255,255,0.48)" : "rgba(20,60,180,0.55)" }}
          >
            Sign in
          </button>
        </motion.p>
      </div>
    </motion.div>
  );
}

export default function Landing() {
  const [showWelcome, setShowWelcome] = useState(true);
  // nameStep = true means we're on the name input step
  const [nameStep, setNameStep] = useState(true);
  const [nameValue, setNameValue] = useState("");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [showFinale, setShowFinale] = useState(false);
  const [, setLocation] = useLocation();
  const { isSignedIn, isLoaded } = useAuth();
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Signed-in users skip the questions and go straight to dashboard
  useEffect(() => {
    if (isLoaded && isSignedIn) {
      setLocation("/dashboard");
    }
  }, [isLoaded, isSignedIn, setLocation]);

  useEffect(() => {
    if (nameStep && nameInputRef.current) {
      nameInputRef.current.focus();
    }
  }, [nameStep]);

  const questionsSky = useMemo(() => computeSky(0), []);
  // Add state to track current question index for cinematic sky shifting
  const [skyRotation, setSkyRotation] = useState(0);

  useEffect(() => {
    // Shift the sky slightly as the user progresses through questions
    // This creates a "cinematic" feel of moving through the cosmos
    setSkyRotation((step + (nameStep ? 0 : 1)) * 15);
  }, [step, nameStep]);

  const question = QUESTIONS[step];
  const isLast = step === QUESTIONS.length - 1;
  // Progress: name step = 0%, questions 1-5 = 20%-100%
  const displayStep = nameStep ? 0 : step + 1;
  const progress = (displayStep / TOTAL_STEPS) * 100;

  const handleNameNext = () => {
    const trimmed = nameValue.trim();
    if (!trimmed) return;
    setAnswers({ name: trimmed });
    setNameStep(false);
  };

  const handleNext = () => {
    if (!selected) return;
    const newAnswers = { ...answers, [question.id]: selected };
    setAnswers(newAnswers);
    setSelected(null);

    if (!isLast) {
      setStep((s) => s + 1);
    } else {
      try {
        localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(newAnswers));
      } catch {
        // ignore
      }
      setShowFinale(true);
    }
  };

  const handleSkip = () => setLocation("/sign-up");

  if (showWelcome) {
    return (
      <AnimatePresence mode="wait">
        <WelcomeScreen key="welcome" onBegin={() => setShowWelcome(false)} onSignIn={() => setLocation("/sign-in")} />
      </AnimatePresence>
    );
  }

  return (
    <div className="min-h-screen text-white flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <SkyBackground sky={questionsSky} rotation={skyRotation} />
      <div className="fixed inset-0 pointer-events-none bg-black/25" />

      <div className="relative z-10 w-full max-w-2xl">
        <AnimatePresence mode="wait">
          {showFinale ? (
            <FinaleScreen
              key="finale"
              name={answers.name ?? ""}
              userType={answers.userType ?? "other"}
              onSignUp={() => setLocation("/sign-up")}
              onSignIn={() => setLocation("/sign-in")}
            />
          ) : (
            <motion.div
              key="questions"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.4 }}
            >
              {/* Header */}
              <div className="text-center mb-12">
                <div className="flex justify-center mb-6">
                  <PanoraaLogo size="xl" />
                </div>
                <p className="text-white/40 text-sm">Let's personalise your experience</p>
              </div>

              {/* Progress bar */}
              <div className="mb-10">
                <div className="flex items-center justify-between text-xs text-white/30 mb-2">
                  <span>
                    {nameStep
                      ? `Step 1 of ${TOTAL_STEPS}`
                      : `Question ${step + 2} of ${TOTAL_STEPS}`}
                  </span>
                  <button
                    onClick={handleSkip}
                    className="text-white/30 hover:text-white/60 transition-colors cursor-pointer"
                  >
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

              {/* Name step */}
              <AnimatePresence mode="wait">
                {nameStep ? (
                  <motion.div
                    key="name-step"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                  >
                    <div className="text-center mb-8">
                      <h2 className="font-['Space_Grotesk'] text-2xl md:text-3xl font-bold leading-tight mb-2">
                        What should we call you?
                      </h2>
                      <p className="text-sm text-white/40 leading-relaxed">
                        We'll personalise your Panoraa experience with your name.
                      </p>
                    </div>

                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30">
                        <User className="w-5 h-5" />
                      </div>
                      <input
                        ref={nameInputRef}
                        type="text"
                        value={nameValue}
                        onChange={(e) => setNameValue(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleNameNext()}
                        placeholder="Your name or nickname"
                        className="w-full pl-12 pr-4 py-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] text-white text-lg font-['Space_Grotesk'] placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 focus:bg-purple-500/5 transition-all"
                        autoComplete="given-name"
                        maxLength={50}
                      />
                    </div>
                  </motion.div>
                ) : (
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
                      {question.options.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => setSelected(opt.value)}
                          className={`group flex items-center gap-4 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                            selected === opt.value
                              ? "border-purple-500/60 bg-purple-500/10 shadow-[0_0_20px_-5px_rgba(168,85,247,0.3)]"
                              : "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/20"
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              selected === opt.value
                                ? "bg-purple-500/20 text-purple-300"
                                : "bg-white/5 text-white/40 group-hover:text-white/60"
                            }`}
                          >
                            {opt.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div
                              className={`font-semibold font-['Space_Grotesk'] text-sm transition-colors ${
                                selected === opt.value
                                  ? "text-white"
                                  : "text-white/70 group-hover:text-white"
                              }`}
                            >
                              {opt.label}
                            </div>
                            {opt.desc && (
                              <div className="text-xs text-white/30 mt-0.5 leading-snug">{opt.desc}</div>
                            )}
                          </div>
                          {selected === opt.value && (
                            <div className="ml-auto shrink-0 w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center">
                              <div className="w-2 h-2 rounded-full bg-white" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Next button */}
              <motion.div className="mt-8 flex justify-center" layout>
                {nameStep ? (
                  <button
                    onClick={handleNameNext}
                    disabled={!nameValue.trim()}
                    className={`flex items-center gap-3 px-8 py-4 rounded-full font-semibold text-base transition-all cursor-pointer ${
                      nameValue.trim()
                        ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-[0_0_25px_-5px_rgba(139,92,246,0.5)]"
                        : "bg-white/5 text-white/30 cursor-not-allowed"
                    }`}
                  >
                    Next
                    <ChevronRight className="w-5 h-5" />
                  </button>
                ) : (
                  <button
                    onClick={handleNext}
                    disabled={!selected}
                    className={`flex items-center gap-3 px-8 py-4 rounded-full font-semibold text-base transition-all cursor-pointer ${
                      selected
                        ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-[0_0_25px_-5px_rgba(139,92,246,0.5)]"
                        : "bg-white/5 text-white/30 cursor-not-allowed"
                    }`}
                  >
                    {isLast ? "See my sky" : "Next"}
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
