// A data-first module, written like Effect, Option or Stream: the value comes
// first and the callback second, so no call below passes a `this` argument.
export type Box<TValue> = { readonly value: TValue };

export const map = <TValue, TResult>(
  box: Box<TValue>,
  transform: (value: TValue) => TResult,
): Box<TResult> => ({ value: transform(box.value) });

export const some = <TValue>(
  box: Box<TValue>,
  predicate: (value: TValue) => boolean,
): boolean => predicate(box.value);

export const forEach = <TItem, TResult>(
  items: readonly TItem[],
  transform: (item: TItem) => TResult,
): readonly TResult[] => items.map((item) => transform(item));
