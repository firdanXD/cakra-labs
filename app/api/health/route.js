import {
  isMidtransConfigured,
  isMidtransProduction,
  isSupabaseConfigured,
} from "@/lib/env";
import { jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET() {
  return jsonOk({
    service: "cakra-labs",
    integrations: {
      supabaseConfigured: isSupabaseConfigured(),
      midtransConfigured: isMidtransConfigured(),
      midtransMode: isMidtransProduction() ? "production" : "sandbox",
    },
  });
}
