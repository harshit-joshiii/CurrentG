"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export type UserRole = "driver" | "host";

interface AuthRoleState {
  isAuthenticated: boolean;
  isHost: boolean;
  role: UserRole | null;
  userId: string | null;
  authChecked: boolean;
}

function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

function parseRole(raw: unknown): UserRole | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "host") return "host";
  if (normalized === "driver") return "driver";
  return null;
}

export function useAuthRole(): AuthRoleState {
  const [state, setState] = useState<AuthRoleState>(() => ({
    isAuthenticated: false,
    isHost: false,
    role: null,
    userId: null,
    authChecked: !hasSupabaseConfig(),
  }));

  useEffect(() => {
    if (!hasSupabaseConfig()) {
      return;
    }

    const supabase = createClient();
    let active = true;

    async function applySession(session: Session | null) {
      if (!active) return;

      if (!session?.user) {
        setState({
          isAuthenticated: false,
          isHost: false,
          role: null,
          userId: null,
          authChecked: true,
        });
        return;
      }

      const metaRole = parseRole(session.user.user_metadata?.role);
      const initialRole: UserRole = metaRole ?? "driver";

      setState({
        isAuthenticated: true,
        isHost: initialRole === "host",
        role: initialRole,
        userId: session.user.id,
        authChecked: true,
      });

      // Refine against public.profiles (authoritative source when present)
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .maybeSingle();

        if (!active) return;
        const profileRole = parseRole(
          (profile as { role?: string } | null)?.role
        );
        if (profileRole && profileRole !== initialRole) {
          setState({
            isAuthenticated: true,
            isHost: profileRole === "host",
            role: profileRole,
            userId: session.user.id,
            authChecked: true,
          });
        }
      } catch {
        // Keep metadata-derived role if profiles query fails or table is restricted
      }
    }

    supabase.auth
      .getSession()
      .then(({ data }) => applySession(data.session))
      .catch(() => {
        if (!active) return;
        setState((prev) => ({ ...prev, authChecked: true }));
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void applySession(session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return state;
}
