import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import {
  Plane, Satellite, Eye, Bell, Radio, Shield,
  ArrowRight, ChevronDown, ChevronUp, Zap, Star,
} from "lucide-react";
import { Link } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import { PanoraaLogo } from "@/components/PanoraaLogo";
import IssPassAlert from "@/components/IssPassAlert";
import {
  NAV_LINKS, HERO, STATIC_STATS, FEATURES, FEATURES_SECTION,
  HOW_IT_WORKS_SECTION, STEPS, PRICING_SECTION, PLANS,
  FAQ_SECTION, FAQS, CTA_SECTION, FOOTER,
} from "@/data/homeContent";

const FEATURE_ICONS = {
  aircraft: Plane,
  satellite: Satellite,
  projection: Eye,
  alerts: Bell,
  enrichment: Radio,
  anywhere: Shield,
} as const;

const STARS_BG = Array.from({ length: 90 }, (_, i) => ({
  id: i,
  top: `${(i * 37 + 13) % 100}%`,
  left: `${(i * 53 + 7) % 100}%`,
  size: (i % 3) + 1,
  opacity: 0.04 + (i % 6) * 0.07,
  dur: 3 + (i % 5),
}));

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function useStats() {
  const [stats, setStats] = useState<{ users: number; activeSubs: number } | null>(null);
  useEffect(() => {
    fetch(`${BASE}/api/stats`)
      .then((r) => r.ok ? r.json() : null)
      .then((d) => d && setStats(d))
      .catch(() => {});
  }, []);
  return stats;
}

function UserNav() {
  const { user } = useUser();
  const { signOut } = useClerk();
  return (
    <div className="flex items-center gap-3">
      {user?.imageUrl && (
        <img src={user.imageUrl} alt={user.firstName ?? ""} className="w-8 h-8 rounded-full border border-white/20 hidden sm:block" />
      )}
      <Link href="/dashboard">
        <button className="text-sm text-white/70 hover:text-white border border-white/10 px-3 py-1.5 rounded-full hover:bg-white/5 transition-colors cursor-pointer">
          Open App
        </button>
      </Link>
      <button
        onClick={() => signOut()}
        className="text-xs text-white/40 hover:text-white/70 transition-colors cursor-pointer hidden sm:block"
      >
        Sign out
      </button>
    </div>
  );
}

function FaqItem({ q, a, open, toggle }: { q: string; a: string; open: boolean; toggle: () => void }) {
  return (
    <div className={`border rounded-2xl transition-colors overflow-hidden ${open ? "border-purple-500/30 bg-purple-500/5" : "border-white/8 bg-white/[0.02]"}`}>
      <button
        onClick={toggle}
        className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer"
      >
        <span className={`font-['Space_Grotesk'] font-semibold text-sm md:text-base transition-colors ${open ? "text-white" : "text-white/70"}`}>{q}</span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-purple-400 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-white/30 shrink-0" />
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <p className="px-6 pb-5 text-sm text-white/50 leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PricingCard({
  plan, isYearly,
}: {
  plan: typeof PLANS[number]; isYearly: boolean;
}) {
  const price = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
  const period = plan.id === "free" ? plan.period : isYearly ? "/year" : "/month";
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`relative rounded-2xl border p-7 flex flex-col ${
        plan.highlight
          ? "border-purple-500/50 bg-gradient-to-b from-purple-500/10 to-transparent"
          : "border-white/10 bg-white/[0.03]"
      }`}
    >
      {plan.badge && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-[11px] font-semibold whitespace-nowrap">
          {plan.badge}
        </div>
      )}
      <div className="mb-5">
        <p className="text-sm font-medium text-white/50 mb-1">{plan.name}</p>
        <div className="flex items-end gap-1">
          <span className="text-4xl font-bold font-['Space_Grotesk'] text-white">{price}</span>
          <span className="text-white/40 text-sm mb-1">{period}</span>
        </div>
      </div>
      <ul className="space-y-2.5 flex-1 mb-7">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-sm text-white/70">
            <Star className="w-3.5 h-3.5 text-purple-400 mt-0.5 shrink-0" />
            {f}
          </li>
        ))}
      </ul>
      <Link href={plan.ctaHref}>
        <button
          className={`w-full py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            plan.highlight
              ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-[0_0_20px_-5px_rgba(139,92,246,0.4)]"
              : "bg-white/5 hover:bg-white/10 border border-white/10 text-white"
          }`}
        >
          {plan.ctaLabel}
        </button>
      </Link>
    </motion.div>
  );
}

export default function Home() {
  const { isSignedIn } = useUser();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isYearly, setIsYearly] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const heroRef = useRef<HTMLDivElement>(null);
  const stats = useStats();

  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  useEffect(() => {
    const h = () => setIsScrolled(window.scrollY > 40);
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);

  const liveStats = stats
    ? [
        { value: `${stats.users}+`, label: "Explorers signed up", color: "text-blue-400" },
        ...STATIC_STATS.slice(1),
      ]
    : STATIC_STATS;

  return (
    <div className="min-h-screen bg-[#060912] text-white overflow-x-hidden selection:bg-purple-500/30">

      {/* ISS Pass alert — fixed bottom-right floating widget */}
      <div className="fixed bottom-6 right-4 z-40 w-[min(calc(100vw-32px),420px)]">
        <IssPassAlert />
      </div>

      {/* Star field */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {STARS_BG.map((s) => (
          <div
            key={s.id}
            className="absolute rounded-full bg-white"
            style={{
              top: s.top, left: s.left,
              width: s.size, height: s.size,
              opacity: s.opacity,
              animation: `twinkle ${s.dur}s ease-in-out infinite alternate`,
            }}
          />
        ))}
        <div className="absolute top-[-15%] left-[-10%] w-[50%] h-[50%] bg-blue-700/15 blur-[140px] rounded-full" />
        <div className="absolute top-[10%] right-[-15%] w-[40%] h-[60%] bg-purple-700/15 blur-[160px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[15%] w-[50%] h-[30%] bg-indigo-800/10 blur-[120px] rounded-full" />
      </div>

      {/* ── NAV ── */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? "bg-[#060912]/85 backdrop-blur-xl border-b border-white/5 py-3" : "bg-transparent py-5"
      }`}>
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
          <PanoraaLogo size="md" />
          <nav className="hidden md:flex items-center gap-7 text-sm text-white/50">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-white transition-colors">{l.label}</a>
            ))}
          </nav>
          {isSignedIn ? (
            <UserNav />
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/sign-in">
                <button className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer">Sign in</button>
              </Link>
              <Link href="/sign-up">
                <button className="text-sm bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2 rounded-full transition-all cursor-pointer">
                  Get started
                </button>
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* ── HERO ── */}
      <section ref={heroRef} className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-24 pb-16">
        <motion.div style={{ y: heroY, opacity: heroOpacity }} className="relative z-10 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 text-xs text-white/50 mb-8"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {HERO.badge}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="font-['Space_Grotesk'] text-5xl md:text-7xl font-bold leading-[1.08] tracking-tight mb-6"
          >
            {HERO.heading.part1}
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              {HERO.heading.accent}
            </span>
            <br />
            {HERO.heading.part2.replace("\n", "")}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="text-lg md:text-xl text-white/50 max-w-2xl mx-auto leading-relaxed mb-10"
          >
            {HERO.subtext}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <Link href={HERO.cta1Href}>
              <button className="flex items-center gap-2.5 px-7 py-4 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold text-base transition-all shadow-[0_0_30px_-8px_rgba(139,92,246,0.6)] hover:shadow-[0_0_40px_-6px_rgba(139,92,246,0.7)] cursor-pointer">
                {HERO.cta1Label}
                <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
            <Link href={HERO.cta2Href}>
              <button className="flex items-center gap-2.5 px-7 py-4 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white font-medium text-base transition-all cursor-pointer">
                <Eye className="w-4 h-4" />
                {HERO.cta2Label}
              </button>
            </Link>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-xs text-white/25 mt-5"
          >
            {HERO.footnote}
          </motion.p>
        </motion.div>

        {/* App preview mock */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.5, ease: "easeOut" }}
          className="relative z-10 mt-20 w-full max-w-3xl mx-auto"
        >
          <div className="relative rounded-2xl border border-white/10 bg-[#0a0f1e]/80 backdrop-blur overflow-hidden shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-white/[0.02]">
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/60" />
              <div className="flex-1 mx-3 h-5 bg-white/5 rounded-full flex items-center px-3">
                <span className="text-xs text-white/20">panoraa.app/sky</span>
              </div>
            </div>
            <div className="relative h-64 bg-[#060912] overflow-hidden">
              {Array.from({ length: 30 }, (_, i) => (
                <div key={i} className="absolute rounded-full bg-white"
                  style={{
                    top: `${(i * 41 + 7) % 100}%`, left: `${(i * 67 + 11) % 100}%`,
                    width: (i % 2) + 1, height: (i % 2) + 1,
                    opacity: 0.1 + (i % 4) * 0.1,
                  }} />
              ))}
              {[
                { top: "30%", left: "20%", label: "AI-302", colorClass: "bg-blue-400", trailColor: "#60a5fa", dir: 1 },
                { top: "55%", left: "60%", label: "6E-741", colorClass: "bg-emerald-400", trailColor: "#34d399", dir: -1 },
                { top: "20%", left: "75%", label: "9W-515", colorClass: "bg-amber-400", trailColor: "#fbbf24", dir: 1 },
              ].map(({ top, left, label, colorClass, trailColor, dir }) => (
                <div key={label} className="absolute" style={{ top, left }}>
                  <div className="absolute top-1/2 -translate-y-1/2"
                    style={{
                      right: dir > 0 ? "100%" : "auto", left: dir < 0 ? "100%" : "auto",
                      width: 32, height: 2,
                      background: dir > 0 ? `linear-gradient(to left, ${trailColor}cc, transparent)` : `linear-gradient(to right, ${trailColor}cc, transparent)`,
                      borderRadius: 2,
                    }} />
                  <div className={`w-2.5 h-2.5 rounded-full ${colorClass} shadow-[0_0_8px_currentColor] animate-pulse relative z-10`} />
                  <div className="absolute top-3 left-3 text-[10px] font-mono text-white/60 whitespace-nowrap">{label}</div>
                </div>
              ))}
              <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 100 100" preserveAspectRatio="none">
                <ellipse cx="50" cy="50" rx="45" ry="25" fill="none" stroke="rgb(139,92,246)" strokeWidth="0.3" strokeDasharray="2 1" />
              </svg>
              <div className="absolute bottom-3 left-3 text-[10px] font-mono text-white/30 space-y-0.5">
                <div>LAT 19.09° · LON 72.87°</div>
                <div>RADIUS 50km · 12 AIRCRAFT</div>
              </div>
              <div className="absolute top-3 right-3 flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </div>
            </div>
          </div>
          <div className="absolute inset-x-10 -bottom-6 h-10 bg-purple-600/20 blur-xl rounded-full" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/20"
        >
          <ChevronDown className="w-5 h-5 animate-bounce" />
        </motion.div>
      </section>

      {/* ── STATS STRIP ── */}
      <section className="relative z-10 py-14 px-6 border-y border-white/5 bg-white/[0.015]">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {liveStats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
              className="text-center"
            >
              <div className={`font-['Space_Grotesk'] text-4xl font-black mb-1 ${stat.color}`}>
                {stat.value}
              </div>
              <div className="text-xs text-white/35 uppercase tracking-wide">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="relative z-10 py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-xs font-semibold tracking-widest text-purple-400/70 uppercase mb-3">{HOW_IT_WORKS_SECTION.eyebrow}</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold">{HOW_IT_WORKS_SECTION.heading}</h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`relative rounded-2xl border p-7 ${s.bgClass}`}
              >
                <div className={`font-['Space_Grotesk'] text-5xl font-black mb-4 opacity-30 ${s.colorClass}`}>{s.n}</div>
                <h3 className="font-['Space_Grotesk'] text-lg font-bold mb-2">{s.title}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="relative z-10 py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-xs font-semibold tracking-widest text-blue-400/70 uppercase mb-3">{FEATURES_SECTION.eyebrow}</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold">{FEATURES_SECTION.heading}</h2>
            <p className="text-white/40 mt-4 max-w-xl mx-auto text-base">{FEATURES_SECTION.subtext}</p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => {
              const Icon = FEATURE_ICONS[f.id as keyof typeof FEATURE_ICONS];
              return (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  className={`rounded-2xl border ${f.borderClass} bg-gradient-to-b ${f.gradientClass} p-6 hover:scale-[1.02] transition-transform duration-200`}
                >
                  <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center mb-4 ${f.accentClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-['Space_Grotesk'] font-bold text-base mb-2">{f.title}</h3>
                  <p className="text-sm text-white/50 leading-relaxed">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" className="relative z-10 py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <p className="text-xs font-semibold tracking-widest text-cyan-400/70 uppercase mb-3">{PRICING_SECTION.eyebrow}</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold">{PRICING_SECTION.heading}</h2>
            <p className="text-white/40 mt-4 text-base">{PRICING_SECTION.subtext}</p>
          </motion.div>

          {/* Billing toggle */}
          <div className="flex items-center justify-center gap-3 mb-10">
            <button
              onClick={() => setIsYearly(false)}
              className={`text-sm font-medium px-4 py-1.5 rounded-full transition-colors cursor-pointer ${!isYearly ? "bg-white/10 text-white" : "text-white/40 hover:text-white/60"}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setIsYearly(true)}
              className={`text-sm font-medium px-4 py-1.5 rounded-full transition-colors cursor-pointer ${isYearly ? "bg-white/10 text-white" : "text-white/40 hover:text-white/60"}`}
            >
              Yearly
              <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold">
                {PRICING_SECTION.annualSavingLabel}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            {PLANS.map((plan) => (
              <PricingCard key={plan.id} plan={plan} isYearly={isYearly} />
            ))}
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center text-xs text-white/25 mt-8"
          >
            {PRICING_SECTION.footnote}
          </motion.p>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="relative z-10 py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <p className="text-xs font-semibold tracking-widest text-amber-400/70 uppercase mb-3">{FAQ_SECTION.eyebrow}</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold">{FAQ_SECTION.heading}</h2>
          </motion.div>
          <div className="space-y-3">
            {FAQS.map((faq, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
              >
                <FaqItem
                  q={faq.q}
                  a={faq.a}
                  open={openFaq === i}
                  toggle={() => setOpenFaq(openFaq === i ? null : i)}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="relative z-10 py-28 px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center mx-auto mb-8 shadow-[0_0_30px_rgba(139,92,246,0.4)]">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold mb-5">{CTA_SECTION.heading}</h2>
          <p className="text-white/50 text-lg mb-10 leading-relaxed">{CTA_SECTION.subtext}</p>
          <Link href={CTA_SECTION.ctaHref}>
            <button className="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold text-lg transition-all shadow-[0_0_30px_-8px_rgba(139,92,246,0.6)] cursor-pointer">
              {CTA_SECTION.ctaLabel}
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <p className="text-xs text-white/20 mt-4">{CTA_SECTION.footnote}</p>
        </motion.div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="relative z-10 border-t border-white/5 pt-16 pb-10 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
            {/* Brand column */}
            <div className="md:col-span-1">
              <PanoraaLogo size="sm" />
              <p className="text-xs text-white/30 mt-3 leading-relaxed max-w-[200px]">{FOOTER.tagline}</p>
            </div>
            {/* Link columns */}
            {FOOTER.columns.map((col) => (
              <div key={col.heading}>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/30 mb-4">{col.heading}</p>
                <ul className="space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {l.href.startsWith("/") ? (
                        <Link href={l.href}>
                          <span className="text-sm text-white/50 hover:text-white transition-colors cursor-pointer">{l.label}</span>
                        </Link>
                      ) : (
                        <a href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer"
                          className="text-sm text-white/50 hover:text-white transition-colors">
                          {l.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-white/5 pt-6 text-center text-xs text-white/15">
            {FOOTER.copyright}
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes twinkle {
          from { opacity: var(--tw-opacity, 0.05); }
          to { opacity: calc(var(--tw-opacity, 0.05) * 3.5); }
        }
      `}</style>
    </div>
  );
}
