"use node";

import { actionGeneric as action } from "convex/server";
import { v } from "convex/values";

export const greet = action({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    await ctx.scheduler.runAfter(0, "users:log" as never, {});
    return `Hello ${args.name}`;
  },
  returns: v.string(),
});
