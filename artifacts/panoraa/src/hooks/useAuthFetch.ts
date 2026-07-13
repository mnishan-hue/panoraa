import { useAuth } from "@clerk/react";
import { useCallback } from "react";

export function useAuthFetch() {
  const { getToken } = useAuth();

  return useCallback(
    async (url: string, options?: RequestInit): Promise<Response> => {
      const token = await getToken();
      const headers: Record<string, string> = {
        ...(options?.headers as Record<string, string>),
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      return fetch(url, { credentials: "include", ...options, headers });
    },
    [getToken],
  );
}

export async function authedFetch(
  url: string,
  getToken: () => Promise<string | null>,
  options?: RequestInit,
): Promise<Response> {
  const token = await getToken();
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return fetch(url, { credentials: "include", ...options, headers });
}
