import { writeAuditLog } from "@/lib/audit/log";
import { isSupabasePublicConfigured } from "@/lib/env";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonOk } from "@/lib/http/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request) {
  if (!isSupabasePublicConfigured()) {
    return jsonOk({ loggedOut: true });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      await writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "admin.logout",
        entityType: "admin_profile",
        entityId: user.id,
        ipAddress: getClientIp(request),
      });
    }

    await supabase.auth.signOut();
    return jsonOk({ loggedOut: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
