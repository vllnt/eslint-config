declare const loose: Record<string, any>;
const scale = { factor: 2 };
const double = (value: number): number => value * 2;

export const doubled: unknown = loose.map(double, scale);
