import "server-only";

/**
 * Writes an audit event to public.audit_logs.
 * Errors are logged safely without leaking credentials or breaking the primary action.
 */
export async function writeAuditLog({
  supabase,
  actorId = null,
  actorEmail = null,
  action,
  entityType,
  entityId = null,
  metadata = {},
  ipAddress = null,
}) {
  if (!supabase || !action || !entityType) return;

  try {
    const { error } = await supabase.from("audit_logs").insert({
      actor_id: actorId,
      actor_email: actorEmail,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
      ip_address: ipAddress,
    });

    if (error) {
      console.error("[AuditLog Error]", {
        action,
        entityType,
        code: error.code,
        message: error.message,
      });
    }
  } catch (error) {
    console.error("[AuditLog Exception]", {
      action,
      entityType,
      message: error?.message,
    });
  }
}
