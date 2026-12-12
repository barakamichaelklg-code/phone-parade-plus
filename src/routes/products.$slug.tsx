import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Star, ShieldCheck, Truck, Store, Minus, Plus, ShoppingCart, ArrowLeftRight } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ProductMedia } from "@/components/product-media";
import { PhoneComparisonModal } from "@/components/phone-comparison-modal";
import { fetchProductBySlug, fetchProducts, fetchReviews, productImage, type CatalogProduct } from "@/lib/catalog";
import { formatPrice, formatDate } from "@/lib/format";
import { useCart } from "@/hooks/use-cart";
import { extractPhoneSpecs } from "@/lib/smartphone-assets";

export const Route = createFileRoute("/products/$slug")({
  head: ({ params }) => {
    const name = params.slug.replace(/-/g, " ");
    const title = `${name} — PHONEPAY`;
    const description = `Découvrez ${name} sur PHONEPAY : prix, caractéristiques, garantie et avis clients vérifiés.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  errorComponent: () => <Fallback message="Impossible de charger ce produit." />,
  notFoundComponent: () => <Fallback message="Ce produit est introuvable." />,
  component: ProductDetail,
});

function Fallback({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">{message}</h1>
        <Button asChild>
          <Link to="/products">Retour au catalogue</Link>
        </Button>
      </main>
      <SiteFooter />
    </div>
  );
}

function ProductDetail() {
  const { slug } = Route.useParams();
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareList, setCompareList] = useState<CatalogProduct[]>([]);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const p = await fetchProductBySlug(slug);
      if (!p) throw notFound();
      return p;
    },
  });

  const { data: catalogSmartphones = [] } = useQuery({
    queryKey: ["catalog-smartphones-compare"],
    queryFn: () => fetchProducts({ category: "smartphones" }),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", product?.id],
    enabled: !!product?.id,
    queryFn: () => fetchReviews(product!.id),
  });

  if (isLoading || !product) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mx-auto grid max-w-7xl flex-1 gap-8 px-4 py-10 md:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const images = [...(product.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const resolvedPrimary = productImage(product);
  const gallery = images.length ? images.map((i) => i.url) : resolvedPrimary ? [resolvedPrimary] : [];
  const phoneSpecs = extractPhoneSpecs(product);
  const specs: [string, string | number | null | undefined][] = [
    ["Marque", product.brands?.name],
    ["Catégorie", product.categories?.name],
    ["Processeur (CPU)", phoneSpecs.cpuLabel],
    ["RAM", phoneSpecs.ramLabel ?? product.ram],
    ["Stockage", product.memory],
    ["Appareil photo", phoneSpecs.cameraLabel ?? product.camera_specs],
    ["Écran", phoneSpecs.screenLabel ?? product.screen],
    ["Batterie", phoneSpecs.batteryLabel ?? product.battery],
    ["Couleur", product.color],
    ["Poids", product.weight_g ? `${product.weight_g} g` : null],
    ["Dimensions", product.dimensions],
    ["Garantie", product.warranty_months ? `${product.warranty_months} mois` : null],
    ["Référence", product.sku],
  ];

  const openComparison = () => {
    const other = catalogSmartphones.find((p) => p.id !== product.id);
    setCompareList(other ? [product, other] : [product]);
    setCompareOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <nav className="mb-6 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Accueil</Link>
          <span className="mx-2">/</span>
          <Link to="/products" className="hover:text-foreground">Catalogue</Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{product.title}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="overflow-hidden rounded-xl border border-border bg-secondary">
              {gallery[active] ? (
                <img
                  src={gallery[active]}
                  alt={product.title}
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <ProductMedia product={product} className="aspect-[4/3] w-full" loading="eager" />
              )}
            </div>
            {gallery.length > 1 && (
              <div className="mt-3 flex gap-3">
                {gallery.map((url, i) => (
                  <button
                    key={url}
                    onClick={() => setActive(i)}
                    aria-label={`Image ${i + 1}`}
                    className={`h-20 w-20 overflow-hidden rounded-lg border-2 ${i === active ? "border-brand" : "border-border"}`}
                  >
                    <img src={url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <h1 className="text-3xl font-bold tracking-tight">{product.title}</h1>
            <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-accent text-accent" />
                {product.rating?.toFixed(1) ?? "—"} ({reviews.length} avis)
              </span>
              {product.shops && (
                <Link to="/shops/$slug" params={{ slug: product.shops.slug }} className="flex items-center gap-1 hover:text-foreground">
                  <Store className="h-4 w-4" /> {product.shops.name}
                </Link>
              )}
            </div>

            <div className="mt-6 flex items-end gap-3">
              <span className="text-3xl font-bold">{formatPrice(product.price, product.currency)}</span>
              {product.compare_at_price && (
                <span className="pb-1 text-muted-foreground line-through">
                  {formatPrice(product.compare_at_price, product.currency)}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm">
              {product.stock > 0 ? (
                <span className="text-brand">En stock ({product.stock} disponibles)</span>
              ) : (
                <span className="text-destructive">Rupture de stock</span>
              )}
            </p>

            {product.description && <p className="mt-4 text-muted-foreground">{product.description}</p>}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-lg border border-border">
                <Button variant="ghost" size="icon" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Réduire">
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-10 text-center font-semibold">{qty}</span>
                <Button variant="ghost" size="icon" onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))} aria-label="Augmenter">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <Button
                size="lg"
                className="bg-gradient-brand text-brand-foreground shadow-brand hover:opacity-90"
                disabled={product.stock === 0 || addItem.isPending}
                onClick={() => addItem.mutate({ productId: product.id, quantity: qty })}
              >
                <ShoppingCart className="mr-2 h-4 w-4" /> Ajouter au panier
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/cart">Voir le panier</Link>
              </Button>
              {product.categories?.slug === "smartphones" && (
                <Button type="button" size="lg" variant="outline" onClick={openComparison}>
                  <ArrowLeftRight className="mr-2 h-4 w-4" /> Comparer
                </Button>
              )}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Card className="flex items-center gap-3 p-4">
                <ShieldCheck className="h-5 w-5 text-brand" />
                <span className="text-sm">Garantie {product.warranty_months ?? 12} mois</span>
              </Card>
              <Card className="flex items-center gap-3 p-4">
                <Truck className="h-5 w-5 text-brand" />
                <span className="text-sm">Livraison rapide & suivie</span>
              </Card>
            </div>
          </div>
        </div>

        <Separator className="my-10" />

        <section className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="mb-4 text-xl font-bold">Caractéristiques</h2>
            <Card className="divide-y divide-border p-0">
              {specs
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between px-4 py-3 text-sm">
                    <span className="text-muted-foreground">{k}</span>
                    <span className="font-medium">{v}</span>
                  </div>
                ))}
            </Card>
          </div>
          <div>
            <h2 className="mb-4 text-xl font-bold">Avis clients</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun avis pour le moment.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((r) => (
                  <Card key={r.id} className="p-4">
                    <div className="flex items-center gap-1 text-accent">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-accent" />
                      ))}
                    </div>
                    {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
                    <p className="mt-2 text-xs text-muted-foreground">{formatDate(r.created_at)}</p>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
      <PhoneComparisonModal
        open={compareOpen}
        onOpenChange={setCompareOpen}
        products={compareList}
        availableProducts={catalogSmartphones}
        onAddProduct={(p) =>
          setCompareList((prev) =>
            prev.some((x) => x.id === p.id) || prev.length >= 3 ? prev : [...prev, p],
          )
        }
        onRemoveProduct={(id) => setCompareList((prev) => prev.filter((x) => x.id !== id))}
        onClearAll={() => {
          setCompareList([]);
          setCompareOpen(false);
        }}
      />
    </div>
  );
}
