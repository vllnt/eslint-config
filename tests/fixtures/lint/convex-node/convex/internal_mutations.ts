import { internalMutationGeneric as internalMutation } from "convex/server";
import { v } from "convex/values";

export const addUntil = internalMutation({
  args: { count: v.number() },
  handler: async (ctx, args): Promise<null> => {
    let index = 0;
    while (index < args.count) {
      await ctx.db.insert("items", { index });
      index += 1;
    }
    return null;
  },
  returns: v.null(),
});
