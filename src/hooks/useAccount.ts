import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export function useAccount() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let alive = true;
    const receive = (next: User | null) => {
      if (!alive) return;
      setUser(next);
      setLoading(false);
      setName("");
      setProfileLoaded(false);
      if (next) {
        void supabase.from("profiles").select("display_name").eq("id", next.id).maybeSingle().then(({ data, error }) => {
          if (!alive) return;
          if (!error) setName(data?.display_name ?? "");
          setProfileLoaded(true);
        });
      }
    };
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => receive(session?.user ?? null), 0);
    });
    const finish = async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const hasAuthError = Boolean(params.get("error") || hash.get("error"));
      let session = null;

      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setNotice("That email link has expired or is invalid. Please request a new one on this device.");
        } else {
          session = data.session;
        }
      } else {
        const { data, error } = await supabase.auth.getSession();
        if (error) setNotice("Could not restore your session. Please sign in again.");
        session = data.session;
      }

      if (!alive) return;
      if (hasAuthError) setNotice("That email link has expired or is invalid. Please request a new one.");
      if (code || hasAuthError) {
        params.delete("code"); params.delete("error"); params.delete("error_code"); params.delete("error_description");
        window.history.replaceState({}, "", window.location.pathname + (params.size ? `?${params}` : ""));
      }
      if (session) setNotice("");
      receive(session?.user ?? null);
    };
    void finish();
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);
  return { user, loading, name, setName, notice, setNotice, needsUsername: Boolean(user) && profileLoaded && !name };
}
