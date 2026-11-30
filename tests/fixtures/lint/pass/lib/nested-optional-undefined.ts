export type Options = {
  callback: (options: { label?: string | undefined }) => void;
  items: { id?: string | undefined }[];
  opts: { timeout?: number | undefined };
  style: { color?: string | undefined };
};
