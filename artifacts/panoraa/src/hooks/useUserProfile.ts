import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { authedFetch } from "./useAuthFetch";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export interface UserProfile {
  id: string;
  clerkId: string;
  email: string;
  name: string | null;
  onboardingCompleted: string;
  userType: string | null;
  excitement: string | null;
  lookupFrequency: string | null;
  showFirst: string | null;
  wantToKnow: string | null;
}

export function useUserProfile() {
  const { isSignedIn, getToken } = useAuth();

  return useQuery<UserProfile | null>({
    queryKey: ["user-profile"],
    queryFn: async () => {
      const res = await authedFetch(`${BASE}/api/users/me`, getToken);
      if (res.status === 404) return null;
      if (!res.ok) return null;
      return res.json() as Promise<UserProfile>;
    },
    enabled: !!isSignedIn,
    staleTime: 60_000,
  });
}
