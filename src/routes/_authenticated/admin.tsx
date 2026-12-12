import { useEffect, useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ShieldAlert, ShieldCheck, ShieldOff, Store, Users, ShoppingBag, DollarSign, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DashboardShell } from "@/components/dashboard-shell";
import { supabase } from "@/integrations/supabase/client";
import { auth } from "@/lib/firebase";
import {
  DEFAULT_ACTIVE_REASON,
  DEFAULT_LOCKDOWN_REASON,
  fetchFirebaseUserRoles,
  setSystemStatus,
} from "@/lib/firebase-store";
import { useAuth } from "@/hooks/use-auth";
import { useAppStatus } from "@/hooks/use-app-status";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    await auth.authStateReady();
    if (auth.currentUser) {
      const fbRoles = await fetchFirebaseUserRoles(auth.currentUser);
      if (!fbRoles.includes("admin")) {
        throw redirect({ to: "/account" });
      }
      return;
    }

    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth", search: { next: "/admin" } });
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id);
    if (!roles?.some((r) => r.role === "admin")) {
      throw redirect({ to: "/account" });
    }
  },
  head: () => ({ meta: [{ title: "Administration — PHONEPAY" }] }),
  component: AdminDashboard,
});

const STATS = [
  { icon: Store, label: "Boutiques", value: "0" },
  { icon: Users, label: "Utilisateurs", value: "0" },
  { icon: ShoppingBag, label: "Commandes", value: "0" },
  { icon: DollarSign, label: "Revenus globaux", value: "0 XOF" },
];

function AdminDashboard() {
  const { user, authProvider } = useAuth();
  const appStatus = useAppStatus();
  const [reasonInput, setReasonInput] = useState(DEFAULT_LOCKDOWN_REASON);
  const [pendingAction, setPendingAction] = useState<"activate" | "deactivate" | null>(null);

  useEffect(() => {
    if (!appStatus.isActive && appStatus.reason) {
      setReasonInput(appStatus.reason);
    }
  }, [appStatus.isActive, appStatus.reason]);

  async function handleToggleApp(nextActive: boolean) {
    if (!user || authProvider !== "firebase") {
      toast.error("Connectez-vous avec Google (Firebase) pour commander l'état système.");
      return;
    }

    setPendingAction(nextActive ? "activate" : "deactivate");
    try {
      const targetReason = nextActive
        ? DEFAULT_ACTIVE_REASON
        : reasonInput.trim() || DEFAULT_LOCKDOWN_REASON;
      await setSystemStatus(user.id, nextActive, targetReason);
      toast.success(
        nextActive
          ? "Application activée — l'accès public est rétabli."
          : "Application désactivée — mode protection cyberattaque activé.",
      );
    } catch (error) {
      console.error(error);
      toast.error("Impossible de modifier l'état de l'application.");
    } finally {
      setPendingAction(null);
    }
  }

  const formattedUpdatedAt = appStatus.updatedAt
    ? new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "short",
        timeStyle: "medium",
      }).format(appStatus.updatedAt)
    : "État initial";

  return (
    <DashboardShell title="Administration" subtitle="Contrôle de sécurité et gestion globale de PHONEPAY." badge="Admin">
      <Card className="border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Contrôle d'urgence de l'application
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Désactivez immédiatement l'accès public en cas de cyberattaque ou réactivez la plateforme une fois sécurisée.
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${
              appStatus.isActive
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            }`}
          >
            {appStatus.isActive ? (
              <ShieldCheck className="h-4 w-4 shrink-0" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0" />
            )}
            <span>
              {appStatus.loading
                ? "Vérification en cours…"
                : appStatus.isActive
                  ? "Application active · Accès public ouvert"
                  : "Application désactivée · Protection cyberattaque"}
            </span>
          </div>
        </div>

        <div className="mt-5 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="lockdown-reason">
              Message affiché aux visiteurs lorsque l'application est désactivée
            </Label>
            <Input
              id="lockdown-reason"
              value={reasonInput}
              maxLength={300}
              onChange={(e) => setReasonInput(e.target.value)}
              placeholder={DEFAULT_LOCKDOWN_REASON}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
              <span>Dernière mise à jour : {formattedUpdatedAt}</span>
              <span>{reasonInput.length}/300 caractères</span>
            </div>
          </div>

          {authProvider !== "firebase" && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Pour activer ou désactiver l'application dans Firestore, veuillez vous{" "}
              <Link to="/auth" search={{ next: "/admin" }} className="font-semibold underline">
                connecter avec Google
              </Link>
              .
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Button
              type="button"
              size="lg"
              disabled={pendingAction !== null || appStatus.loading || !appStatus.isActive}
              onClick={() => handleToggleApp(false)}
              className="min-h-12 bg-red-600 px-6 font-semibold text-white hover:bg-red-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {pendingAction === "deactivate" ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <ShieldOff className="mr-2 h-5 w-5" />
              )}
              Désactiver l'application
            </Button>

            <Button
              type="button"
              size="lg"
              disabled={pendingAction !== null || appStatus.loading || appStatus.isActive}
              onClick={() => handleToggleApp(true)}
              className="min-h-12 bg-emerald-600 px-6 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {pendingAction === "activate" ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <ShieldCheck className="mr-2 h-5 w-5" />
              )}
              Activer l'application
            </Button>
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {STATS.map(({ icon: Icon, label, value }) => (
          <Card key={label} className="border border-border p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{label}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums">{value}</div>
          </Card>
        ))}
      </div>

      <Card className="mt-6 border border-border p-6">
        <h2 className="font-semibold">Modération & gestion</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Validation des boutiques, modération des avis et gestion des commissions de la marketplace PHONEPAY.
        </p>
      </Card>
    </DashboardShell>
  );
}
