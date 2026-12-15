"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
export default function LoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(form: FormData) {
    setError(""); setLoading(true);
    try {
      const response = await fetch("/api/admin/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: form.get("password") }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Login failed.");
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.assign(next?.startsWith("/admin") && next !== "/admin/login" ? next : "/admin");
    } catch (e) { setError(e instanceof Error ? e.message : "Login failed."); setLoading(false); }
  }
  return <main className="grid min-h-screen place-items-center px-5">
    <form action={submit} className="w-full max-w-sm rounded-3xl border border-[#e8dfd5] bg-white p-7 shadow-sm">
      <a href="/" className="inline-flex items-center gap-1 text-sm text-[#75685e]"><ArrowLeft size={16} /> Storefront</a>
      <h1 className="mt-5 font-serif text-3xl font-semibold">Owner sign in</h1>
      <p className="mt-2 text-sm text-[#75685e]">Enter your bakery admin password.</p>
      <label className="mt-6 block text-sm font-semibold">Password<input required name="password" type="password" autoComplete="current-password" className="mt-2 w-full rounded-xl border border-[#ded3c7] p-3" /></label>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <button disabled={loading} className="mt-5 w-full rounded-full bg-[#a94727] py-3 font-semibold text-white transition-colors hover:bg-[#8e391f] disabled:opacity-60">{loading ? "Signing in…" : "Sign in to kitchen"}</button>
    </form>
  </main>;
}
