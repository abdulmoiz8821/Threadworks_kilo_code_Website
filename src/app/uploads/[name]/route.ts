import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { handler, ApiError } from "@/lib/api";

// GET /uploads/[name] — serves runtime-uploaded images from UPLOAD_DIR.
// Locally (no UPLOAD_DIR) files live in public/uploads and are served
// statically, so this handler is only reached in production deployments.
const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export const GET = handler(async (req: NextRequest, ctx: { params: Promise<{ name: string }> }) => {
  const { name } = await ctx.params;
  if (!/^[a-zA-Z0-9._-]+$/.test(name)) throw new ApiError(400, "Invalid file name.");
  const ext = name.split(".").pop()?.toLowerCase() || "";
  const type = CONTENT_TYPES[ext];
  if (!type) throw new ApiError(404, "Unknown file type.");

  const dir = process.env.UPLOAD_DIR || join(process.cwd(), "public", "uploads");
  try {
    const buf = await readFile(join(dir, name));
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    throw new ApiError(404, "File not found.");
  }
});
