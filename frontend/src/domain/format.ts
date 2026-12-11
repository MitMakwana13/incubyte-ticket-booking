/** Display helpers: Indian rupees and local date/time. */

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export const formatPrice = (amount: number) => rupees.format(amount);

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** Ticket stock colour per category (tokens defined in index.css). */
export const CATEGORY_STOCK: Record<string, string> = {
  concert: "bg-concert",
  conference: "bg-conference",
  sports: "bg-sports",
  theatre: "bg-theatre",
};

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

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
