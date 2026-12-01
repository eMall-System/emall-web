import type { BranchProductDto } from "./types";

/** Units on hand: the sum of variant stock for variant products, else the product quantity. */
export const totalStock = (p: BranchProductDto) =>
  p.hasVariant && p.variants.length ? p.variants.reduce((n, v) => n + v.quantity, 0) : p.quantity;
