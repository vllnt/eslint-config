const values = [1, 2, 3];
const none: [] = [];
const increment = (value: number): number => value + 1;

export const mapped = values.map(...none, increment);
export const copied = Array.from(...none, values, increment);
export const trailing = values.map(increment, ...none);
