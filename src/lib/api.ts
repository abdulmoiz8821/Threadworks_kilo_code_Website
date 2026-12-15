// ThreadWorks API plumbing: typed errors, JSON envelopes, handler wrapper
// and notification helpers. Every API route is wrapped by `handler` so error
// handling is centralised and consistent.

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "./prisma";

export class ApiError extends Error {
  status: number;
  details?: Record<string, string>;

  constructor(status: number, message: string, details?: Record<string, string>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

/**
 * Wrap an API route handler. Converts thrown errors into proper responses:
 * - ApiError -> its status + message (+ field details)
 * - ZodError -> 400 with per-field messages
 * - anything else -> 500 (logged) without leaking internals
 */
export function handler<A extends unknown[]>(
  fn: (...args: A) => Promise<NextResponse>
): (...args: A) => Promise<NextResponse> {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json(
          { error: err.message, fields: err.details ?? undefined },
          { status: err.status }
        );
      }
      if (err instanceof ZodError) {
        const fields: Record<string, string> = {};
        for (const issue of err.issues) {
          const key = issue.path.join(".") || "form";
          if (!fields[key]) fields[key] = issue.message;
        }
        return NextResponse.json(
          { error: "Please check the highlighted fields.", fields },
          { status: 400 }
        );
      }
      console.error("[api] unhandled error:", err);
      return NextResponse.json(
        { error: "Something went wrong on our side. Please try again." },
        { status: 500 }
      );
    }
  };
}

// ---------- notifications ----------

export interface NotifyInput {
  type: string;
  title: string;
  body: string;
  link?: string;
}

/** Notify a user. Never throws — notification failure must not break the flow. */
export async function notify(userId: string, input: NotifyInput): Promise<void> {
  try {
    await prisma.notification.create({
      data: {
        userId,
        type: input.type,
        title: input.title,
        body: input.body,
        link: input.link ?? null,
      },
    });
  } catch (e) {
    console.error("[notify] failed", e);
  }
}

/** Notify the owner (tailor) of a shop profile. */
export async function notifyTailor(
  tailorProfileId: string,
  input: NotifyInput
): Promise<void> {
  const profile = await prisma.tailorProfile.findUnique({
    where: { id: tailorProfileId },
    select: { userId: true },
  });
  if (profile) await notify(profile.userId, input);
}

// ---------- misc server helpers ----------

/** Parse an integer query param with a default. */
export function intParam(value: string | null, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

/** Generate a unique human-friendly order number, e.g. TW-2026-004821. */
export async function generateOrderNumber(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const year = new Date().getFullYear();
    const digits = Math.floor(100000 + Math.random() * 900000);
    const candidate = `TW-${year}-${digits}`;
    const exists = await prisma.order.findUnique({ where: { orderNumber: candidate } });
    if (!exists) return candidate;
  }
  throw new ApiError(500, "Could not allocate an order number. Please retry.");
}
