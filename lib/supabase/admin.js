import "server-only";

import { createClient } from "@supabase/supabase-js";
import {
  getSupabasePublicConfig,
  getSupabaseServiceRoleKey,
} from "@/lib/env";

let adminClient = null;

/**
 * Service-role Supabase client for strictly server-side tasks:
 * - Public inquiry submission
 * - Public tokenized quotation/invoice lookup
 * - Midtrans webhook processing & reconciliation
 * Never import this file into a Client Component.
 */
export function getSupabaseAdminClient() {
  if (adminClient) return adminClient;

  const { url } = getSupabasePublicConfig();
  const serviceRoleKey = getSupabaseServiceRoleKey();

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase service-role environment variables are not configured.",
    );
  }

  adminClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return adminClient;
}
