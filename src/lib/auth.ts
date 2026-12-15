// ThreadWorks authentication & authorisation.
//
// Opaque session tokens: a random 256-bit token lives in an httpOnly cookie;
// only its SHA-256 hash is stored in the database, so a database leak does not
// leak usable sessions. Every server-side entry point (API route, page) resolves
// the session and checks role/status BEFORE touching data — the server-side
// equivalent of Row Level Security.

import "server-only";
import { cookies } from "next/headers";
import { randomBytes, createHash } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { ApiError } from "./api";

export const SESSION_COOKIE = "tw_session";
const SESSION_DAYS = 30;

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  status: string;
  city: string | null;
  phone: string | null;
}

// ---------- passwords ----------

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ---------- tokens ----------

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export function randomToken(): string {
  return randomBytes(32).toString("hex");
}

// ---------- sessions ----------

export async function createSession(userId: string): Promise<void> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    expires: expiresAt,
    path: "/",
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  }
  jar.delete(SESSION_COOKIE);
}

/**
 * Resolve the current session user, or null. Suspended users are treated as
 * logged out and their sessions are wiped.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          city: true,
          phone: true,
        },
      },
    },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  if (session.user.status !== "ACTIVE") {
    await prisma.session.deleteMany({ where: { userId: session.user.id } }).catch(() => undefined);
    return null;
  }
  return session.user;
}

// ---------- API guards ----------

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, "You need to sign in to continue.");
  return user;
}

export async function requireRole(...roles: string[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new ApiError(403, "You do not have permission to perform this action.");
  }
  return user;
}

/**
 * Resolve the tailor profile owned by the current user (must be a TAILOR).
 * Used by every tailor-workspace API so all customer/order/measurement access
 * is scoped to the authenticated tailor's own shop.
 */
export async function requireTailorProfile() {
  const user = await requireRole("TAILOR");
  const profile = await prisma.tailorProfile.findUnique({ where: { userId: user.id } });
  if (!profile) throw new ApiError(404, "Your tailor profile could not be found.");
  return { user, profile };
}

// ---------- page guards (server components) ----------

export async function requirePageUser(...roles: string[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, "You need to sign in to continue.");
  if (roles.length > 0 && !roles.includes(user.role)) {
    throw new ApiError(403, "You do not have permission to view this page.");
  }
  return user;
}
