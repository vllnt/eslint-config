const values: readonly number[] = [1, 2, 3];
const scale = { factor: 2 };
const double = (value: number): number => value * 2;

// eslint-disable-next-line vllnt/no-array-method-this-argument -- the callback reads this
export const doubled = values.map(double, scale);
