/** Thin fetch wrapper: JSON in and out, bearer auth, and readable errors. */

/** Fired on window when the server rejects our token, so the session can end. */
export const UNAUTHORIZED_EVENT = "ticketly:unauthorized";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
}

type ValidationIssue = { loc: (string | number)[]; msg: string };

function messageFrom(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return (detail as ValidationIssue[])
      .map((issue) => `${issue.loc.slice(1).join(".")}: ${issue.msg}`)
      .join("; ");
  }
  return "Something went wrong. Please try again.";
}

export async function request<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 204) return null as T;
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && options.token) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  if (!response.ok) throw new ApiError(response.status, messageFrom(data.detail));
  return data as T;
}
