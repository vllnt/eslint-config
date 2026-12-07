import { mutationGeneric as mutation } from "convex/server";
import { v } from "convex/values";

export const addAll = mutation({
  args: { names: v.array(v.string()) },
  handler: async (ctx, args): Promise<null> => {
    for (const name of args.names) {
      await ctx.db.insert("items", { name });
    }
    return null;
  },
  returns: v.null(),
});
