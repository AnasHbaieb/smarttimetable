/**
 * Prisma client singleton — ensures only one PrismaClient instance exists
 * in development (hot-reload creates new module instances repeatedly).
 *
 * Prisma v7 requires an explicit database adapter.
 * We use @prisma/adapter-libsql which accepts a libsql Config object.
 */
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "../generated/prisma/client";

function createPrismaClient() {
  const url = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  const adapter = new PrismaLibSql({ url });
  // The generated PrismaClient constructor requires an `adapter` in Prisma v7.
  // We cast to `unknown` first to satisfy the overloaded constructor type.
  return new (PrismaClient as unknown as new (opts: { adapter: unknown }) => InstanceType<typeof PrismaClient>)({ adapter });
}

type PrismaClientInstance = ReturnType<typeof createPrismaClient>;

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClientInstance;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
