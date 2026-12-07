import type { Doc } from "../client/index.js";

export function CounterView({ item }: { readonly item: Doc }): string {
  return item.name;
}
