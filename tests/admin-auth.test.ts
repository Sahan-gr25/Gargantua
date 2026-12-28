import assert from "node:assert/strict";
import test from "node:test";
import bcrypt from "bcryptjs";
import {
  adminLoginSchema,
  signAdminToken,
  verifyAdminToken,
} from "../lib/auth";
import {
  INVITE_TTL_MS,
  acceptAdminInviteSchema,
  generateInviteToken,
  hashInviteToken,
} from "../lib/admin-invite";
import User from "../models/User";

test("adminLoginSchema normalizes email and rejects invalid input", () => {
  const valid = adminLoginSchema.safeParse({
    email: "  Admin@Gargantua.com ",
    password: "secret-password",
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.email, "admin@gargantua.com");
    assert.equal(valid.data.password, "secret-password");
  }

  const invalidEmail = adminLoginSchema.safeParse({
    email: "not-an-email",
    password: "secret-password",
  });
  assert.equal(invalidEmail.success, false);

  const missingPassword = adminLoginSchema.safeParse({
    email: "admin@gargantua.com",
    password: "",
  });
  assert.equal(missingPassword.success, false);
});

test("signAdminToken and verifyAdminToken round-trip admin claims", async () => {
  process.env.JWT_SECRET = "test-jwt-secret-key-for-unit-tests-1234";
  const token = await signAdminToken({
    id: "65f000000000000000000001",
    email: "admin@gargantua.com",
    name: "Gargantua Admin",
    role: "admin",
  });

  const verified = await verifyAdminToken(token);
  assert.ok(verified);
  assert.equal(verified.id, "65f000000000000000000001");
  assert.equal(verified.email, "admin@gargantua.com");
  assert.equal(verified.name, "Gargantua Admin");
  assert.equal(verified.role, "admin");

  const tampered = await verifyAdminToken(`${token}tampered`);
  assert.equal(tampered, null);
});

test("User model comparePassword verifies bcrypt hashes accurately", async () => {
  const hash = await bcrypt.hash("MySecurePass123!", 10);
  const user = new User({
    name: "Admin",
    email: "admin@gargantua.com",
    password: hash,
    role: "admin",
    isActive: true,
  });

  assert.equal(await user.comparePassword("MySecurePass123!"), true);
  assert.equal(await user.comparePassword("wrong-password"), false);
});

test("admin invite token hashes deterministically and expires in exactly 2 days", () => {
  assert.equal(INVITE_TTL_MS, 2 * 24 * 60 * 60 * 1000);

  const { rawToken, tokenHash } = generateInviteToken();
  assert.equal(rawToken.length, 64);
  assert.equal(tokenHash, hashInviteToken(rawToken));
  assert.notEqual(rawToken, tokenHash);
});

test("acceptAdminInviteSchema enforces matching 8+ char passwords", () => {
  const valid = acceptAdminInviteSchema.safeParse({
    token: "a".repeat(64),
    name: "New Admin",
    password: "StrongPassword2026!",
    confirmPassword: "StrongPassword2026!",
  });
  assert.equal(valid.success, true);

  const mismatch = acceptAdminInviteSchema.safeParse({
    token: "a".repeat(64),
    name: "New Admin",
    password: "StrongPassword2026!",
    confirmPassword: "DifferentPassword!",
  });
  assert.equal(mismatch.success, false);

  const tooShort = acceptAdminInviteSchema.safeParse({
    token: "a".repeat(64),
    name: "New Admin",
    password: "short",
    confirmPassword: "short",
  });
  assert.equal(tooShort.success, false);
});
