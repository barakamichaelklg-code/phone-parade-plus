import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShoppingBag, Heart, Camera, MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DashboardShell } from "@/components/dashboard-shell";
import { useAuth } from "@/hooks/use-auth";
import { fetchFirestoreOrders } from "@/lib/firebase-store";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({ meta: [{ title: "Mon compte — PHONEPAY" }] }),
  component: AccountPage,
});

const TILES = [
  { icon: Camera, title: "Publier un produit", desc: "Ajouter marchandise & photo", to: "/vendor" },
  { icon: ShoppingBag, title: "Mes commandes", desc: "Suivi et historique", to: "#orders" },
  { icon: Heart, title: "Catalogue", desc: "Smartphones & filtres", to: "/products" },
  { icon: MapPin, title: "Mon panier", desc: "Finaliser vos achats", to: "/cart" },
] as const;

function AccountPage() {
  const { user, authProvider } = useAuth();
  const displayName = String(user?.user_metadata?.full_name ?? "").trim();
  const providerLabel = authProvider === "firebase" ? "Google (Firebase)" : "Supabase";
  const subtitle = user?.email
    ? displayName
      ? `Connecté en tant que ${displayName} · ${user.email} · ${providerLabel}`
      : `Connecté avec ${user.email} · ${providerLabel}`
    : "Bienvenue sur votre espace personnel PHONEPAY.";

  const ordersQuery = useQuery({
    queryKey: ["orders", user?.id, authProvider],
    enabled: !!user && !!authProvider,
    queryFn: async () => {
      if (!user) return [];
      if (authProvider === "firebase") {
        const docs = await fetchFirestoreOrders(user.id);
        return docs.map((d) => ({
          id: d.id,
          orderNumber: d.orderNumber,
          status: d.status,
          totalAmount: d.totalAmount,
          currency: d.currency,
          summary: d.itemsSummary,
        }));
      }
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, status, total_amount, currency")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((o) => ({
        id: String(o.id),
        orderNumber: String(o.order_number),
        status: String(o.status ?? "pending"),
        totalAmount: Number(o.total_amount ?? 0),
        currency: String(o.currency ?? "CDF"),
        summary: "",
      }));
    },
  });

  return (
    <DashboardShell title="Mon espace" subtitle={subtitle} badge="Client">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {TILES.map(({ icon: Icon, title, desc, to }) => (
          <Link key={title} to={to === "#orders" ? "/account" : to} className="block">
            <Card className="p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-brand cursor-pointer">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
            </Card>
          </Link>
        ))}
      </div>

      <Card id="orders" className="mt-8 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Historique de commandes</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Commandes synchronisées sur {providerLabel}.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/products">Explorer les smartphones</Link>
          </Button>
        </div>

        <div className="mt-5">
          {ordersQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Chargement de vos commandes…</p>
          ) : (ordersQuery.data?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucune commande enregistrée pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {ordersQuery.data!.map((order) => (
                <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="font-semibold text-foreground">{order.orderNumber}</div>
                    {order.summary && (
                      <div className="text-xs text-muted-foreground">{order.summary}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="text-xs font-medium text-muted-foreground">{order.status}</span>
                    <span className="font-bold text-foreground">
                      {formatPrice(order.totalAmount, order.currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </DashboardShell>
  );
}
