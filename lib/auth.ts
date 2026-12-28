import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { z } from "zod";
import type { UserRole } from "@/models/User";

export const ADMIN_SESSION_COOKIE = "gargantua_admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const JWT_ISSUER = "gargantua-admin";
const JWT_AUDIENCE = "gargantua-admin";
const DEV_FALLBACK_SECRET = "gargantua-dev-only-jwt-secret-change-in-production";

export class AuthConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthConfigError";
  }
}

export interface AdminSessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Please enter a valid email address.")
    .transform((val) => val.toLowerCase()),
  password: z
    .string()
    .min(1, "Password is required.")
    .max(128, "Password is too long."),
});

function getJwtSecretKey(): Uint8Array {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return new TextEncoder().encode(configured);
  }

  if (process.env.NODE_ENV === "production") {
    throw new AuthConfigError(
      "JWT_SECRET is not configured (minimum 16 characters required in production)."
    );
  }

  return new TextEncoder().encode(DEV_FALLBACK_SECRET);
}

export async function signAdminToken(user: AdminSessionUser): Promise<string> {
  const secret = getJwtSecretKey();
  return new SignJWT({
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secret);
}

export async function verifyAdminToken(
  token: string
): Promise<AdminSessionUser | null> {
  try {
    const secret = getJwtSecretKey();
    const { payload } = await jwtVerify(token, secret, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      payload.role !== "admin"
    ) {
      return null;
    }

    return {
      id: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "Admin",
      role: "admin",
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  return verifyAdminToken(token);
}

export function getSessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
