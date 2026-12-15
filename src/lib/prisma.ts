import { PrismaClient } from "@prisma/client";
import { isAbsolute, join } from "path";

/*
 * Resolves the SQLite database location the same way on every machine.
 *
 * Prisma's CLI resolves a relative `file:./dev.db` URL against the directory
 * that contains schema.prisma (i.e. `prisma/`), but the generated client used
 * at runtime can resolve it against its own install folder, which makes the
 * app look for the database in the wrong place. This helper pins the runtime
 * behaviour to the CLI behaviour:
 *
 *   - absolute path  (file:/data/app.db)  -> used as-is
 *   - relative path  (file:./dev.db)      -> <project root>/prisma/dev.db
 *   - unset          -> falls back to the schema's env("DATABASE_URL")
 */
function resolveDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw || !raw.startsWith("file:")) return raw || undefined;

  const path = raw.slice("file:".length);
  if (isAbsolute(path)) return raw;

  return "file:" + join(process.cwd(), "prisma", path);
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const databaseUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["error", "warn"],
    ...(databaseUrl ? { datasources: { db: { url: databaseUrl } } } : {}),
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
