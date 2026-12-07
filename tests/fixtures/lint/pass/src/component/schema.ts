// The component's tables: Convex requires this file name.
import { defineSchema, defineTable } from "convex/server";

import { counterFields } from "./validators.js";

export default defineSchema({
  counters: defineTable(counterFields).index("by_name", ["name"]),
});
