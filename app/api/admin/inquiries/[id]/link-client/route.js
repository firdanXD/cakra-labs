import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { linkClientToInquirySchema, uuidSchema } from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function POST(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const inquiryId = uuidSchema.parse(id);
    const body = await request.json().catch(() => null);
    const parsed = linkClientToInquirySchema.parse(body);

    const { data: inquiry, error: inquiryError } = await supabase
      .from("project_inquiries")
      .select("id, inquiry_number, full_name, company_name, email, whatsapp, client_id")
      .eq("id", inquiryId)
      .maybeSingle();

    if (inquiryError) return handleRouteError(inquiryError);
    if (!inquiry) {
      return jsonError("Inquiry tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const ip = getClientIp(request);
    let targetClient = null;

    if (parsed.mode === "existing") {
      const { data: client, error: clientError } = await supabase
        .from("clients")
        .select("id, name, company_name, email, phone")
        .eq("id", parsed.clientId)
        .maybeSingle();

      if (clientError) return handleRouteError(clientError);
      if (!client) {
        return jsonError("Pelanggan tidak ditemukan.", {
          status: 404,
          code: "CLIENT_NOT_FOUND",
        });
      }
      targetClient = client;
    } else {
      const { data: newClient, error: createError } = await supabase
        .from("clients")
        .insert({
          name: inquiry.full_name,
          company_name: inquiry.company_name,
          email: inquiry.email,
          phone: inquiry.whatsapp,
          notes: `Dibuat dari inquiry ${inquiry.inquiry_number}`,
          created_by: user.id,
        })
        .select("id, name, company_name, email, phone")
        .single();

      if (createError) return handleRouteError(createError);
      targetClient = newClient;

      await writeAuditLog({
        supabase,
        actorId: user.id,
        actorEmail: user.email,
        action: "client.created",
        entityType: "client",
        entityId: newClient.id,
        metadata: { sourceInquiry: inquiry.inquiry_number },
        ipAddress: ip,
      });
    }

    const { error: updateError } = await supabase
      .from("project_inquiries")
      .update({ client_id: targetClient.id })
      .eq("id", inquiryId);

    if (updateError) return handleRouteError(updateError);

    await writeAuditLog({
      supabase,
      actorId: user.id,
      actorEmail: user.email,
      action: "inquiry.linked_client",
      entityType: "project_inquiry",
      entityId: inquiryId,
      metadata: {
        inquiryNumber: inquiry.inquiry_number,
        clientId: targetClient.id,
        clientName: targetClient.name,
        mode: parsed.mode,
      },
      ipAddress: ip,
    });

    return jsonOk({ client: targetClient });
  } catch (error) {
    return handleRouteError(error);
  }
}
