import test from "node:test";
import assert from "node:assert/strict";
import {
  AuthError,
  sanitizeAdminRedirect,
  verifyAdminAccess,
} from "../lib/auth/verify-admin.js";
import { adminLoginSchema } from "../lib/billing/validators.js";

test("verifyAdminAccess grants access to active admin", async () => {
  const result = await verifyAdminAccess({
    getUser: async () => ({
      user: { id: "user-1", email: "owner@cakralabs.com" },
      error: null,
    }),
    getAdminProfile: async () => ({
      profile: {
        id: "user-1",
        full_name: "Owner",
        role: "owner",
        is_active: true,
      },
      error: null,
    }),
    requiredRole: "owner",
  });

  assert.equal(result.user.id, "user-1");
  assert.equal(result.profile.role, "owner");
});

test("verifyAdminAccess rejects unauthenticated request with 401", async () => {
  await assert.rejects(
    () =>
      verifyAdminAccess({
        getUser: async () => ({ user: null, error: null }),
        getAdminProfile: async () => ({ profile: null, error: null }),
      }),
    (err) => err instanceof AuthError && err.status === 401 && err.code === "UNAUTHORIZED",
  );
});

test("verifyAdminAccess rejects expired session with 401 SESSION_EXPIRED", async () => {
  await assert.rejects(
    () =>
      verifyAdminAccess({
        getUser: async () => ({
          user: null,
          error: { code: "session_expired", message: "JWT expired" },
        }),
        getAdminProfile: async () => ({ profile: null, error: null }),
      }),
    (err) => err instanceof AuthError && err.status === 401 && err.code === "SESSION_EXPIRED",
  );
});

test("verifyAdminAccess rejects non-admin user with 403", async () => {
  await assert.rejects(
    () =>
      verifyAdminAccess({
        getUser: async () => ({
          user: { id: "user-2", email: "customer@example.com" },
          error: null,
        }),
        getAdminProfile: async () => ({ profile: null, error: null }),
      }),
    (err) => err instanceof AuthError && err.status === 403 && err.code === "FORBIDDEN",
  );
});

test("verifyAdminAccess rejects inactive admin and insufficient role with 403", async () => {
  await assert.rejects(
    () =>
      verifyAdminAccess({
        getUser: async () => ({
          user: { id: "user-3", email: "disabled@cakralabs.com" },
          error: null,
        }),
        getAdminProfile: async () => ({
          profile: { id: "user-3", role: "admin", is_active: false },
          error: null,
        }),
      }),
    (err) => err instanceof AuthError && err.status === 403 && err.code === "ADMIN_INACTIVE",
  );

  await assert.rejects(
    () =>
      verifyAdminAccess({
        getUser: async () => ({
          user: { id: "user-4", email: "staff@cakralabs.com" },
          error: null,
        }),
        getAdminProfile: async () => ({
          profile: { id: "user-4", role: "admin", is_active: true },
          error: null,
        }),
        requiredRole: "owner",
      }),
    (err) => err instanceof AuthError && err.status === 403 && err.code === "INSUFFICIENT_ROLE",
  );
});

test("sanitizeAdminRedirect prevents open redirects", () => {
  assert.equal(sanitizeAdminRedirect("/admin/clients"), "/admin/clients");
  assert.equal(sanitizeAdminRedirect("/admin/inquiries?status=new"), "/admin/inquiries?status=new");
  assert.equal(sanitizeAdminRedirect("https://evil.example"), "/admin");
  assert.equal(sanitizeAdminRedirect("//evil.example"), "/admin");
  assert.equal(sanitizeAdminRedirect("/admin/login"), "/admin");
  assert.equal(sanitizeAdminRedirect("/request-quote"), "/admin");
});

test("adminLoginSchema validates email and password", () => {
  assert.equal(
    adminLoginSchema.safeParse({
      email: "admin@cakralabs.com",
      password: "secret-password",
    }).success,
    true,
  );
  assert.equal(
    adminLoginSchema.safeParse({ email: "bad", password: "123" }).success,
    false,
  );
});
