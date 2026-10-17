import { useLocation, Link } from "wouter";
import { Plane, Satellite, Tv2, LayoutDashboard, User } from "lucide-react";

const TABS = [
  { label: "Sky", icon: Plane, href: "/sky" },
  { label: "Satellites", icon: Satellite, href: "/sky" },
  { label: "Projection", icon: Tv2, href: "/projection" },
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Account", icon: User, href: "/account" },
];

const HIDDEN_PATHS = ["/", "/home", "/sign-in", "/sign-up", "/privacy", "/terms"];

export function BottomNav() {
  const [location] = useLocation();

  if (HIDDEN_PATHS.some((p) => location === p || location.startsWith(p + "/"))) return null;

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0a0a0f]/95 backdrop-blur-xl border-t border-white/8"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex">
        {TABS.map(({ label, icon: Icon, href }) => {
          const active = location === href || location.startsWith(href + "/");
          return (
            <Link key={label} href={href}>
              <button
                aria-label={label}
                className={`flex-1 flex flex-col items-center justify-center gap-1 min-h-[52px] min-w-[44px] transition-colors cursor-pointer ${
                  active ? "text-blue-400" : "text-white/35 hover:text-white/60"
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 1.75} />
                <span className="text-[9px] font-semibold uppercase tracking-wide leading-none">{label}</span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
