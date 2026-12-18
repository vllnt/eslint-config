declare const items: any;
const scale = { factor: 2 };
const double = (value: number): number => value * 2;

export const doubled: unknown = items.map(double, scale);
