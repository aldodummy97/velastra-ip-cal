import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

interface UseAuthReadyOptions {
  requireAdmin?: boolean;
}

export function useAuthReady({ requireAdmin = false }: UseAuthReadyOptions = {}) {
  const [isReady, setIsReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  const checkAdmin = useCallback(async (userId: string): Promise<boolean> => {
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    return roles?.some((r) => r.role === "admin") ?? false;
  }, []);

  useEffect(() => {
    let cancelled = false;

    // 1. Restore session from storage first
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (cancelled) return;

      if (!session) {
        setUser(null);
        setIsAdmin(false);
        setIsReady(true);
        return;
      }

      if (requireAdmin) {
        const admin = await checkAdmin(session.user.id);
        if (cancelled) return;
        if (!admin) {
          await supabase.auth.signOut();
          setUser(null);
          setIsAdmin(false);
          setIsReady(true);
          return;
        }
        setIsAdmin(true);
      }

      setUser(session.user);
      setIsReady(true);
    });

    // 2. Listen for subsequent auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (_event === "SIGNED_OUT" || !session) {
        setUser(null);
        setIsAdmin(false);
        return;
      }
      // On token refresh, just update user without re-checking admin
      if (_event === "TOKEN_REFRESHED") {
        setUser((prev) => prev ?? session.user);
        return;
      }
      // For SIGNED_IN after initial ready, update user
      setUser(session.user);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [requireAdmin, checkAdmin]);

  return { user, isReady, isAdmin };
}
