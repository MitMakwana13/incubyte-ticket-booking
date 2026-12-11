/** Display helpers: Indian rupees and local date/time. */

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export const formatPrice = (amount: number) => rupees.format(amount);

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export const CATEGORY_STYLES: Record<string, string> = {
  concert: "bg-fuchsia-100 text-fuchsia-800",
  conference: "bg-sky-100 text-sky-800",
  sports: "bg-emerald-100 text-emerald-800",
  theatre: "bg-amber-100 text-amber-800",
};
