import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { auth } from "@/lib/firebase";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const authRedirect =
      location.pathname === "/admin"
        ? ({ to: "/auth", search: { next: "/admin" as const } })
        : ({ to: "/auth" });
    await auth.authStateReady();
    if (auth.currentUser) {
      return { user: auth.currentUser };
    }
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect(authRedirect);
    return { user: data.user };
  },
  component: () => <Outlet />,
});
