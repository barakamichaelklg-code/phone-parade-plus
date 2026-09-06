import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Star, Store } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchShops } from "@/lib/catalog";

export const Route = createFileRoute("/shops/")({
  head: () => ({
    meta: [
      { title: "Boutiques vérifiées — PHONEPAY" },
      { name: "description", content: "Découvrez les boutiques partenaires PHONEPAY : vendeurs vérifiés de smartphones, tablettes et accessoires." },
      { property: "og:title", content: "Boutiques vérifiées — PHONEPAY" },
      { property: "og:description", content: "Parcourez les vendeurs vérifiés de la marketplace PHONEPAY et leurs catalogues." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopsPage,
});

function ShopsPage() {
  const { data: shops = [], isLoading } = useQuery({ queryKey: ["shops"], queryFn: fetchShops });

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Boutiques partenaires</h1>
        <p className="mt-2 text-muted-foreground">Des vendeurs vérifiés, notés par la communauté PHONEPAY.</p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)
            : shops.map((s) => (
                <Link key={s.id} to="/shops/$slug" params={{ slug: s.slug }}>
                  <Card className="h-full overflow-hidden p-0 shadow-soft transition-all hover:-translate-y-1 hover:shadow-brand">
                    <div className="h-24 bg-gradient-brand" />
                    <div className="p-5">
                      <div className="-mt-12 mb-3 flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-background shadow-soft">
                        <Store className="h-6 w-6 text-brand" />
                      </div>
                      <h2 className="font-semibold">{s.name}</h2>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
                      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" /> {s.city ?? "—"}, {s.country ?? ""}
                        </span>
                        <span className="flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-accent text-accent" /> {s.rating?.toFixed(1) ?? "—"}
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
