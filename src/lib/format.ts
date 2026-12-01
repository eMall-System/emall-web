export const money = (n: number | null | undefined) =>
  n == null ? "—" : `R ${Number(n).toFixed(2)}`;

export const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-ZA", { year: "numeric", month: "short", day: "numeric" });

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-ZA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** The API returns images as raw base64 with no data: prefix. */
export const imgSrc = (b64?: string | null) => (b64 ? `data:image/jpeg;base64,${b64}` : null);

/** Effective price after a percentage or fixed discount (the backend allows one or the other). */
export function finalPrice(price: number, discPerc?: number | null, discAmount?: number | null) {
  if (discPerc) return price * (1 - discPerc / 100);
  if (discAmount) return price - discAmount;
  return price;
}
