/** Shapes returned by the backend API. */

export type Category = "concert" | "conference" | "sports" | "theatre";

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  starts_at: string;
  ticket_price: number;
  seats_available: number;
}

export interface Booking {
  id: number;
  event: EventItem;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
}

export interface User {
  id: number;
  email: string;
  is_admin: boolean;
}
