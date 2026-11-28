import { queryGeneric as query } from "convex/server";
import { v } from "convex/values";

export const nameLength = query({
  handler: (_ctx, { name }: { name: string }) => name.length,
  returns: v.number(),
});
