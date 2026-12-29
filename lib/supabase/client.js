"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "@/lib/env";

let browserClient = null;

export function getSupabaseBrowserClient() {
  if (browserClient) return browserClient;

  const { url, anonKey } = getSupabasePublicConfig();
  if (!url || !anonKey) {
    throw new Error("Supabase public environment variables are not configured.");
  }

  browserClient = createBrowserClient(url, anonKey);
  return browserClient;
}
