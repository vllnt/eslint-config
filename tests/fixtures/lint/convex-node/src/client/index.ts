export type Doc = { readonly name: string };

export const pageSize = (paginationOpts: {
  readonly numItems: number;
}): number => {
  const { numItems } = paginationOpts;
  return numItems;
};
