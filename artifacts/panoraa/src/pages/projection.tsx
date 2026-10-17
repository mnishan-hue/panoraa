import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Star, Plane, Zap, ArrowRight, Settings, CheckCircle2, Monitor, AlignCenter, Globe } from "lucide-react";
import { Link } from "wouter";

const STARS_DATA = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  top: `${(i * 43 + 11) % 100}%`,
  left: `${(i * 61 + 5) % 100}%`,
  w: `${(i % 3) + 1}px`,
  opacity: 0.1 + (i % 5) * 0.1,
  dur: `${2 + (i % 4)}s`,
}));

const SVG_STARS = Array.from({ length: 60 }, (_, i) => ({
  id: i,
  cx: (i * 167 + 13) % 1000,
  cy: (i * 251 + 37) % 1000,
  r: 0.5 + (i % 3) * 0.5,
  dur: `${2 + (i % 3)}s`,
}));

export default function Projection() {
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#080b14] text-white font-sans selection:bg-purple-500/30 overflow-x-hidden">
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes dash { to { stroke-dashoffset: 0; } }
        .animate-dash { animation: dash 10s linear infinite; }
      `}} />

      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "bg-[#080b14]/60 backdrop-blur-xl border-b border-white/10 py-4" : "bg-transparent py-6"}`}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center">
              <Star className="w-5 h-5 text-white fill-white" />
            </div>
            <span className="font-['Space_Grotesk'] font-bold text-xl tracking-tight">PANORAA</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-white/70">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <Link href="/features" className="hover:text-white transition-colors">Features</Link>
            <Link href="/projection" className="text-white hover:text-purple-400 transition-colors">Projection Mode</Link>
            <Link href="/dashboard" className="hover:text-white transition-colors">Live Map</Link>
          </nav>
          <Link href="/dashboard" className="hidden md:flex bg-white text-black px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-gray-200 transition-colors items-center gap-2">
            Launch App
          </Link>
        </div>
      </header>

      <main className="relative z-10">
        <section className="pt-40 pb-20 px-6 min-h-[70vh] flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            {STARS_DATA.map((s) => (
              <div key={s.id} className="absolute rounded-full bg-white animate-twinkle"
                style={{ top: s.top, left: s.left, width: s.w, height: s.w, opacity: s.opacity, animationDuration: s.dur }} />
            ))}
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="max-w-4xl mx-auto relative z-10">
            <h1 className="font-['Space_Grotesk'] text-6xl md:text-8xl font-bold tracking-tighter mb-6 leading-tight">
              Your Ceiling.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-500">A Living Sky.</span>
            </h1>
            <p className="text-lg md:text-xl text-white/60 mb-10 max-w-2xl mx-auto leading-relaxed">
              Panoraa's Projection Mode transforms any ceiling into a real-time sky map — beautifully rendered, pixel-perfect, and always live.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Link href="/sky" className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-8 py-4 rounded-full text-base font-semibold transition-all shadow-[0_0_30px_-5px_rgba(168,85,247,0.5)] flex items-center justify-center gap-2 group">
                Try Projection Mode
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              {['Works with any projector', 'Ultra-low latency', 'Auto-calibrated'].map((badge) => (
                <div key={badge} className="px-4 py-1.5 rounded-full bg-white/[0.02] border border-white/10 text-xs font-medium text-white/60 backdrop-blur-md transition-all hover:bg-white/[0.05] hover:text-white/80">{badge}</div>
              ))}
            </div>
          </motion.div>
        </section>

        <section className="py-12 px-6">
          <div className="max-w-[1200px] mx-auto relative">
            <div className="w-full h-[600px] md:h-[700px] bg-gradient-to-b from-[#030408] to-[#0a0f1e] rounded-[2.5rem] border-t border-white/20 border-x border-white/10 border-b border-white/5 overflow-hidden relative shadow-[0_0_80px_-20px_rgba(59,130,246,0.3)] flex flex-col justify-end">
              <div className="absolute top-6 right-6 z-20 flex items-center gap-2 bg-black/40 backdrop-blur-xl border border-white/10 px-3 py-1.5 rounded-full">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-xs font-bold tracking-widest text-red-500">LIVE</span>
              </div>

              <div className="absolute inset-0 flex items-center justify-center -top-32 md:-top-48" style={{ perspective: '1200px' }}>
                <div className="w-[120%] h-[120%] md:w-[150%] md:h-[150%] bg-[#050814] relative origin-bottom border border-white/5"
                  style={{ transform: 'rotateX(45deg)', boxShadow: 'inset 0 0 100px rgba(0,0,0,0.8), 0 0 50px rgba(168,85,247,0.2)' }}>
                  <div className="absolute inset-0 opacity-40" style={{ background: 'radial-gradient(ellipse at center, rgba(88,28,135,0.4), #050814)' }} />
                  <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at center, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '40px 40px', transform: 'scale(1.5)' }} />

                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
                    <defs>
                      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="5" result="blur" />
                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                      </filter>
                      <linearGradient id="flightPath" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
                        <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.8" />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="issPath" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity="0" />
                        <stop offset="50%" stopColor="#a855f7" stopOpacity="0.8" />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {SVG_STARS.map((s) => (
                      <circle key={s.id} cx={s.cx} cy={s.cy} r={s.r} fill="white"
                        className="animate-twinkle" style={{ animationDuration: s.dur }} />
                    ))}
                    <path d="M -100 800 Q 500 200 1100 400" fill="none" stroke="url(#issPath)" strokeWidth="3" strokeDasharray="20 20" className="animate-dash" style={{ filter: 'url(#glow)', strokeDashoffset: 400 }} />
                    <path d="M 100 900 Q 400 400 900 100" fill="none" stroke="url(#flightPath)" strokeWidth="2" style={{ filter: 'url(#glow)' }} />
                    <g transform="translate(450, 450)">
                      <rect x="0" y="-15" width="80" height="20" rx="4" fill="rgba(0,0,0,0.6)" stroke="rgba(59,130,246,0.5)" />
                      <text x="40" y="-2" fill="white" fontSize="10" fontFamily="monospace" textAnchor="middle">QATAR 777</text>
                    </g>
                    <g transform="translate(600, 320)">
                      <rect x="0" y="-15" width="80" height="20" rx="4" fill="rgba(0,0,0,0.6)" stroke="rgba(168,85,247,0.5)" />
                      <text x="40" y="-2" fill="white" fontSize="10" fontFamily="monospace" textAnchor="middle">ISS (ZARYA)</text>
                    </g>
                    <motion.circle r="4" fill="#3b82f6" style={{ filter: 'url(#glow)', offsetPath: 'path("M 100 900 Q 400 400 900 100")' } as React.CSSProperties}
                      animate={{ offsetDistance: ["0%", "100%"] } as never} transition={{ duration: 25, repeat: Infinity, ease: "linear" }} />
                    <motion.circle r="6" fill="#a855f7" style={{ filter: 'url(#glow)', offsetPath: 'path("M -100 800 Q 500 200 1100 400")' } as React.CSSProperties}
                      animate={{ offsetDistance: ["0%", "100%"] } as never} transition={{ duration: 18, repeat: Infinity, ease: "linear" }} />
                  </svg>
                </div>
              </div>

              <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-black via-black/80 to-transparent z-10 flex items-end justify-center pb-8">
                <div className="w-[60%] h-2 bg-white/5 rounded-full blur-[2px]" />
              </div>

              <div className="absolute bottom-8 left-8 z-20 bg-black/40 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 shadow-[0_8px_32px_0_rgba(0,0,0,0.8)] max-w-sm">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                    <Plane className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <div className="text-xs text-white/50 mb-1">NOW PROJECTING</div>
                    <div className="text-sm font-bold text-white mb-1">Emirates EK203</div>
                    <div className="text-xs text-blue-300 font-mono">FL330 • 940 km/h • DXB → JFK</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-24 px-6 relative">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Globe, color: "blue", title: "Real-Time Sky Data", desc: "Live aircraft, ISS, and satellite positions updated every second." },
              { icon: AlignCenter, color: "purple", title: "Auto-Calibration", desc: "Panoraa adapts to your ceiling shape and size automatically." },
              { icon: Zap, color: "pink", title: "Multi-Object Tracking", desc: "See multiple aircraft, satellites, and the ISS simultaneously projected." },
            ].map((card) => (
              <div key={card.title} className="bg-white/[0.02] border border-white/[0.05] rounded-3xl p-8 backdrop-blur-sm hover:bg-white/[0.04] transition-colors">
                <div className={`w-12 h-12 rounded-2xl bg-${card.color}-500/10 text-${card.color}-400 flex items-center justify-center mb-6 shadow-[0_0_20px_-5px_rgba(59,130,246,0.4)]`}>
                  <card.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold font-['Space_Grotesk'] text-white mb-3">{card.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="py-12 px-6 border-y border-white/5 bg-[#0a0f1e]/50">
          <div className="max-w-7xl mx-auto text-center">
            <h3 className="text-sm font-bold tracking-widest text-white/40 uppercase mb-8">Works With Your Setup</h3>
            <div className="flex flex-wrap justify-center items-center gap-6 mb-6">
              {['BenQ', 'Epson', 'LG', 'Optoma', 'Xiaomi Mi'].map((brand) => (
                <div key={brand} className="flex items-center gap-2 px-6 py-3 rounded-full bg-white/5 border border-white/10 text-white/70 font-medium">
                  <Monitor className="w-4 h-4 opacity-50" /> {brand}
                </div>
              ))}
            </div>
            <p className="text-sm text-white/40">Any HDMI-enabled projector works. Just connect and point up.</p>
          </div>
        </section>

        <section className="py-32 px-6 relative">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold mb-12">Ready in 3 Steps.</h2>
              <div className="space-y-8">
                {[
                  { num: 1, title: "Connect your projector", desc: "Use HDMI or cast wirelessly from your device." },
                  { num: 2, title: "Aim at your ceiling", desc: "Point it at any angle. Panoraa auto-calibrates the view." },
                  { num: 3, title: "Launch Panoraa", desc: "Projection starts instantly with live telemetry." },
                ].map((step) => (
                  <div key={step.num} className="flex gap-6">
                    <div className="w-12 h-12 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-400 flex items-center justify-center font-bold text-lg shrink-0 shadow-[0_0_15px_-3px_rgba(168,85,247,0.4)]">{step.num}</div>
                    <div>
                      <h4 className="text-xl font-bold text-white mb-2">{step.title}</h4>
                      <p className="text-white/50">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="bg-[#0b1021] border border-white/10 rounded-[2rem] p-8 shadow-2xl relative z-10 max-w-md mx-auto" style={{ transform: 'rotate(2deg)' }}>
                <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <Settings className="w-5 h-5 text-white/50" />
                    <span className="font-bold text-white">Projection Settings</span>
                  </div>
                  <div className="w-10 h-6 bg-blue-500 rounded-full flex items-center p-1">
                    <div className="w-4 h-4 bg-white rounded-full translate-x-4 shadow-sm" />
                  </div>
                </div>
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between text-sm mb-3"><span className="text-white/70">Brightness</span><span className="text-white">85%</span></div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden"><div className="h-full bg-blue-500 w-[85%]" /></div>
                  </div>
                  <div>
                    <span className="text-sm text-white/70 block mb-3">Display Objects</span>
                    <div className="grid grid-cols-2 gap-3">
                      {['Aircraft', 'Satellites', 'ISS', 'Constellations'].map((obj) => (
                        <div key={obj} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5">
                          <span className="text-sm text-white">{obj}</span>
                          <CheckCircle2 className="w-4 h-4 text-blue-400" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <div className="flex-1 p-4 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center text-center">
                      <span className="text-xs text-white/50 mb-1">Angle</span>
                      <span className="text-lg font-mono font-bold text-white">72°</span>
                    </div>
                    <div className="flex-1 p-4 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center text-center">
                      <span className="text-xs text-white/50 mb-1">Calibration</span>
                      <span className="text-sm font-bold text-green-400 flex items-center gap-1 mt-1"><CheckCircle2 className="w-3 h-3"/> Auto</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-r from-blue-600/20 to-purple-600/20 blur-[100px] -z-10 rounded-full" />
            </div>
          </div>
        </section>

        <section className="py-20 px-6">
          <div className="max-w-5xl mx-auto bg-gradient-to-br from-purple-900/60 to-[#080b14] border border-purple-500/20 rounded-[3rem] p-12 md:p-20 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(168,85,247,0.2),_transparent_50%)]" />
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold mb-6 text-white relative z-10">Transform Your Ceiling Tonight.</h2>
            <Link href="/sky" className="bg-white text-black px-8 py-4 rounded-full text-lg font-bold hover:bg-gray-200 transition-all shadow-[0_0_30px_-5px_rgba(255,255,255,0.3)] relative z-10 inline-flex items-center justify-center gap-2 mx-auto mb-6 mt-10">
              Launch Projection Mode
            </Link>
            <p className="text-sm text-white/50 relative z-10">Free to try. No hardware required for preview mode.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
