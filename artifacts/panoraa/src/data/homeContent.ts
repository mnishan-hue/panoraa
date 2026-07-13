export const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

export const HERO = {
  badge: "Live aircraft data · ISS tracking · Projection mode",
  heading: { part1: "Look up. ", accent: "Know exactly", part2: "\nwhat you see." },
  subtext:
    "Turn your ceiling into a live sky. Every aircraft and satellite above you — identified, tracked, and projected in real time. One free hour, no card required.",
  cta1Label: "Start Free — 1 Hour",
  cta1Href: "/sign-up",
  cta2Label: "Open Sky View",
  cta2Href: "/dashboard",
  footnote: "No credit card · 1 hour free · Then ₹249/mo or ₹2000/yr",
};

export const STATIC_STATS = [
  { value: "3 sec", label: "Live refresh interval", color: "text-blue-400" },
  { value: "60+", label: "Aircraft per sky scan", color: "text-emerald-400" },
  { value: "500+", label: "Satellites in catalogue", color: "text-purple-400" },
  { value: "100%", label: "Real ADS-B data", color: "text-amber-400" },
];

export const FEATURES = [
  {
    id: "aircraft",
    accentClass: "text-blue-400",
    borderClass: "border-blue-500/20",
    gradientClass: "from-blue-500/20 to-blue-600/5",
    title: "Live Aircraft Tracking",
    desc: "Every aircraft above you — registration, route, altitude, speed — updated every 3 seconds from real ADS-B data.",
  },
  {
    id: "satellite",
    accentClass: "text-purple-400",
    borderClass: "border-purple-500/20",
    gradientClass: "from-purple-500/20 to-purple-600/5",
    title: "ISS & Satellite Passes",
    desc: "Know exactly when the ISS will cross your sky. Get precise pass times, peak elevation, and direction — days in advance.",
  },
  {
    id: "projection",
    accentClass: "text-cyan-400",
    borderClass: "border-cyan-500/20",
    gradientClass: "from-cyan-500/20 to-cyan-600/5",
    title: "Projection Mode",
    desc: "Point your projector at the ceiling and watch live aircraft and satellites fly across it in real time. A sky you can touch.",
  },
  {
    id: "alerts",
    accentClass: "text-red-400",
    borderClass: "border-red-500/20",
    gradientClass: "from-red-500/20 to-red-600/5",
    title: "Emergency Squawk Alerts",
    desc: "Instant alerts when any aircraft nearby squawks 7700 (emergency), 7600 (radio failure), or 7500 (hijack). Real-time, always on.",
  },
  {
    id: "enrichment",
    accentClass: "text-amber-400",
    borderClass: "border-amber-500/20",
    gradientClass: "from-amber-500/20 to-amber-600/5",
    title: "Aircraft Enrichment",
    desc: "Tap any blip to see the airline name, flight number, aircraft type, real photo, registration, and full route.",
  },
  {
    id: "anywhere",
    accentClass: "text-emerald-400",
    borderClass: "border-emerald-500/20",
    gradientClass: "from-emerald-500/20 to-emerald-600/5",
    title: "Works Anywhere",
    desc: "Auto-detects your location or search any city worldwide. Fully responsive — desktop, phone, and projector-ready.",
  },
];

export const HOW_IT_WORKS_SECTION = {
  eyebrow: "How it works",
  heading: "Up and running in 30 seconds",
};

export const STEPS = [
  {
    n: "01",
    title: "Create a free account",
    desc: "Sign up in seconds with Google. No credit card needed. You get 1 full hour of Projection Mode free, immediately.",
    colorClass: "text-blue-400",
    bgClass: "bg-blue-500/10 border-blue-500/20",
  },
  {
    n: "02",
    title: "Set your location",
    desc: "Panoraa auto-detects your position or lets you search any city. All tracking is anchored to your exact coordinates.",
    colorClass: "text-purple-400",
    bgClass: "bg-purple-500/10 border-purple-500/20",
  },
  {
    n: "03",
    title: "Look up — and know",
    desc: "Every aircraft and satellite above you appears live on screen. Enable Projection Mode to cast it right onto your ceiling.",
    colorClass: "text-cyan-400",
    bgClass: "bg-cyan-500/10 border-cyan-500/20",
  },
];

export const FEATURES_SECTION = {
  eyebrow: "Features",
  heading: "Everything above you, explained",
  subtext:
    "Real data. No gimmicks. Every feature connects to live ADS-B feeds, TLE orbital data, and Nominatim geocoding.",
};

export const PRICING_SECTION = {
  eyebrow: "Pricing",
  heading: "Start free. Stay if you love it.",
  subtext: "One free hour of Projection Mode — no card needed. Upgrade anytime.",
  annualSavingLabel: "Save 33%",
  footnote: "Payments processed securely via Razorpay. Cancel anytime.",
};

export const PLANS = [
  {
    id: "free",
    name: "Free Trial",
    monthlyPrice: "Free",
    yearlyPrice: "Free",
    period: "1 hour",
    features: [
      "Full Projection Mode (1 hr)",
      "Live aircraft tracking",
      "ISS & satellite passes",
      "Emergency alerts",
      "No credit card required",
    ],
    highlight: false,
    badge: null,
    ctaLabel: "Start Free Trial",
    ctaHref: "/sign-up",
  },
  {
    id: "monthly",
    name: "Monthly",
    monthlyPrice: "₹249",
    yearlyPrice: "₹249",
    period: "/month",
    features: [
      "Unlimited Projection Mode",
      "Live aircraft tracking",
      "ISS & satellite passes",
      "Emergency squawk alerts",
      "Aircraft photos & enrichment",
      "Session history",
    ],
    highlight: true,
    badge: "Most popular",
    ctaLabel: "Subscribe Monthly",
    ctaHref: "/pricing",
  },
  {
    id: "yearly",
    name: "Yearly",
    monthlyPrice: "₹2000",
    yearlyPrice: "₹2000",
    period: "/year",
    features: [
      "Everything in Monthly",
      "Priority support",
      "Early access to new features",
      "₹167/mo effective rate",
    ],
    highlight: false,
    badge: "Save ₹988/yr",
    ctaLabel: "Subscribe Yearly",
    ctaHref: "/pricing",
  },
];

export const FAQ_SECTION = {
  eyebrow: "FAQ",
  heading: "Common questions",
};

export const FAQS = [
  {
    q: "How does the free 1-hour trial work?",
    a: "Sign up and complete a quick 30-second setup. Your 1-hour Projection Mode trial starts the moment you enter the dashboard — no credit card, no tricks. After the hour, aircraft and satellite tracking stay free; only Projection Mode requires a subscription.",
  },
  {
    q: "Where does the live aircraft data come from?",
    a: "Panoraa connects to real ADS-B (Automatic Dependent Surveillance-Broadcast) feeds — the same transponder data airlines broadcast to air traffic control. Every position is live and unfiltered, refreshed every 3 seconds.",
  },
  {
    q: "How accurate are the ISS pass predictions?",
    a: "Pass times are computed from live TLE (Two-Line Element) orbital data published by CelesTrak, which is updated several times daily. Predictions are accurate to within a few seconds for passes up to 4 days out.",
  },
  {
    q: "What do I need for Projection Mode?",
    a: "Any projector that can connect to your device works. Open Panoraa in your browser, switch to Projection Mode, and point the projector at a white ceiling or wall. The sky canvas auto-scales. No special app or hardware needed.",
  },
  {
    q: "Can I use Panoraa for a location other than where I am?",
    a: "Yes. Use the location search on the dashboard to switch to any city in the world. Panoraa fetches ADS-B data and satellite passes for that exact coordinate in real time.",
  },
  {
    q: "What payment methods are supported?",
    a: "Payments are handled by Razorpay, which supports UPI, debit/credit cards (Visa, Mastercard, RuPay), net banking, and wallets. All transactions are in INR.",
  },
  {
    q: "Can I cancel my subscription?",
    a: "Yes, at any time. Your access continues until the end of the current billing period. No refund for unused days, but there's no lock-in and no cancellation fee.",
  },
];

export const CTA_SECTION = {
  heading: "The sky is busier than you think.",
  subtext:
    "Right now, dozens of aircraft and satellites are passing above you. Panoraa tells you exactly what they are.",
  ctaLabel: "Start Free — 1 Hour",
  ctaHref: "/sign-up",
  footnote: "No card · 1 hour free · Cancel anytime",
};

export const FOOTER = {
  tagline: "The live sky above you — identified.",
  columns: [
    {
      heading: "Product",
      links: [
        { label: "Features", href: "#features" },
        { label: "How it works", href: "#how" },
        { label: "Pricing", href: "#pricing" },
        { label: "FAQ", href: "#faq" },
      ],
    },
    {
      heading: "Account",
      links: [
        { label: "Sign in", href: "/sign-in" },
        { label: "Sign up free", href: "/sign-up" },
        { label: "Dashboard", href: "/dashboard" },
        { label: "Sky view", href: "/sky" },
      ],
    },
    {
      heading: "Support",
      links: [
        { label: "Email us", href: "mailto:contactusplanoraa@gmail.com" },
        { label: "WhatsApp", href: "https://wa.me/918310260793" },
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
      ],
    },
  ],
  copyright: `© ${new Date().getFullYear()} Panoraa. Real ADS-B · Live TLE orbits · Nominatim geocoding.`,
};
