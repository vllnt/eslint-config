export function CounterView({ count }: { readonly count: number }): string {
  const item_label = "items";
  return `${count} ${item_label}`;
}
