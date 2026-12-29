import { requireAdmin } from "@/lib/auth/require-admin";
import { handleRouteError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user, profile } = await requireAdmin();
    return jsonOk({
      user: {
        id: user.id,
        email: user.email,
      },
      profile,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
