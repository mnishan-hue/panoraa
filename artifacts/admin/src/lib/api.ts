const BASE = "/api";

export function getToken(): string | null {
  return localStorage.getItem("admin_token");
}

export function setToken(token: string) {
  localStorage.setItem("admin_token", token);
}

export function clearToken() {
  localStorage.removeItem("admin_token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export type Subscription = {
  id: string;
  userId: string;
  plan: string;
  status: string;
  isActive: boolean;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  createdAt: string;
  updatedAt: string;
};

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; admin: { id: string; email: string; role: string } }>("/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  stats: () =>
    request<{
      totalUsers: number;
      activeSubscriptions: number;
      monthlySubscribers: number;
      yearlySubscribers: number;
      trialUsers: number;
      totalRevenuePaise: number;
      totalTransactions: number;
    }>("/admin/stats"),

  users: () =>
    request<Array<{
      id: string;
      clerkId: string;
      email: string;
      displayName: string | null;
      userType: string | null;
      onboardingCompleted: boolean;
      createdAt: string;
    }>>("/admin/users"),

  userSubscriptions: (userId: string) =>
    request<Subscription[]>(`/admin/users/${userId}/subscriptions`),

  updateSubscription: (subId: string, data: { status?: string; currentPeriodEnd?: string }) =>
    request<Subscription>(`/admin/subscriptions/${subId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  payments: () =>
    request<Array<{
      id: string;
      userId: string;
      razorpayOrderId: string | null;
      razorpayPaymentId: string | null;
      amountPaise: number;
      status: string;
      plan: string;
      createdAt: string;
    }>>("/admin/payments"),

  coupons: () =>
    request<Array<{
      id: string;
      code: string;
      discountType: string;
      discountValue: number;
      maxUses: number | null;
      usedCount: number;
      isActive: boolean;
      expiresAt: string | null;
      createdAt: string;
    }>>("/coupons"),

  createCoupon: (data: {
    code: string;
    discountType: "percentage" | "fixed_paise";
    discountValue: number;
    maxUses?: number;
    expiresAt?: string;
  }) => request("/coupons", { method: "POST", body: JSON.stringify(data) }),

  toggleCoupon: (id: string, isActive: boolean) =>
    request(`/coupons/${id}`, { method: "PATCH", body: JSON.stringify({ isActive }) }),

  deleteCoupon: (id: string) => request(`/coupons/${id}`, { method: "DELETE" }),

  seed: () => request("/admin/seed", { method: "POST" }),
};
