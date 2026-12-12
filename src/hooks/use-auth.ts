import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { onAuthStateChanged, signOut as firebaseSignOut, type User as FirebaseUser } from "firebase/auth";
import { supabase } from "@/integrations/supabase/client";
import { auth } from "@/lib/firebase";
import { fetchFirebaseUserRoles } from "@/lib/firebase-store";

export type AppRole = "client" | "vendor" | "admin";
export type AuthProviderKind = "firebase" | "supabase" | null;

export interface AuthState {
  session: Session | null;
  user: User | null;
  firebaseUser: FirebaseUser | null;
  authProvider: AuthProviderKind;
  roles: AppRole[];
  loading: boolean;
}

function toUnifiedUser(fbUser: FirebaseUser): User {
  return {
    id: fbUser.uid,
    aud: "authenticated",
    role: "authenticated",
    email: fbUser.email ?? undefined,
    email_confirmed_at: fbUser.emailVerified ? new Date().toISOString() : undefined,
    phone: fbUser.phoneNumber ?? "",
    confirmed_at: fbUser.emailVerified ? new Date().toISOString() : undefined,
    last_sign_in_at: fbUser.metadata.lastSignInTime ?? new Date().toISOString(),
    app_metadata: { provider: "google", providers: ["google"] },
    user_metadata: {
      full_name: fbUser.displayName ?? fbUser.email?.split("@")[0] ?? "Utilisateur Google",
      avatar_url: fbUser.photoURL ?? undefined,
      provider: "google",
    },
    created_at: fbUser.metadata.creationTime ?? new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export async function signOutAll(): Promise<void> {
  await Promise.allSettled([firebaseSignOut(auth), supabase.auth.signOut()]);
}

export function useAuth(): AuthState & {
  hasRole: (role: AppRole) => boolean;
  primaryRole: AppRole | null;
  signOut: () => Promise<void>;
} {
  const [supabaseSession, setSupabaseSession] = useState<Session | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [supabaseReady, setSupabaseReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const unsubFirebase = onAuthStateChanged(auth, async (fbUser) => {
      if (!mounted) return;
      setFirebaseUser(fbUser);
      setFirebaseReady(true);
      if (fbUser) {
        try {
          const fbRoles = await fetchFirebaseUserRoles(fbUser);
          if (mounted) setRoles(fbRoles);
        } catch {
          if (mounted) setRoles(["client"]);
        }
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      if (!mounted) return;
      setSupabaseSession(s);
      if (s?.user && !auth.currentUser) {
        setTimeout(() => fetchSupabaseRoles(s.user.id), 0);
      } else if (!s?.user && !auth.currentUser) {
        setRoles([]);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSupabaseSession(data.session);
      setSupabaseReady(true);
      if (data.session?.user && !auth.currentUser) {
        fetchSupabaseRoles(data.session.user.id);
      }
    });

    async function fetchSupabaseRoles(uid: string) {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", uid);
      if (mounted && !auth.currentUser) {
        setRoles((data ?? []).map((r) => r.role as AppRole));
      }
    }

    return () => {
      mounted = false;
      unsubFirebase();
      sub.subscription.unsubscribe();
    };
  }, []);

  const authProvider: AuthProviderKind = firebaseUser
    ? "firebase"
    : supabaseSession?.user
      ? "supabase"
      : null;

  const user: User | null = firebaseUser
    ? toUnifiedUser(firebaseUser)
    : (supabaseSession?.user ?? null);

  const loading = !firebaseReady || !supabaseReady;

  const primaryRole: AppRole | null =
    roles.includes("admin") ? "admin" :
    roles.includes("vendor") ? "vendor" :
    roles.includes("client") ? "client" : null;

  return {
    session: supabaseSession,
    user,
    firebaseUser,
    authProvider,
    roles,
    loading,
    hasRole: (r) => roles.includes(r),
    primaryRole,
    signOut: signOutAll,
  };
}
