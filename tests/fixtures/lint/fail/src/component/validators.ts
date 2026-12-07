import { queryGeneric as query } from "convex/server";
import { v } from "convex/values";

export const counterValue = query({
  args: { name: v.string() },
  handler: (_ctx, { name }) => name.length,
  returns: v.number(),
});
