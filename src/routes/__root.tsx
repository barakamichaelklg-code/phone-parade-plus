import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { ShieldAlert, Shield } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { onAuthStateChanged } from "firebase/auth";
import { auth, testConnection } from "@/lib/firebase";
import { useAppStatus } from "@/hooks/use-app-status";
import { useAuth } from "@/hooks/use-auth";
import { useAdminSession } from "@/hooks/use-admin-session";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page introuvable</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          La page recherchée n'existe pas ou a été déplacée.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Cette page n'a pas pu se charger
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Quelque chose s'est mal passé. Essayez de rafraîchir ou revenez à l'accueil.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Réessayer
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Accueil
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "PHONEPAY — Achetez, vendez et discutez en toute sécurité" },
      { name: "description", content: "PHONEPAY est la marketplace n°1 des smartphones et accessoires téléphoniques. Milliers de boutiques, paiement sécurisé, livraison rapide." },
      { name: "author", content: "PHONEPAY" },
      { property: "og:title", content: "PHONEPAY — Achetez, vendez et discutez en toute sécurité" },
      { property: "og:description", content: "PHONEPAY est la marketplace n°1 des smartphones et accessoires téléphoniques. Milliers de boutiques, paiement sécurisé, livraison rapide." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "PHONEPAY — Achetez, vendez et discutez en toute sécurité" },
      { name: "twitter:description", content: "PHONEPAY est la marketplace n°1 des smartphones et accessoires téléphoniques. Milliers de boutiques, paiement sécurisé, livraison rapide." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/55f0addc-ffad-4086-8237-700374a51ecc/id-preview-97a628db--a290b291-1376-4a89-a0c7-292ff561ccb1.lovable.app-1782894011209.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/55f0addc-ffad-4086-8237-700374a51ecc/id-preview-97a628db--a290b291-1376-4a89-a0c7-292ff561ccb1.lovable.app-1782894011209.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const appStatus = useAppStatus();
  const { hasRole, loading: authLoading } = useAuth();
  const { isPasswordAdmin } = useAdminSession();

  useEffect(() => {
    void testConnection();
    const unsubFb = onAuthStateChanged(auth, () => {
      router.invalidate();
      queryClient.invalidateQueries();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => {
      unsubFb();
      sub.subscription.unsubscribe();
    };
  }, [router, queryClient]);

  const isAdmin = hasRole("admin") || isPasswordAdmin;
  const isControlRoute = pathname.startsWith("/admin") || pathname.startsWith("/auth");
  const showLockdownScreen = !appStatus.isActive && !isControlRoute && !authLoading && !isAdmin;

  return (
    <QueryClientProvider client={queryClient}>
      {!appStatus.isActive && isAdmin && !pathname.startsWith("/admin") && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-700 bg-red-600 px-4 py-2 text-sm text-white">
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Application désactivée pour le public (mode protection cyberattaque).</span>
          </div>
          <Button asChild size="sm" variant="secondary" className="h-8 whitespace-nowrap shrink-0">
            <Link to="/admin">
              <Shield className="mr-1.5 h-3.5 w-3.5" />
              Contrôle Admin
            </Link>
          </Button>
        </div>
      )}

      {!appStatus.isActive && !isControlRoute && authLoading ? (
        <main className="flex min-h-screen items-center justify-center bg-background px-4">
          <p className="text-sm text-muted-foreground">Vérification de l'accès…</p>
        </main>
      ) : showLockdownScreen ? (
        <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
          <div className="w-full max-w-lg rounded-xl border border-red-200 bg-card p-8 text-center dark:border-red-900/60">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
              Application temporairement désactivée
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {appStatus.reason}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild variant="outline" size="sm" className="whitespace-nowrap shrink-0">
                <Link to="/admin">
                  <Shield className="mr-1.5 h-4 w-4" />
                  Accès Administrateur
                </Link>
              </Button>
            </div>
          </div>
        </main>
      ) : (
        <Outlet />
      )}
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}
