import { v } from "convex/values";

export const counterFields = {
  metadata: v.optional(v.any()),
  name: v.string(),
  value: v.number(),
};
