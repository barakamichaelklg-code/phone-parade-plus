import { createFileRoute, redirect } from "@tanstack/react-router";
import { Store, Users, ShoppingBag, DollarSign } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DashboardShell } from "@/components/dashboard-shell";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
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
  return (
    <DashboardShell title="Administration" subtitle="Vue globale de la plateforme PHONEPAY." badge="Admin">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {STATS.map(({ icon: Icon, label, value }) => (
          <Card key={label} className="p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{label}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-bold">{value}</div>
          </Card>
        ))}
      </div>
      <Card className="mt-6 p-6">
        <h2 className="font-semibold">Modération & gestion</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Validation des boutiques, modération des avis et gestion des commissions — arrivent dans les phases suivantes.
        </p>
      </Card>
    </DashboardShell>
  );
}
