"use client";

import { createBrowserClient } from "@/lib/supabase/client";
import { supabaseConfig } from "@/lib/supabase/config";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function LoginForm({ authError = "" }: { authError?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const supabase = createBrowserClient();

    if (!supabase) {
      setMessage("Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY first.");
      setLoading(false);
      return;
    }

    if (mode === "signup") {
      const siteUrl = supabaseConfig.siteUrl || window.location.origin;
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${siteUrl}/auth/callback`,
        },
      });
      setMessage(error ? error.message : "Check your email to confirm your account.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage(error.message);
      } else {
        router.push("/");
        router.refresh();
      }
    }
    setLoading(false);
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60">
        <div className="mb-7 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-sm font-black text-white">BF</div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">BossFeb</h1>
            <p className="text-xs text-slate-400">Client work management</p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          <button type="button" onClick={() => setMode("signin")} className={`h-9 rounded-md text-xs font-bold ${mode === "signin" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>
            Sign in
          </button>
          <button type="button" onClick={() => setMode("signup")} className={`h-9 rounded-md text-xs font-bold ${mode === "signup" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>
            Create account
          </button>
        </div>

        {mode === "signup" && (
          <label className="mb-4 block text-xs font-bold text-slate-600">
            Full name
            <input value={fullName} onChange={(event) => setFullName(event.target.value)} required className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-400" />
          </label>
        )}

        <label className="mb-4 block text-xs font-bold text-slate-600">
          Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-400" />
        </label>

        <label className="block text-xs font-bold text-slate-600">
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-400" />
        </label>

        {(message || authError) && (
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
            {authError || message}
          </p>
        )}

        <button disabled={loading} className="mt-6 h-11 w-full rounded-lg bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {loading ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
    </main>
  );
}
