import type { PrismaClient } from "@prisma/client";

// Type for transaction clients
export type PrismaTx = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;
