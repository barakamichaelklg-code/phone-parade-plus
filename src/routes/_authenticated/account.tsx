import { createFileRoute } from "@tanstack/react-router";
import { ShoppingBag, Heart, MessageSquare, MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DashboardShell } from "@/components/dashboard-shell";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({ meta: [{ title: "Mon compte — PHONEPAY" }] }),
  component: AccountPage,
});

const TILES = [
  { icon: ShoppingBag, title: "Mes commandes", desc: "Suivi et historique" },
  { icon: Heart, title: "Mes favoris", desc: "Produits sauvegardés" },
  { icon: MessageSquare, title: "Mes messages", desc: "Conversations avec les vendeurs" },
  { icon: MapPin, title: "Mes adresses", desc: "Adresses de livraison" },
];

function AccountPage() {
  return (
    <DashboardShell title="Mon espace" subtitle="Bienvenue sur votre espace personnel PHONEPAY." badge="Client">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {TILES.map(({ icon: Icon, title, desc }) => (
          <Card key={title} className="p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-brand cursor-pointer">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
              <Icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-8 p-6">
        <h2 className="font-semibold">Phase 2 à venir</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Catalogue produits, recherche, boutiques et achat — arrivent dans la prochaine phase.
        </p>
      </Card>
    </DashboardShell>
  );
}
