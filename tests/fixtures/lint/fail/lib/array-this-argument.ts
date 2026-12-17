const values: readonly number[] = [1, 2, 3];
const bytes = new Uint8Array([1, 2]);
const scale = { factor: 2 };
const double = (value: number): number => value * 2;

export const doubled = values.map(double, scale);
export const copied = Array.from(values, double, scale);
export const shifted = bytes.map(double, scale);
