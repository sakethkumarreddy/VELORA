import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate, useSearchParams } from "react-router-dom";
import { useSession } from "../Session.jsx";
import { Avatar, Spinner } from "./ui.jsx";

const Toast = () => {
  const { toast } = useSession();
  return (
    toast && (
      <div className={`fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-lg px-4 py-2 text-sm font-medium shadow-lg ${toast.type === "err" ? "bg-red-700" : "bg-emerald-700"}`}>
        {toast.msg}
      </div>
    )
  );
};

const Logo = () => (
  <Link to="/" className="text-xl font-extrabold tracking-tight text-red-500">VELORA</Link>
);

function Navbar() {
  const { user, profile, profiles, selectProfile, logout, isSubscribed } = useSession();
  const [open, setOpen] = useState(false);
  const [params] = useSearchParams();
  const nav = useNavigate();
  const link = ({ isActive }) => (isActive ? "text-white" : "text-zinc-400 hover:text-white");

  const search = (e) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get("q").trim();
    nav(q ? `/browse?q=${encodeURIComponent(q)}` : "/browse");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Logo />
        <nav className="order-3 flex w-full gap-5 text-sm sm:order-none sm:w-auto">
          <NavLink to="/" end className={link}>Home</NavLink>
          <NavLink to="/browse?type=movie" className={link}>Movies</NavLink>
          <NavLink to="/browse?type=series" className={link}>Series</NavLink>
          {user && <NavLink to="/watchlist" className={link}>My List</NavLink>}
          <NavLink to="/plans" className={link}>Plans</NavLink>
        </nav>
        <form onSubmit={search} className="ml-auto" key={params.get("q") || ""}>
          <input name="q" defaultValue={params.get("q") || ""} placeholder="Search titles or cast…" className="input w-40 sm:w-64" />
        </form>
        {user ? (
          <div className="relative">
            <button onClick={() => setOpen(!open)} className="flex items-center gap-2" aria-label="Account menu">
              <Avatar profile={profile} size={34} />
              {profile?.isKids && <span className="rounded bg-sky-500 px-1.5 text-[10px] font-bold text-black">KIDS</span>}
            </button>
            {open && (
              <div className="card absolute right-0 mt-2 w-56 p-2 text-sm shadow-xl" onClick={() => setOpen(false)}>
                {profiles.map((p) => (
                  <button key={p._id} onClick={() => { selectProfile(p._id); nav("/"); }} className={`flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-zinc-800 ${p._id === profile?._id ? "bg-zinc-800" : ""}`}>
                    <Avatar profile={p} size={24} /> <span className="truncate">{p.name}</span>
                  </button>
                ))}
                <hr className="my-2 border-zinc-800" />
                <Link to="/profiles" className="block rounded px-2 py-1.5 hover:bg-zinc-800">Manage profiles</Link>
                <Link to="/history" className="block rounded px-2 py-1.5 hover:bg-zinc-800">Viewing history</Link>
                <Link to="/account" className="block rounded px-2 py-1.5 hover:bg-zinc-800">Account {isSubscribed ? "· Subscribed" : ""}</Link>
                {user.role === "admin" && <Link to="/admin" className="block rounded px-2 py-1.5 text-yellow-400 hover:bg-zinc-800">Admin dashboard</Link>}
                <button onClick={() => { logout(); nav("/login"); }} className="block w-full rounded px-2 py-1.5 text-left hover:bg-zinc-800">Log out</button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex gap-2">
            <Link to="/login" className="btn-ghost">Log in</Link>
            <Link to="/register" className="btn">Sign up</Link>
          </div>
        )}
      </div>
    </header>
  );
}

export function MainLayout() {
  const { user, profile, loading } = useSession();
  if (loading) return <Spinner className="py-40" />;
  if (user && !profile) return <Navigate to="/profiles" replace />; // pick "who's watching" first
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6"><Outlet /></main>
      <footer className="border-t border-zinc-800 py-6 text-center text-xs text-zinc-500">© {new Date().getFullYear()} Streamify · Sample data</footer>
      <Toast />
    </div>
  );
}

export function AdminLayout() {
  const { user, loading } = useSession();
  const items = [["", "Dashboard"], ["users", "Users"], ["content", "Movies & Series"], ["subscriptions", "Subscriptions"], ["plans", "Plans"], ["payments", "Payments"], ["coupons", "Coupons"], ["reviews", "Reviews"]];
  if (loading) return <Spinner className="py-40" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-zinc-800 bg-zinc-900 p-4 md:w-56 md:border-b-0 md:border-r">
        <Logo />
        <p className="mb-3 mt-1 text-xs text-zinc-500">Admin</p>
        <nav className="flex flex-wrap gap-1 text-sm md:flex-col">
          {items.map(([to, label]) => (
            <NavLink key={to} to={`/admin/${to}`} end={to === ""} className={({ isActive }) => `rounded px-3 py-2 ${isActive ? "bg-red-600 text-white" : "text-zinc-300 hover:bg-zinc-800"}`}>{label}</NavLink>
          ))}
          <Link to="/" className="rounded px-3 py-2 text-zinc-400 hover:bg-zinc-800">← Back to site</Link>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-6"><Outlet /></main>
      <Toast />
    </div>
  );
}

// Wrap routes that need a logged-in user.
export function RequireAuth() {
  const { user, loading } = useSession();
  if (loading) return <Spinner className="py-40" />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
