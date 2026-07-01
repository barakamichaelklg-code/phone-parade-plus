import { createFileRoute } from "@tanstack/react-router";
import { Package, TrendingUp, Users, MessageSquare, Store } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DashboardShell } from "@/components/dashboard-shell";

export const Route = createFileRoute("/_authenticated/vendor")({
  head: () => ({ meta: [{ title: "Dashboard vendeur — PHONEPAY" }] }),
  component: VendorDashboard,
});

const STATS = [
  { icon: TrendingUp, label: "Revenus (mois)", value: "0 XOF" },
  { icon: Package, label: "Produits", value: "0" },
  { icon: Users, label: "Clients", value: "0" },
  { icon: MessageSquare, label: "Messages", value: "0" },
];

function VendorDashboard() {
  return (
    <DashboardShell title="Espace vendeur" subtitle="Gérez votre boutique, vos produits et vos commandes." badge="Vendeur">
      <div className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
      <Card className="p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Store className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold">Créez votre boutique</h2>
            <p className="text-sm text-muted-foreground">
              La création de boutique et l'ajout de produits arrivent dans la Phase 2.
            </p>
          </div>
        </div>
      </Card>
    </DashboardShell>
  );
}
