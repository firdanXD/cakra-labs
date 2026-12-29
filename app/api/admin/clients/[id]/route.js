import { writeAuditLog } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/require-admin";
import { clientSchema, uuidSchema } from "@/lib/billing/validators";
import { getClientIp } from "@/lib/http/rate-limit";
import { handleRouteError, jsonError, jsonOk } from "@/lib/http/responses";

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  try {
    const { supabase } = await requireAdmin();
    const { id } = await context.params;
    const clientId = uuidSchema.parse(id);

    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select(
        "id, name, company_name, email, phone, address, tax_id, notes, created_at, updated_at",
      )
      .eq("id", clientId)
      .maybeSingle();

    if (clientError) return handleRouteError(clientError);
    if (!client) {
      return jsonError("Pelanggan tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    const [inquiriesRes, quotationsRes, invoicesRes] = await Promise.all([
      supabase
        .from("project_inquiries")
        .select("id, inquiry_number, service_type, status, created_at")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false }),
      supabase
        .from("quotations")
        .select(
          "id, quotation_number, project_name, total_idr, status, valid_until, created_at",
        )
        .eq("client_id", clientId)
        .order("created_at", { ascending: false }),
      supabase
        .from("invoices")
        .select(
          "id, invoice_number, project_name, invoice_type, total_idr, paid_idr, remaining_idr, status, due_date, created_at",
        )
        .eq("client_id", clientId)
        .order("created_at", { ascending: false }),
    ]);

    const invoiceIds = (invoicesRes.data || []).map((inv) => inv.id);
    let payments = [];
    if (invoiceIds.length > 0) {
      const { data: paymentRows } = await supabase
        .from("payment_transactions")
        .select(
          "id, invoice_id, order_id, payment_type, gross_amount_idr, transaction_status, settlement_time, created_at",
        )
        .in("invoice_id", invoiceIds)
        .order("created_at", { ascending: false });
      payments = paymentRows || [];
    }

    return jsonOk({
      client,
      inquiries: inquiriesRes.data || [],
      quotations: quotationsRes.data || [],
      invoices: invoicesRes.data || [],
      payments,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request, context) {
  try {
    const { supabase, user } = await requireAdmin();
    const { id } = await context.params;
    const clientId = uuidSchema.parse(id);
    const body = await request.json().catch(() => null);
    const parsed = clientSchema.parse(body);

    const { data, error } = await supabase
      .from("clients")
      .update({
        name: parsed.name,
        company_name: parsed.companyName,
        email: parsed.email,
        phone: parsed.phone,
        address: parsed.address,
        tax_id: parsed.taxId,
        notes: parsed.notes,
      })
      .eq("id", clientId)
      .select(
        "id, name, company_name, email, phone, address, tax_id, notes, created_at, updated_at",
      )
      .maybeSingle();

    if (error) return handleRouteError(error);
    if (!data) {
      return jsonError("Pelanggan tidak ditemukan.", {
        status: 404,
        code: "NOT_FOUND",
      });
    }

    await writeAuditLog({
      supabase,
      actorId: user.id,
      actorEmail: user.email,
      action: "client.updated",
      entityType: "client",
      entityId: data.id,
      metadata: { name: data.name },
      ipAddress: getClientIp(request),
    });

    return jsonOk({ client: data });
  } catch (error) {
    return handleRouteError(error);
  }
}
