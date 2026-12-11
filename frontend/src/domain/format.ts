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

/** ISO timestamp -> "YYYY-MM-DDTHH:mm" in local time, for <input type="datetime-local">. */
export function toDateTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "YYYY-MM-DDTHH:mm" in local time -> UTC ISO timestamp for the API. */
export const fromDateTimeInput = (value: string) => new Date(value).toISOString();

/** "1 ticket", "2 tickets", "0 seats". */
export const plural = (count: number, word: string) => `${count} ${count === 1 ? word : `${word}s`}`;
