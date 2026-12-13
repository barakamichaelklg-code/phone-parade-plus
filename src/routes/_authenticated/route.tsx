import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { auth } from "@/lib/firebase";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    await auth.authStateReady();
    if (auth.currentUser) {
      return { user: auth.currentUser };
    }
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      const next =
        location.pathname === "/vendor" ? ("/vendor" as const) : ("/account" as const);
      throw redirect({ to: "/auth", search: { next } });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
