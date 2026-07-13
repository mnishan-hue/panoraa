import { Switch, Route, Router as WouterRouter, useLocation, Link } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { getToken, setToken, clearToken, api } from "@/lib/api";
import { LayoutDashboard, Users, CreditCard, Tag, LogOut, ChevronRight } from "lucide-react";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import UsersPage from "@/pages/users";
import PaymentsPage from "@/pages/payments";
import CouponsPage from "@/pages/coupons";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

type AdminUser = { id: string; email: string; role: string };
type AuthCtx = {
  admin: AdminUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthCtx>({
  admin: null,
  login: async () => {},
  logout: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        if (payload.exp * 1000 > Date.now()) {
          setAdmin({ id: payload.adminId, email: payload.email, role: payload.role });
        } else {
          clearToken();
        }
      } catch {
        clearToken();
      }
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password);
    setToken(res.token);
    setAdmin(res.admin);
  };

  const logout = () => {
    clearToken();
    setAdmin(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <AuthContext.Provider value={{ admin, login, logout }}>{children}</AuthContext.Provider>;
}

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/users", label: "Users", icon: Users },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/coupons", label: "Coupons", icon: Tag },
];

function Sidebar() {
  const { admin, logout } = useAuth();
  const [location] = useLocation();

  return (
    <aside className="w-56 flex-shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col min-h-screen">
      <div className="p-5 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}logo-transparent.png`} alt="Panoraa" className="h-7 w-auto object-contain" />
          <div>
            <div className="text-sm font-semibold text-foreground">Panoraa</div>
            <div className="text-xs text-muted-foreground">Admin Panel</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? location === "/" : location.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                active
                  ? "bg-primary/15 text-primary font-medium"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
              {active && <ChevronRight className="w-3 h-3 ml-auto opacity-50" />}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        <div className="px-3 py-2 mb-1">
          <div className="text-xs text-muted-foreground truncate">{admin?.email}</div>
          <div className="text-xs text-muted-foreground/60 capitalize">{admin?.role}</div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors w-full"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}

function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}

function LoginRoute() {
  const { admin } = useAuth();
  const [, setLocation] = useLocation();
  useEffect(() => {
    if (admin) setLocation("/");
  }, [admin, setLocation]);
  if (admin) return null;
  return <LoginPage />;
}

function ProtectedRoute({ component: Component }: { component: () => JSX.Element }) {
  const { admin } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!admin) setLocation("/login");
  }, [admin, setLocation]);

  if (!admin) return null;
  return (
    <AdminLayout>
      <Component />
    </AdminLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginRoute} />
      <Route path="/" component={() => <ProtectedRoute component={DashboardPage} />} />
      <Route path="/users" component={() => <ProtectedRoute component={UsersPage} />} />
      <Route path="/payments" component={() => <ProtectedRoute component={PaymentsPage} />} />
      <Route path="/coupons" component={() => <ProtectedRoute component={CouponsPage} />} />
      <Route>
        <div className="min-h-screen flex items-center justify-center text-muted-foreground">
          404 — Page not found
        </div>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <AuthProvider>
          <Router />
        </AuthProvider>
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
