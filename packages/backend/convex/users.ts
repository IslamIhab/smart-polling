import type { Id } from "./_generated/dataModel";
import { type QueryCtx, query } from "./_generated/server";

export const current = query({
  handler: async (ctx) => await getCurrentUser(ctx),
});

export const getCurrentUserOrThrow = async (ctx: QueryCtx) => {
  const userRecord = await getCurrentUser(ctx);
  if (!userRecord) throw new Error("Can't get current user");
  return userRecord;
};

export const getCurrentUser = async (ctx: QueryCtx) => {
  const identity = await ctx.auth.getUserIdentity();
  if (identity === null) return null;

  return await ctx.db.get(identity.subject.split("|")[0] as Id<"users">);
};
