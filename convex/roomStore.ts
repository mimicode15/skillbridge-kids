import type { MutationCtx, QueryCtx } from "./_generated/server";

export function normalizeCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
}

export async function findRoomByCode(ctx: QueryCtx | MutationCtx, code: string) {
  const normalized = normalizeCode(code);
  if (normalized.length !== 4) return null;
  return await ctx.db
    .query("rooms")
    .withIndex("by_code", (q) => q.eq("code", normalized))
    .unique();
}
