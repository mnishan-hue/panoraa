import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { authedFetch } from "./useAuthFetch";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export interface SubStatus {
  plan: "none" | "trial" | "monthly" | "yearly";
  status: "none" | "active" | "expired" | "cancelled" | "past_due";
  currentPeriodEnd?: string;
  trialEndsAt?: string;
  minutesUsed: number;
  subscriptionId?: string;
}

export function useSubscription() {
  const { isSignedIn, getToken } = useAuth();

  return useQuery<SubStatus>({
    queryKey: ["subscription-status"],
    queryFn: async () => {
      const res = await authedFetch(`${BASE}/api/subscriptions/status`, getToken);
      if (!res.ok) return { plan: "none", status: "none", minutesUsed: 0 };
      return res.json() as Promise<SubStatus>;
    },
    enabled: !!isSignedIn,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

export function isActiveSubscription(sub: SubStatus | undefined): boolean {
  if (!sub) return false;
  if (sub.status !== "active") return false;
  if (sub.plan === "none") return false;

  const now = new Date();
  if (sub.plan === "trial" && sub.trialEndsAt) {
    return new Date(sub.trialEndsAt) > now;
  }
  if (sub.currentPeriodEnd) {
    return new Date(sub.currentPeriodEnd) > now;
  }
  return true;
}
