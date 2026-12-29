import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Loader2, UserRound } from "lucide-react";
import { supabase } from "../lib/supabase";

export function UsernameDialog({ user, onName, onSignOut }: { user: User; onName: (name: string) => void; onSignOut: () => void }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const username = value.trim();
    if (username.length < 2) { setMessage("Please enter at least 2 characters."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await supabase.from("profiles").update({ display_name: username }).eq("id", user.id);
      if (error) throw error;
      onName(username);
    } catch {
      setMessage("Could not save your username. Please try again.");
    } finally { setBusy(false); }
  };
  return <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4" role="presentation">
    <section role="dialog" aria-modal="true" aria-labelledby="username-title" className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl">
      <div className="flex items-center justify-center mb-4"><span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 p-3"><UserRound className="text-emerald-400 w-7 h-7" /></span></div>
      <h2 id="username-title" className="text-xl font-semibold text-center mb-2">Choose your username</h2>
      <p className="text-sm text-slate-300 leading-relaxed text-center mb-6">Welcome to OverallADA! Pick a username for your dashboard profile. Your projects and scans stay private to your account.</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm">Username
          <input id="username" autoFocus required minLength={2} maxLength={80} type="text" autoComplete="nickname" value={value} onChange={e => { setValue(e.target.value); setMessage(""); }} aria-invalid={Boolean(message)} aria-describedby={message ? "username-message" : undefined} className="mt-2 w-full rounded-lg bg-slate-950 border border-slate-600 px-4 py-3 text-white focus:outline-none focus:border-emerald-400" />
        </label>
        <button disabled={busy} className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-4 py-3 text-white font-medium transition-colors">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <UserRound size={18} />}Create Profile
        </button>
      </form>
      {message && <p id="username-message" role="alert" aria-live="assertive" className="mt-4 text-sm leading-relaxed text-amber-300">{message}</p>}
      <p className="mt-4 text-center text-sm text-slate-400">Signed in as {user.email} · <button onClick={onSignOut} className="text-slate-200 hover:text-white">Sign out</button></p>
    </section>
  </div>;
}
