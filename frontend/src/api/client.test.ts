import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, request, UNAUTHORIZED_EVENT } from "./client";

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("request", () => {
  it("sends JSON with the bearer token and returns the parsed body", async () => {
    const fetchMock = mockFetch(200, { ok: 1 });

    const result = await request("/api/events", { method: "POST", body: { a: 1 }, token: "t0k" });

    expect(result).toEqual({ ok: 1 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/events");
    expect(init.headers.Authorization).toBe("Bearer t0k");
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
  });

  it("turns an API error into an ApiError carrying the server message", async () => {
    mockFetch(400, { detail: "This event is sold out." });

    await expect(request("/api/events/1/book")).rejects.toEqual(
      new ApiError(400, "This event is sold out."),
    );
  });

  it("summarises validation errors (422) into one readable line", async () => {
    mockFetch(422, { detail: [{ loc: ["body", "tickets"], msg: "Input should be a valid integer" }] });

    await expect(request("/x")).rejects.toEqual(
      new ApiError(422, "tickets: Input should be a valid integer"),
    );
  });

  it("returns null for 204 No Content", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));

    expect(await request("/api/events/1", { method: "DELETE" })).toBeNull();
  });
});

describe("an expired session", () => {
  it("announces a 401 on an authenticated request so the app can log out", async () => {
    mockFetch(401, { detail: "Invalid or expired token." });
    const listener = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, listener);

    await expect(request("/api/events", { token: "old" })).rejects.toBeInstanceOf(ApiError);

    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener(UNAUTHORIZED_EVENT, listener);
  });
});
