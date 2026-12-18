import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import api, { errMsg } from "../api.js";
import { useSession } from "../Session.jsx";

function AuthForm({ mode }) {
  const isLogin = mode === "login";
  const { user, login, selectProfile, loading } = useSession();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (!loading && user && !busy) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post(`/auth/${isLogin ? "login" : "register"}`, form);
      const profiles = await login(data.token, data.user);
      if (data.user.role === "admin" && isLogin) return nav("/admin");
      if (profiles.length === 1) {
        selectProfile(profiles[0]._id);
        nav("/");
      } else nav("/profiles");
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <Link to="/" className="block text-center text-2xl font-extrabold text-red-500">VELORA</Link>
        <h1 className="text-lg font-semibold">{isLogin ? "Welcome back" : "Create your account"}</h1>
        {!isLogin && <input className="input" placeholder="Full name" value={form.name} onChange={set("name")} required minLength={2} />}
        <input className="input" type="email" placeholder="Email" value={form.email} onChange={set("email")} required autoComplete="email" />
        <input className="input" type="password" placeholder="Password (min 6 characters)" value={form.password} onChange={set("password")} required minLength={6} autoComplete={isLogin ? "current-password" : "new-password"} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Log in" : "Sign up"}</button>
        <p className="text-center text-sm text-zinc-400">
          {isLogin ? <>New here? <Link to="/register" className="text-red-400">Create an account</Link></> : <>Already registered? <Link to="/login" className="text-red-400">Log in</Link></>}
        </p>
      </form>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
