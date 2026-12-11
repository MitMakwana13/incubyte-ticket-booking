/** App shell: navigation and routes. Pages behind login or admin rights are guarded. */

import type { ReactNode } from "react";
import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { AdminPage } from "./pages/AdminPage";
import { AuthPage } from "./pages/AuthPage";
import { EventsPage } from "./pages/EventsPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";

function RequireAuth({ admin = false, children }: { admin?: boolean; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (admin && !user.is_admin) return <Navigate to="/" replace />;
  return children;
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `py-1 font-semibold underline-offset-[6px] ${isActive ? "underline decoration-[3px]" : "hover:underline"}`;

function NavBar() {
  const { user, logout } = useAuth();
  return (
    <nav className="border-b-2 border-ink">
      <div className="mx-auto flex max-w-5xl flex-wrap items-baseline gap-x-6 gap-y-2 px-4 py-4">
        <span className="mr-auto text-3xl font-extrabold tracking-tight [font-stretch:68%]">Ticketly</span>
        {user && (
          <>
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
            {user.is_admin && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
            <span className="hidden text-sm text-ink-soft sm:inline">{user.email}</span>
            <button type="button" onClick={logout} className="font-semibold text-ink-soft hover:text-ink">
              Log out
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default function App() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="mx-auto max-w-5xl px-4 pt-10 pb-20">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage />} />
          <Route path="/" element={<RequireAuth><EventsPage /></RequireAuth>} />
          <Route path="/bookings" element={<RequireAuth><MyBookingsPage /></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth admin><AdminPage /></RequireAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
