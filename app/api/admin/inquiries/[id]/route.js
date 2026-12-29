import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { inquiryUpdateSchema, uuidSchema } from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  try {
    const { supabase } = await requireAdmin();
    const { id } = await context.params;
    const inquiryId = uuidSchema.parse(id);

    const { data: inquiry, error } = await supabase
      .from("project_inquiries")
      .select("*")
      .eq("id", inquiryId)
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!inquiry) {
      return jsonError("Inquiry tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const [clientRes, quotationsRes, logsRes] = await Promise.all([
      inquiry.client_id
        ? supabase
            .from("clients")
            .select("id, name, company_name, email, phone")
            .eq("id", inquiry.client_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("quotations")
        .select("id, quotation_number, project_name, total_idr, status, created_at")
        .eq("inquiry_id", inquiryId)
        .order("created_at", { ascending: false }),
      supabase
        .from("audit_logs")
        .select("id, actor_email, action, metadata, created_at")
        .eq("entity_type", "project_inquiry")
        .eq("entity_id", inquiryId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    return jsonOk({
      inquiry,
      client: clientRes.data || null,
      quotations: quotationsRes.data || [],
      auditLogs: logsRes.data || [],
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const inquiryId = uuidSchema.parse(id);
    const body = await request.json().catch(() => null);
    const parsed = inquiryUpdateSchema.parse(body);

    const { data: current, error: currentError } = await supabase
      .from("project_inquiries")
      .select("id, inquiry_number, status, client_id, internal_notes")
      .eq("id", inquiryId)
      .maybeSingle();

    if (currentError) return handleRouteError(currentError);
    if (!current) {
      return jsonError("Inquiry tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const updates = {};
    if (parsed.status !== undefined) updates.status = parsed.status;
    if (parsed.internalNotes !== undefined) {
      updates.internal_notes = parsed.internalNotes;
    }
    if (parsed.clientId !== undefined) {
      if (parsed.clientId !== null) {
        const { data: exists } = await supabase
          .from("clients")
          .select("id")
          .eq("id", parsed.clientId)
          .maybeSingle();
        if (!exists) {
          return jsonError("Pelanggan yang dipilih tidak ditemukan.", {
            status: 400,
            code: "CLIENT_NOT_FOUND",
          });
        }
      }
      updates.client_id = parsed.clientId;
    }

    const { data: updated, error: updateError } = await supabase
      .from("project_inquiries")
      .update(updates)
      .eq("id", inquiryId)
      .select("*")
      .single();

    if (updateError) return handleRouteError(updateError);

    await writeAuditLog({
      supabase,
      actorId: user.id,
      actorEmail: user.email,
      action:
        parsed.status !== undefined && parsed.status !== current.status
          ? "inquiry.status_changed"
          : "inquiry.updated",
      entityType: "project_inquiry",
      entityId: inquiryId,
      metadata: {
        inquiryNumber: current.inquiry_number,
        previousStatus: current.status,
        newStatus: updated.status,
        clientIdChanged: updated.client_id !== current.client_id,
        internalNotesUpdated:
          parsed.internalNotes !== undefined &&
          parsed.internalNotes !== current.internal_notes,
      },
      ipAddress: getClientIp(request),
    });

    return jsonOk({ inquiry: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
