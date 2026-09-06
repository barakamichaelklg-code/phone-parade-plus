import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal, Search } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ProductCard } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchBrands, fetchCategories, fetchProducts } from "@/lib/catalog";

type ProductSearch = {
  q?: string;
  category?: string;
  brand?: string;
  sort?: string;
  min?: number;
  max?: number;
};

export const Route = createFileRoute("/products/")({
  validateSearch: (search: Record<string, unknown>): ProductSearch => ({
    q: typeof search.q === "string" ? search.q : undefined,
    category: typeof search.category === "string" ? search.category : undefined,
    brand: typeof search.brand === "string" ? search.brand : undefined,
    sort: typeof search.sort === "string" ? search.sort : undefined,
    min: search.min !== undefined ? Number(search.min) : undefined,
    max: search.max !== undefined ? Number(search.max) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Catalogue smartphones & accessoires — PHONEPAY" },
      { name: "description", content: "Parcourez des milliers de smartphones, tablettes, écouteurs et accessoires vendus par les boutiques vérifiées PHONEPAY." },
      { property: "og:title", content: "Catalogue smartphones & accessoires — PHONEPAY" },
      { property: "og:description", content: "Recherchez, filtrez et comparez les meilleures offres téléphonie de la marketplace PHONEPAY." },
    ],
  }),
  component: ProductsPage,
});

const SORTS = [
  { value: "recent", label: "Plus récents" },
  { value: "price_asc", label: "Prix croissant" },
  { value: "price_desc", label: "Prix décroissant" },
  { value: "rating", label: "Mieux notés" },
  { value: "popular", label: "Plus vendus" },
];

function ProductsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/products/" });

  const setSearch = (patch: Partial<ProductSearch>) =>
    navigate({ search: (prev: ProductSearch) => ({ ...prev, ...patch }) });

  const categories = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const brands = useQuery({ queryKey: ["brands"], queryFn: fetchBrands });
  const products = useQuery({
    queryKey: ["products", search],
    queryFn: () =>
      fetchProducts({
        search: search.q,
        category: search.category,
        brand: search.brand,
        sort: search.sort,
        min: search.min,
        max: search.max,
      }),
  });

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <h1 className="text-3xl font-bold tracking-tight">Catalogue</h1>
        <p className="mt-1 text-muted-foreground">Smartphones, tablettes et accessoires des boutiques vérifiées.</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="space-y-4">
            <Card className="p-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <SlidersHorizontal className="h-4 w-4" /> Filtres
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Catégories</p>
                <button
                  className={`block w-full rounded-md px-2 py-1.5 text-left text-sm ${!search.category ? "bg-secondary font-medium" : "hover:bg-secondary/60"}`}
                  onClick={() => setSearch({ category: undefined })}
                >
                  Toutes
                </button>
                {categories.data?.map((c) => (
                  <button
                    key={c.id}
                    className={`block w-full rounded-md px-2 py-1.5 text-left text-sm ${search.category === c.slug ? "bg-secondary font-medium" : "hover:bg-secondary/60"}`}
                    onClick={() => setSearch({ category: c.slug })}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <div className="mt-6 space-y-2">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Marques</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant={!search.brand ? "default" : "outline"} onClick={() => setSearch({ brand: undefined })}>
                    Toutes
                  </Button>
                  {brands.data?.map((b) => (
                    <Button
                      key={b.id}
                      size="sm"
                      variant={search.brand === b.slug ? "default" : "outline"}
                      onClick={() => setSearch({ brand: b.slug })}
                    >
                      {b.name}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Prix (XOF)</p>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    placeholder="Min"
                    defaultValue={search.min}
                    onBlur={(e) => setSearch({ min: e.target.value ? Number(e.target.value) : undefined })}
                  />
                  <Input
                    type="number"
                    placeholder="Max"
                    defaultValue={search.max}
                    onBlur={(e) => setSearch({ max: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
              </div>
            </Card>
          </aside>

          <section>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-56">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Rechercher un produit…"
                  defaultValue={search.q}
                  onChange={(e) => setSearch({ q: e.target.value || undefined })}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {SORTS.map((s) => (
                  <Button
                    key={s.value}
                    size="sm"
                    variant={(search.sort ?? "recent") === s.value ? "secondary" : "ghost"}
                    onClick={() => setSearch({ sort: s.value })}
                  >
                    {s.label}
                  </Button>
                ))}
              </div>
            </div>

            {products.isLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-80 w-full rounded-xl" />
                ))}
              </div>
            ) : products.data?.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {products.data.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <Card className="p-10 text-center text-muted-foreground">Aucun produit ne correspond à votre recherche.</Card>
            )}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
