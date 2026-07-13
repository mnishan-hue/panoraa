import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plane, Satellite, Globe, Zap, ArrowRight, CheckCircle2, XCircle, Star, Rocket, Bell, Shield } from "lucide-react";
import { Link } from "wouter";

const STARS_DATA = Array.from({ length: 50 }, (_, i) => ({
  id: i,
  top: `${(i * 41 + 17) % 100}%`,
  left: `${(i * 59 + 3) % 100}%`,
  w: `${(i % 3) + 1}px`,
  opacity: 0.1 + (i % 5) * 0.1,
  dur: `${3 + (i % 5)}s`,
}));

export default function Features() {
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#080b14] text-white font-sans selection:bg-purple-500/30 overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[10%] left-[-20%] w-[60%] h-[40%] bg-purple-900/10 blur-[150px] rounded-full" />
        {STARS_DATA.map((s) => (
          <div key={s.id} className="absolute rounded-full bg-white animate-twinkle"
            style={{ top: s.top, left: s.left, width: s.w, height: s.w, opacity: s.opacity, animationDuration: s.dur }} />
        ))}
      </div>

      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "bg-[#080b14]/80 backdrop-blur-xl border-b border-white/5 py-4" : "bg-transparent py-6"}`}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center">
              <Star className="w-5 h-5 text-white fill-white" />
            </div>
            <span className="font-['Space_Grotesk'] font-bold text-xl tracking-tight">PANORAA</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-white/70">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <Link href="/features" className="text-white hover:text-purple-400 transition-colors">Features</Link>
            <Link href="/projection" className="hover:text-white transition-colors">Projection</Link>
            <Link href="/dashboard" className="hover:text-white transition-colors">Live Map</Link>
          </nav>
          <Link href="/dashboard" className="hidden md:flex bg-white text-black px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-gray-200 transition-colors items-center gap-2">
            Launch App <Rocket className="w-4 h-4" />
          </Link>
        </div>
      </header>

      <main className="relative z-10 pt-32 pb-20">
        <section className="px-6 py-20 text-center">
          <div className="max-w-4xl mx-auto">
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="font-['Space_Grotesk'] text-5xl md:text-7xl font-bold tracking-tighter mb-6">
              Everything You Need <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">to See the Sky.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto mb-10">
              Powerful tools designed for aviation enthusiasts, stargazers, and everyone who looks up.
            </motion.p>
          </div>
        </section>

        <section className="px-6 py-10">
          <div className="max-w-7xl mx-auto space-y-32">

            {/* Aircraft tracking */}
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div className="order-2 lg:order-1">
                <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-6 shadow-[0_0_30px_-5px_rgba(59,130,246,0.3)]">
                  <Plane className="w-8 h-8" />
                </div>
                <h2 className="font-['Space_Grotesk'] text-4xl font-bold mb-4 text-white">Global Aircraft Tracking</h2>
                <p className="text-lg text-white/60 mb-8 leading-relaxed">
                  Powered by the global ADS-B Exchange network. See live altitude, heading, speed, squawk codes, aircraft type, and origin–destination routes for every flight in your radius.
                </p>
                <Link href="/dashboard" className="inline-flex items-center gap-2 text-blue-400 font-bold hover:text-blue-300 transition-colors">
                  Try Aircraft Tracking <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
              <div className="order-1 lg:order-2">
                <div className="aspect-square md:aspect-video rounded-3xl bg-gradient-to-br from-blue-900/40 to-transparent border border-white/10 p-6 relative flex items-center justify-center">
                  <div className="w-full h-full relative rounded-2xl overflow-hidden bg-[#080b14]/50 border border-blue-500/20 flex items-center justify-center">
                    <div className="text-center">
                      <Plane className="w-12 h-12 text-blue-400/60 mx-auto mb-4" />
                      <div className="text-blue-400/60 text-sm font-['Space_Grotesk']">Live ADS-B feed</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ISS & Satellite */}
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <div className="aspect-square md:aspect-video rounded-3xl bg-gradient-to-bl from-purple-900/40 to-transparent border border-white/10 p-6 relative flex items-center justify-center">
                  <div className="w-full h-full relative rounded-2xl overflow-hidden bg-[#080b14]/50 border border-purple-500/20 flex items-center justify-center">
                    <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at center, rgba(168,85,247,0.1) 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
                    <div className="relative">
                      <Satellite className="w-12 h-12 text-purple-400 mx-auto" />
                      <div className="w-32 h-32 border-2 border-dashed border-purple-500/30 rounded-full animate-[spin_10s_linear_infinite] absolute -top-16 -left-16" />
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <div className="w-16 h-16 rounded-2xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-6 shadow-[0_0_30px_-5px_rgba(168,85,247,0.3)]">
                  <Satellite className="w-8 h-8" />
                </div>
                <h2 className="font-['Space_Grotesk'] text-4xl font-bold mb-4 text-white">ISS & Satellite Tracking</h2>
                <p className="text-lg text-white/60 mb-8 leading-relaxed">
                  Never miss an ISS pass again. Real orbital calculations using CelesTrak TLE data. Track the International Space Station, Starlink constellations, and hundreds of other satellites with real-time pass predictions.
                </p>
                <Link href="/dashboard" className="inline-flex items-center gap-2 text-purple-400 font-bold hover:text-purple-300 transition-colors">
                  Try ISS Tracking <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            </div>

            {/* Projection Mode */}
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div className="order-2 lg:order-1">
                <div className="w-16 h-16 rounded-2xl bg-yellow-500/10 text-yellow-400 flex items-center justify-center mb-6 shadow-[0_0_30px_-5px_rgba(234,179,8,0.3)]">
                  <Zap className="w-8 h-8" />
                </div>
                <h2 className="font-['Space_Grotesk'] text-4xl font-bold mb-4 text-white">Ceiling Projection Mode</h2>
                <p className="text-lg text-white/60 mb-8 leading-relaxed">
                  Cast the live sky map directly to your projector. Mirror, rotate, adjust brightness, and customise radius — everything you need to create an immersive living observatory on your ceiling.
                </p>
                <Link href="/projection" className="inline-flex items-center gap-2 text-yellow-400 font-bold hover:text-yellow-300 transition-colors">
                  Explore Projection <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
              <div className="order-1 lg:order-2">
                <div className="aspect-square md:aspect-video rounded-3xl bg-gradient-to-br from-yellow-900/20 to-transparent border border-white/10 p-6 relative flex items-center justify-center">
                  <div className="w-full h-full relative rounded-2xl overflow-hidden bg-[#080b14]/80 border border-yellow-500/20 flex items-center justify-center">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-3/4 bg-blue-500/20 blur-[60px] rounded-full" />
                    <div className="relative text-center">
                      <Zap className="w-12 h-12 text-yellow-400/60 mx-auto mb-4" />
                      <div className="text-yellow-400/60 text-sm font-['Space_Grotesk']">First hour free</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Emergency alerts */}
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <div className="aspect-square md:aspect-video rounded-3xl bg-gradient-to-br from-red-900/20 to-transparent border border-white/10 p-6 relative flex items-center justify-center">
                  <div className="w-full h-full relative rounded-2xl overflow-hidden bg-[#080b14]/80 border border-red-500/20 flex flex-col gap-3 justify-center p-6">
                    {[
                      { code: "7700", label: "GENERAL EMERGENCY", color: "text-red-400 border-red-500/30 bg-red-500/10" },
                      { code: "7600", label: "RADIO FAILURE", color: "text-amber-400 border-amber-500/30 bg-amber-500/10" },
                      { code: "7500", label: "HIJACK", color: "text-red-400 border-red-500/30 bg-red-500/10" },
                    ].map((sq) => (
                      <div key={sq.code} className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-xs font-bold ${sq.color}`}>
                        <span className="font-mono text-base">{sq.code}</span>
                        <span>{sq.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <div className="w-16 h-16 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center mb-6">
                  <Bell className="w-8 h-8" />
                </div>
                <h2 className="font-['Space_Grotesk'] text-4xl font-bold mb-4 text-white">Emergency Squawk Detection</h2>
                <p className="text-lg text-white/60 mb-8 leading-relaxed">
                  Panoraa automatically detects and highlights aircraft broadcasting emergency squawk codes — 7700 (general emergency), 7600 (radio failure), and 7500 (hijack) — as a prominent banner on your map.
                </p>
                <Link href="/dashboard" className="inline-flex items-center gap-2 text-red-400 font-bold hover:text-red-300 transition-colors">
                  Open Live Map <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Comparison table */}
        <section className="py-24 px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-['Space_Grotesk'] text-3xl font-bold mb-12 text-center">How We Compare</h2>
            <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="p-6 text-white/50 font-medium">Feature</th>
                    <th className="p-6 text-white font-bold bg-blue-500/10">Panoraa</th>
                    <th className="p-6 text-white/50 font-medium">Generic Apps</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {[
                    ["Live Aircraft Tracking", true, true],
                    ["Real-time ISS Position", true, true],
                    ["Starlink Constellation View", true, false],
                    ["Ceiling Projection Mode", true, false],
                    ["Emergency Squawk Detection", true, false],
                    ["Aircraft Photos & Route Data", true, false],
                    ["No Ads / Popups", true, false],
                  ].map(([feature, panoraa, generic], i) => (
                    <tr key={i}>
                      <td className="p-6 text-white/80">{feature as string}</td>
                      <td className="p-6 bg-blue-500/5">
                        {panoraa ? <CheckCircle2 className="w-5 h-5 text-blue-400" /> : <XCircle className="w-5 h-5 text-red-500/50" />}
                      </td>
                      <td className="p-6">
                        {generic ? <CheckCircle2 className="w-5 h-5 text-white/30" /> : <XCircle className="w-5 h-5 text-red-500/50" />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Data sources transparency */}
        <section className="py-16 px-6 border-y border-white/5 bg-[#080b14]/50">
          <div className="max-w-5xl mx-auto text-center">
            <h2 className="font-['Space_Grotesk'] text-2xl font-bold mb-3">Powered by Real Data</h2>
            <p className="text-white/40 text-sm mb-8">All sources are publicly accessible. No faked or simulated data.</p>
            <div className="flex flex-wrap justify-center gap-4">
              {[
                { label: "ADS-B Exchange", desc: "Aircraft positions", color: "blue" },
                { label: "CelesTrak", desc: "Satellite TLEs", color: "purple" },
                { label: "adsbdb.com", desc: "Flight route data", color: "green" },
                { label: "planespotters.net", desc: "Aircraft photos", color: "yellow" },
                { label: "OpenStreetMap", desc: "Geocoding", color: "pink" },
              ].map((src) => (
                <div key={src.label} className="px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.08] text-sm">
                  <div className="font-semibold text-white">{src.label}</div>
                  <div className="text-white/40 text-xs mt-0.5">{src.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-14 h-14 rounded-2xl bg-purple-500/10 flex items-center justify-center mx-auto mb-6">
              <Shield className="w-7 h-7 text-purple-400" />
            </div>
            <h2 className="font-['Space_Grotesk'] text-4xl font-bold mb-4 text-white">Start with 1 hour free</h2>
            <p className="text-white/50 mb-8">No credit card. Full Projection Mode access for your first hour.</p>
            <Link href="/sign-up" className="inline-block bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-10 py-5 rounded-full text-lg font-bold transition-all shadow-[0_0_40px_-10px_rgba(139,92,246,0.6)]">
              Get Started Free
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
