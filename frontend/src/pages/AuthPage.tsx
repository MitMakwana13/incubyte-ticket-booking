/** Login and registration share one form; a toggle switches the mode. */

import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await (isLogin ? login(email, password) : register(email, password));
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-1 w-full rounded-md border-2 border-rule bg-paper px-3 py-2 focus:border-ink focus:outline-none";

  return (
    <div className="grid items-start gap-16 lg:grid-cols-[24rem_1fr]">
    <div className="mt-6 max-w-sm">
      <h1 className="text-5xl font-extrabold tracking-tight [font-stretch:70%] sm:text-6xl">
        {isLogin ? "Log in" : "Create an account"}
      </h1>
      <p className="mt-2 text-ink-soft">
        {isLogin ? "Book seats and manage your bookings." : "An email and a password of 8 or more characters."}
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block text-sm font-medium text-ink">
          Email
          <input className={input} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-ink">
          Password
          <input className={input} type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && (
          <p role="alert" className="border-l-4 border-stamp bg-paper px-3 py-2 text-sm font-medium text-stamp">{error}</p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-ink py-2.5 font-semibold text-paper hover:bg-ink-soft disabled:opacity-60"
        >
          {busy ? "Please wait…" : isLogin ? "Log in" : "Register"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => setMode(isLogin ? "register" : "login")}
        className="mt-5 text-sm font-semibold underline underline-offset-4"
      >
        {isLogin ? "No account yet? Register" : "Have an account? Log in"}
      </button>
    </div>
    <div aria-hidden="true" className="ticket stock mt-14 hidden max-w-lg rotate-[-4deg] bg-concert lg:flex">
      <div className="flex-1 px-8 py-8">
        <p className="font-semibold">Ticketly</p>
        <p className="mt-2 text-7xl leading-[0.9] font-extrabold [font-stretch:62%]">Admit one</p>
        <p className="mt-6 max-w-xs">Concerts, conferences, sports and theatre, booked in a few clicks.</p>
      </div>
      <div className="ticket-stub flex items-center justify-center">
        <span className="text-2xl font-extrabold [font-stretch:62%] [writing-mode:vertical-rl]">Keep this stub</span>
      </div>
    </div>
    </div>
  );
}
