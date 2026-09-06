import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Phone, Mail, Star, Store } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product-card";
import { fetchProducts, fetchShopBySlug } from "@/lib/catalog";

export const Route = createFileRoute("/shops/$slug")({
  head: ({ params }) => {
    const name = params.slug.replace(/-/g, " ");
    const title = `${name} — Boutique PHONEPAY`;
    const description = `Découvrez le catalogue de la boutique ${name} sur PHONEPAY : smartphones, accessoires et offres vérifiées.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  errorComponent: () => <Missing />,
  notFoundComponent: () => <Missing />,
  component: ShopPage,
});

function Missing() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Boutique introuvable</h1>
        <Button asChild>
          <Link to="/shops">Voir toutes les boutiques</Link>
        </Button>
      </main>
      <SiteFooter />
    </div>
  );
}

function ShopPage() {
  const { slug } = Route.useParams();
  const { data: shop, isLoading } = useQuery({ queryKey: ["shop", slug], queryFn: () => fetchShopBySlug(slug) });
  const { data: products = [] } = useQuery({
    queryKey: ["shop-products", shop?.id],
    enabled: !!shop?.id,
    queryFn: () => fetchProducts({ shopId: shop!.id }),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-10">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!shop) return <Missing />;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <Card className="overflow-hidden p-0">
          <div className="h-32 bg-gradient-brand sm:h-40" />
          <div className="p-6">
            <div className="-mt-16 mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border border-border bg-background shadow-soft">
              <Store className="h-8 w-8 text-brand" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">{shop.name}</h1>
            {shop.description && <p className="mt-2 max-w-2xl text-muted-foreground">{shop.description}</p>}
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-accent text-accent" /> {shop.rating?.toFixed(1) ?? "—"}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {shop.city ?? "—"}, {shop.country ?? ""}
              </span>
              {shop.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-4 w-4" /> {shop.phone}
                </span>
              )}
              {shop.email && (
                <span className="flex items-center gap-1">
                  <Mail className="h-4 w-4" /> {shop.email}
                </span>
              )}
            </div>
          </div>
        </Card>

        <h2 className="mt-10 text-xl font-bold">Produits de la boutique ({products.length})</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
