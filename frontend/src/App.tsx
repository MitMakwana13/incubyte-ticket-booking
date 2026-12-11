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
  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-white/15 text-white" : "text-indigo-100 hover:text-white"}`;

function NavBar() {
  const { user, logout } = useAuth();
  return (
    <nav className="bg-gradient-to-r from-indigo-700 via-violet-700 to-fuchsia-700 shadow">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <span className="mr-4 text-xl font-black tracking-tight text-white">🎟️ Ticketly</span>
        {user && (
          <>
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
            {user.is_admin && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
            <span className="ml-auto hidden text-sm text-indigo-100 sm:inline">{user.email}</span>
            <button type="button" onClick={logout} className="ml-auto rounded-lg bg-white/10 px-3 py-2 text-sm text-white hover:bg-white/20 sm:ml-2">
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
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main className="mx-auto max-w-6xl px-4 py-8">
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
