export const runInOrder = async (
  steps: readonly (() => Promise<void>)[],
): Promise<void> => {
  for (const step of steps) {
    await step();
  }
};
