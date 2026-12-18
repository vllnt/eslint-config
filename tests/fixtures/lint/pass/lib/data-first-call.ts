import * as Box from "./data-first.js";

const one: Box.Box<number> = { value: 1 };
const items: readonly number[] = [1, 2];

export const next = Box.map(one, (value) => value + 1);
export const positive = Box.some(one, (value) => value > 0);
export const labels = Box.forEach(items, (item) => `item ${String(item)}`);
