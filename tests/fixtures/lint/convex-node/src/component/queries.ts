import { paginationOptsValidator, queryGeneric as query } from "convex/server";
import { v } from "convex/values";

export const page = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const { numItems } = paginationOpts;
    const first = await ctx.db.query("items").first();
    return first === null ? null : numItems;
  },
  returns: v.union(v.null(), v.number()),
});
