import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Camera,
  Check,
  Cpu,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneComparisonModal } from "@/components/phone-comparison-modal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ProductCard, type ProductCardData } from "@/components/product-card";
import { ProductMedia } from "@/components/product-media";
import { ProductPrice } from "@/components/product-price";
import { useCart } from "@/hooks/use-cart";
import { fetchBrands, fetchCategories, fetchProducts, type CatalogProduct } from "@/lib/catalog";
import { convertCurrency, formatPrice } from "@/lib/format";
import {
  CAMERA_FEATURE_LABELS,
  extractPhoneSpecs,
  type CameraFeature,
} from "@/lib/smartphone-assets";

export type CatalogSort =
  | "recent"
  | "price_asc"
  | "price_desc"
  | "rating"
  | "popular"
  | "camera_desc";

export interface SmartphoneCatalogFilters {
  q?: string;
  category?: string;
  brands?: string[];
  min?: number;
  max?: number;
  ram?: string[];
  minCameraMp?: number;
  cameraFeatures?: CameraFeature[];
  inStock?: boolean;
  sort?: CatalogSort;
}

export interface SmartphoneCatalogProps {
  filters?: SmartphoneCatalogFilters;
  onFiltersChange?: (next: SmartphoneCatalogFilters) => void;
  defaultCategory?: string;
  showCategoryTabs?: boolean;
  title?: string;
  subtitle?: string;
}

const RAM_OPTIONS = ["4", "6", "8", "12", "16"];
const CAMERA_MP_THRESHOLDS = [
  { value: undefined, label: "Tous" },
  { value: 48, label: "48+ Mpx" },
  { value: 50, label: "50+ Mpx" },
  { value: 108, label: "108+ Mpx" },
  { value: 200, label: "200 Mpx" },
] as const;

const PRICE_PRESETS = [
  { label: "< 500 000 FC", min: undefined, max: 500000 },
  { label: "500k – 1,5M FC", min: 500000, max: 1500000 },
  { label: "1,5M – 3M FC", min: 1500000, max: 3000000 },
  { label: "3 000 000+ FC", min: 3000000, max: undefined },
] as const;

const SORTS: { value: CatalogSort; label: string }[] = [
  { value: "recent", label: "Plus récents" },
  { value: "price_asc", label: "Prix croissant" },
  { value: "price_desc", label: "Prix décroissant" },
  { value: "rating", label: "Mieux notés" },
  { value: "popular", label: "Plus vendus" },
  { value: "camera_desc", label: "Appareil photo (Mpx)" },
];

export function SmartphoneCatalog({
  filters: controlledFilters,
  onFiltersChange,
  defaultCategory = "smartphones",
  showCategoryTabs = true,
  title = "Catalogue smartphones",
  subtitle = "Comparez les modèles par marque, budget, mémoire vive (RAM) et capacités photo.",
}: SmartphoneCatalogProps) {
  const [internalFilters, setInternalFilters] = useState<SmartphoneCatalogFilters>({
    category: defaultCategory,
    sort: "recent",
  });
  const [viewMode, setViewMode] = useState<"grid" | "specs">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [compareList, setCompareList] = useState<CatalogProduct[]>([]);
  const [compareDialogOpen, setCompareDialogOpen] = useState(false);

  const { addItem } = useCart();

  const filters = controlledFilters ?? internalFilters;
  const activeCategory = filters.category;

  const updateFilters = (patch: Partial<SmartphoneCatalogFilters>) => {
    const next: SmartphoneCatalogFilters = { ...filters, ...patch };
    if (onFiltersChange) {
      onFiltersChange(next);
    } else {
      setInternalFilters(next);
    }
  };

  const resetFilters = () => {
    const base: SmartphoneCatalogFilters = {
      category: activeCategory === "all" ? "all" : defaultCategory,
      sort: "recent",
    };
    if (onFiltersChange) {
      onFiltersChange(base);
    } else {
      setInternalFilters(base);
    }
  };

  const categoriesQuery = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const brandsQuery = useQuery({ queryKey: ["brands"], queryFn: fetchBrands });
  const allProductsQuery = useQuery({
    queryKey: ["catalog-all-products"],
    queryFn: () => fetchProducts({}),
  });

  const scopedBaseProducts = useMemo(() => {
    const all = allProductsQuery.data ?? [];
    if (!activeCategory || activeCategory === "all") return all;
    return all.filter((p) => p.categories?.slug === activeCategory);
  }, [allProductsQuery.data, activeCategory]);

  const priceBounds = useMemo(() => {
    if (scopedBaseProducts.length === 0) return { min: 0, max: 5000000 };
    const prices = scopedBaseProducts.map((p) => convertCurrency(p.price, p.currency, "CDF"));
    const min = Math.floor(Math.min(...prices) / 50000) * 50000;
    const max = Math.ceil(Math.max(...prices) / 50000) * 50000;
    return { min, max: Math.max(max, min + 100000) };
  }, [scopedBaseProducts]);

  const facetCounts = useMemo(() => {
    const byBrand = new Map<string, number>();
    const byRam = new Map<string, number>();
    const byCameraFeature = new Map<CameraFeature, number>();
    let inStockCount = 0;

    for (const p of scopedBaseProducts) {
      if (p.brands?.slug) {
        byBrand.set(p.brands.slug, (byBrand.get(p.brands.slug) ?? 0) + 1);
      }
      if (p.stock > 0) inStockCount += 1;
      const specs = extractPhoneSpecs(p);
      if (specs.ramGb !== null) {
        const key = String(specs.ramGb);
        byRam.set(key, (byRam.get(key) ?? 0) + 1);
      }
      for (const feat of specs.cameraFeatures) {
        byCameraFeature.set(feat, (byCameraFeature.get(feat) ?? 0) + 1);
      }
    }

    return { byBrand, byRam, byCameraFeature, inStockCount };
  }, [scopedBaseProducts]);

  const availableBrands = useMemo(() => {
    const allBrands = brandsQuery.data ?? [];
    const selected = new Set(filters.brands ?? []);
    return allBrands.filter((b) => (facetCounts.byBrand.get(b.slug) ?? 0) > 0 || selected.has(b.slug));
  }, [brandsQuery.data, facetCounts.byBrand, filters.brands]);

  const filteredProducts = useMemo(() => {
    const q = filters.q?.trim().toLowerCase();
    const selectedBrands = filters.brands ?? [];
    const selectedRam = filters.ram ?? [];
    const selectedCamFeatures = filters.cameraFeatures ?? [];

    let list = scopedBaseProducts.filter((p) => {
      const specs = extractPhoneSpecs(p);

      if (q) {
        const haystack = [
          p.title,
          p.description,
          p.brands?.name,
          p.shops?.name,
          p.color,
          p.memory,
          specs.ramLabel,
          specs.cameraLabel,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (selectedBrands.length > 0) {
        if (!p.brands?.slug || !selectedBrands.includes(p.brands.slug)) return false;
      }

      const priceInCdf = convertCurrency(p.price, p.currency, "CDF");
      if (filters.min !== undefined && priceInCdf < filters.min) return false;
      if (filters.max !== undefined && priceInCdf > filters.max) return false;

      if (selectedRam.length > 0) {
        if (specs.ramGb === null || !selectedRam.includes(String(specs.ramGb))) return false;
      }

      if (filters.minCameraMp !== undefined) {
        if (specs.cameraMp === null || specs.cameraMp < filters.minCameraMp) return false;
      }

      if (selectedCamFeatures.length > 0) {
        if (!selectedCamFeatures.every((f) => specs.cameraFeatures.includes(f))) return false;
      }

      if (filters.inStock && p.stock <= 0) return false;

      return true;
    });

    const sort = filters.sort ?? "recent";
    list = [...list].sort((a, b) => {
      switch (sort) {
        case "price_asc":
          return convertCurrency(a.price, a.currency, "CDF") - convertCurrency(b.price, b.currency, "CDF");
        case "price_desc":
          return convertCurrency(b.price, b.currency, "CDF") - convertCurrency(a.price, a.currency, "CDF");
        case "rating":
          return (b.rating ?? 0) - (a.rating ?? 0);
        case "popular":
          return (b.sales_count ?? 0) - (a.sales_count ?? 0);
        case "camera_desc":
          return (extractPhoneSpecs(b).cameraMp ?? 0) - (extractPhoneSpecs(a).cameraMp ?? 0);
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

    return list;
  }, [scopedBaseProducts, filters]);

  const toggleBrand = (slug: string) => {
    const current = filters.brands ?? [];
    const next = current.includes(slug) ? current.filter((b) => b !== slug) : [...current, slug];
    updateFilters({ brands: next.length ? next : undefined });
  };

  const toggleRam = (ram: string) => {
    const current = filters.ram ?? [];
    const next = current.includes(ram) ? current.filter((r) => r !== ram) : [...current, ram];
    updateFilters({ ram: next.length ? next : undefined });
  };

  const toggleCameraFeature = (feat: CameraFeature) => {
    const current = filters.cameraFeatures ?? [];
    const next = current.includes(feat) ? current.filter((f) => f !== feat) : [...current, feat];
    updateFilters({ cameraFeatures: next.length ? next : undefined });
  };

  const toggleCompare = (product: ProductCardData) => {
    const full = scopedBaseProducts.find((p) => p.id === product.id) ?? (product as CatalogProduct);
    setCompareList((prev) => {
      if (prev.some((p) => p.id === full.id)) {
        return prev.filter((p) => p.id !== full.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), full];
      }
      return [...prev, full];
    });
  };

  const addCompareProduct = (product: CatalogProduct) => {
    setCompareList((prev) => {
      if (prev.some((p) => p.id === product.id)) return prev;
      if (prev.length >= 3) return [...prev.slice(1), product];
      return [...prev, product];
    });
  };

  const removeCompareProduct = (productId: string) => {
    setCompareList((prev) => prev.filter((x) => x.id !== productId));
  };

  const activeFilterCount =
    (filters.brands?.length ?? 0) +
    (filters.min !== undefined || filters.max !== undefined ? 1 : 0) +
    (filters.ram?.length ?? 0) +
    (filters.minCameraMp !== undefined ? 1 : 0) +
    (filters.cameraFeatures?.length ?? 0) +
    (filters.inStock ? 1 : 0) +
    (filters.q ? 1 : 0);

  const sliderMin = Math.max(priceBounds.min, filters.min ?? priceBounds.min);
  const sliderMax = Math.min(priceBounds.max, filters.max ?? priceBounds.max);

  const filterPanelContent = (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Marque</h3>
          {filters.brands?.length ? (
            <button
              type="button"
              onClick={() => updateFilters({ brands: undefined })}
              className="text-xs font-medium text-brand hover:underline"
            >
              Tout voir
            </button>
          ) : null}
        </div>
        <div className="space-y-2.5">
          {availableBrands.map((b) => {
            const count = facetCounts.byBrand.get(b.slug) ?? 0;
            const checked = (filters.brands ?? []).includes(b.slug);
            const inputId = `brand-filter-${b.slug}`;
            return (
              <div key={b.id} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Checkbox
                    id={inputId}
                    checked={checked}
                    onCheckedChange={() => toggleBrand(b.slug)}
                  />
                  <Label htmlFor={inputId} className="cursor-pointer text-sm font-normal">
                    {b.name}
                  </Label>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <Separator />

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Prix (FC)</h3>
          {(filters.min !== undefined || filters.max !== undefined) && (
            <button
              type="button"
              onClick={() => updateFilters({ min: undefined, max: undefined })}
              className="text-xs font-medium text-brand hover:underline"
            >
              Effacer
            </button>
          )}
        </div>
        <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground tabular-nums">
          <span>{formatPrice(sliderMin, "CDF")}</span>
          <span>{formatPrice(sliderMax, "CDF")}</span>
        </div>
        <Slider
          min={priceBounds.min}
          max={priceBounds.max}
          step={50000}
          value={[sliderMin, sliderMax]}
          onValueChange={([nextMin, nextMax]) => {
            updateFilters({
              min: nextMin <= priceBounds.min ? undefined : nextMin,
              max: nextMax >= priceBounds.max ? undefined : nextMax,
            });
          }}
          aria-label="Fourchette de prix"
        />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor="price-min" className="sr-only">
              Prix minimum
            </Label>
            <Input
              id="price-min"
              type="number"
              min={0}
              step={50000}
              placeholder="Min"
              className="h-9 tabular-nums"
              value={filters.min ?? ""}
              onChange={(e) => {
                const raw = e.target.value;
                updateFilters({ min: raw ? Math.max(0, Number(raw)) : undefined });
              }}
            />
          </div>
          <div>
            <Label htmlFor="price-max" className="sr-only">
              Prix maximum
            </Label>
            <Input
              id="price-max"
              type="number"
              min={0}
              step={50000}
              placeholder="Max"
              className="h-9 tabular-nums"
              value={filters.max ?? ""}
              onChange={(e) => {
                const raw = e.target.value;
                updateFilters({ max: raw ? Math.max(0, Number(raw)) : undefined });
              }}
            />
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const active = filters.min === preset.min && filters.max === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  updateFilters(
                    active
                      ? { min: undefined, max: undefined }
                      : { min: preset.min, max: preset.max },
                  )
                }
                className={`rounded-md border px-2 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                  active
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-background text-foreground hover:bg-secondary"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <Separator />

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Cpu className="h-4 w-4 text-brand" />
            Mémoire vive (RAM)
          </h3>
          {filters.ram?.length ? (
            <button
              type="button"
              onClick={() => updateFilters({ ram: undefined })}
              className="text-xs font-medium text-brand hover:underline"
            >
              Effacer
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {RAM_OPTIONS.map((gb) => {
            const count = facetCounts.byRam.get(gb) ?? 0;
            const active = (filters.ram ?? []).includes(gb);
            return (
              <button
                key={gb}
                type="button"
                disabled={count === 0 && !active}
                onClick={() => toggleRam(gb)}
                aria-pressed={active}
                className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-xs font-medium tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  active
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-background text-foreground hover:bg-secondary"
                }`}
              >
                <span>{gb} Go</span>
                <span className={active ? "text-brand-foreground/80" : "text-muted-foreground"}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Separator />

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Camera className="h-4 w-4 text-brand" />
            Appareil photo
          </h3>
          {(filters.minCameraMp !== undefined || filters.cameraFeatures?.length) && (
            <button
              type="button"
              onClick={() => updateFilters({ minCameraMp: undefined, cameraFeatures: undefined })}
              className="text-xs font-medium text-brand hover:underline"
            >
              Effacer
            </button>
          )}
        </div>

        <p className="mb-2 text-xs font-medium text-muted-foreground">Capteur principal minimum</p>
        <div className="grid grid-cols-2 gap-1.5">
          {CAMERA_MP_THRESHOLDS.map((t) => {
            const active = filters.minCameraMp === t.value;
            return (
              <button
                key={t.label}
                type="button"
                onClick={() => updateFilters({ minCameraMp: t.value })}
                aria-pressed={active}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                  active
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-background text-foreground hover:bg-secondary"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <p className="mb-2 mt-4 text-xs font-medium text-muted-foreground">Optiques et vidéo</p>
        <div className="space-y-2.5">
          {(Object.keys(CAMERA_FEATURE_LABELS) as CameraFeature[]).map((feat) => {
            const count = facetCounts.byCameraFeature.get(feat) ?? 0;
            const checked = (filters.cameraFeatures ?? []).includes(feat);
            const id = `cam-feat-${feat}`;
            return (
              <div key={feat} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Checkbox
                    id={id}
                    checked={checked}
                    disabled={count === 0 && !checked}
                    onCheckedChange={() => toggleCameraFeature(feat)}
                  />
                  <Label htmlFor={id} className="cursor-pointer text-xs font-normal leading-tight">
                    {CAMERA_FEATURE_LABELS[feat]}
                  </Label>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <Separator />

      <div className="flex items-center justify-between gap-2">
        <div>
          <Label htmlFor="instock-switch" className="text-sm font-medium">
            En stock uniquement
          </Label>
          <p className="text-xs text-muted-foreground tabular-nums">
            {facetCounts.inStockCount} disponibles
          </p>
        </div>
        <Switch
          id="instock-switch"
          checked={!!filters.inStock}
          onCheckedChange={(checked) => updateFilters({ inStock: checked || undefined })}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">{subtitle}</p>
        </div>
        {activeFilterCount > 0 && (
          <Button variant="outline" size="sm" onClick={resetFilters} className="self-start md:self-auto">
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Réinitialiser ({activeFilterCount})
          </Button>
        )}
      </div>

      {showCategoryTabs && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-4">
          <button
            type="button"
            onClick={() => updateFilters({ category: "all" })}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              activeCategory === "all" || !activeCategory
                ? "bg-primary text-primary-foreground"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            Toutes catégories
          </button>
          {(categoriesQuery.data ?? []).map((cat) => {
            const active = activeCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateFilters({ category: cat.slug })}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block">
          <Card className="sticky top-20 p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <SlidersHorizontal className="h-4 w-4 text-brand" />
                Filtres techniques
              </span>
              {activeFilterCount > 0 && (
                <span className="text-xs font-medium text-brand tabular-nums">
                  {activeFilterCount} actif{activeFilterCount > 1 ? "s" : ""}
                </span>
              )}
            </div>
            {filterPanelContent}
          </Card>
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-56 flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9 pr-8"
                placeholder="Rechercher un modèle, capteur 200 Mpx, 12 Go RAM…"
                value={filters.q ?? ""}
                onChange={(e) => updateFilters({ q: e.target.value || undefined })}
              />
              {filters.q && (
                <button
                  type="button"
                  aria-label="Effacer la recherche"
                  onClick={() => updateFilters({ q: undefined })}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="lg:hidden">
                  <SlidersHorizontal className="mr-2 h-4 w-4" />
                  Filtres
                  {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80 overflow-y-auto">
                <SheetHeader className="mb-4">
                  <SheetTitle>Filtres techniques</SheetTitle>
                </SheetHeader>
                {filterPanelContent}
              </SheetContent>
            </Sheet>

            <div className="flex items-center gap-2">
              <Select
                value={filters.sort ?? "recent"}
                onValueChange={(v) => updateFilters({ sort: v as CatalogSort })}
              >
                <SelectTrigger className="w-48" aria-label="Trier par">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORTS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="hidden items-center rounded-md border border-border bg-background p-0.5 sm:flex">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Vue grille"
                  className={`rounded-sm p-1.5 transition-colors ${
                    viewMode === "grid"
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("specs")}
                  aria-label="Vue fiches techniques"
                  className={`rounded-sm p-1.5 transition-colors ${
                    viewMode === "specs"
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <span className="tabular-nums">
              {filteredProducts.length} résultat{filteredProducts.length > 1 ? "s" : ""}
              {activeCategory === "smartphones" ? " dans Smartphones" : ""}
            </span>

            {compareList.length > 0 && (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setCompareDialogOpen(true)}
                  className="h-8 border-brand/50 text-foreground"
                >
                  Comparer ({compareList.length}/3)
                </Button>
                <button
                  type="button"
                  onClick={() => setCompareList([])}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Vider
                </button>
              </div>
            )}
          </div>

          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {filters.brands?.map((slug) => {
                const label = availableBrands.find((b) => b.slug === slug)?.name ?? slug;
                return (
                  <ActiveFilterTag
                    key={`b-${slug}`}
                    label={`Marque : ${label}`}
                    onRemove={() => toggleBrand(slug)}
                  />
                );
              })}
              {(filters.min !== undefined || filters.max !== undefined) && (
                <ActiveFilterTag
                  label={`Prix : ${filters.min ? formatPrice(filters.min, "CDF") : "0 FC"} – ${
                    filters.max ? formatPrice(filters.max, "CDF") : "Max"
                  }`}
                  onRemove={() => updateFilters({ min: undefined, max: undefined })}
                />
              )}
              {filters.ram?.map((gb) => (
                <ActiveFilterTag
                  key={`ram-${gb}`}
                  label={`RAM : ${gb} Go`}
                  onRemove={() => toggleRam(gb)}
                />
              ))}
              {filters.minCameraMp !== undefined && (
                <ActiveFilterTag
                  label={`Capteur : ${filters.minCameraMp}+ Mpx`}
                  onRemove={() => updateFilters({ minCameraMp: undefined })}
                />
              )}
              {filters.cameraFeatures?.map((feat) => (
                <ActiveFilterTag
                  key={`feat-${feat}`}
                  label={CAMERA_FEATURE_LABELS[feat]}
                  onRemove={() => toggleCameraFeature(feat)}
                />
              ))}
              {filters.inStock && (
                <ActiveFilterTag
                  label="En stock uniquement"
                  onRemove={() => updateFilters({ inStock: undefined })}
                />
              )}
            </div>
          )}

          {allProductsQuery.isError ? (
            <Card className="flex flex-col items-center gap-3 p-10 text-center">
              <p className="font-semibold text-foreground">
                Impossible de charger le catalogue pour le moment.
              </p>
              <Button variant="outline" onClick={() => allProductsQuery.refetch()}>
                Réessayer
              </Button>
            </Card>
          ) : allProductsQuery.isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-88 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <Card className="flex flex-col items-center gap-3 p-12 text-center">
              <p className="text-base font-semibold text-foreground">
                Aucun smartphone ne correspond à ces critères.
              </p>
              <p className="max-w-md text-sm text-muted-foreground">
                Essayez d'élargir la fourchette de prix, de réduire le seuil de mégapixels ou de réinitialiser les filtres.
              </p>
              <Button onClick={resetFilters} className="mt-1 bg-gradient-brand text-brand-foreground">
                <RotateCcw className="mr-2 h-4 w-4" />
                Réinitialiser les filtres
              </Button>
            </Card>
          ) : viewMode === "grid" ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  compared={compareList.some((c) => c.id === p.id)}
                  onToggleCompare={toggleCompare}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((p) => {
                const specs = extractPhoneSpecs(p);
                const compared = compareList.some((c) => c.id === p.id);
                return (
                  <Card key={p.id} className="flex flex-col gap-4 p-4 shadow-soft sm:flex-row sm:items-center">
                    <Link to="/products/$slug" params={{ slug: p.slug }} className="shrink-0">
                      <ProductMedia
                        product={p}
                        className="aspect-[4/3] w-full rounded-lg sm:w-44"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">{p.brands?.name ?? "PHONEPAY"}</span>
                        <span aria-hidden="true">·</span>
                        <span>{p.shops?.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1 tabular-nums">
                          <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                          {p.rating?.toFixed(1) ?? "—"}
                        </span>
                      </div>

                      <Link to="/products/$slug" params={{ slug: p.slug }}>
                        <h3 className="text-lg font-semibold text-foreground hover:text-brand">
                          {p.title}
                        </h3>
                      </Link>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-5">
                        <div>
                          <span className="text-muted-foreground">CPU : </span>
                          <span className="font-semibold">{specs.cpuLabel ?? "—"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">RAM : </span>
                          <span className="font-semibold tabular-nums">{specs.ramLabel ?? "—"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Caméra : </span>
                          <span className="font-semibold tabular-nums">
                            {specs.cameraMp ? `${specs.cameraMp} Mpx` : "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Batterie : </span>
                          <span className="font-semibold tabular-nums">
                            {specs.batteryMah ? `${specs.batteryMah} mAh` : specs.batteryLabel ?? "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Écran : </span>
                          <span className="font-semibold">{specs.screenLabel ?? "—"}</span>
                        </div>
                      </div>

                      {specs.cameraLabel && (
                        <p className="text-xs text-muted-foreground">{specs.cameraLabel}</p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-border/60 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <ProductPrice amount={p.price} currency={p.currency} size="md" align="right" />
                        <div className="mt-0.5 text-xs tabular-nums">
                          {p.stock > 0 ? (
                            <span className="text-muted-foreground">{p.stock} en stock</span>
                          ) : (
                            <span className="font-medium text-destructive">Rupture</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={compared ? "default" : "outline"}
                          onClick={() => toggleCompare(p)}
                        >
                          {compared && <Check className="mr-1 h-3.5 w-3.5" />}
                          Comparer
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          className="bg-gradient-brand text-brand-foreground"
                          disabled={p.stock === 0 || addItem.isPending}
                          onClick={() => addItem.mutate({ productId: p.id })}
                        >
                          <ShoppingCart className="mr-1.5 h-4 w-4" />
                          Ajouter
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {compareList.length > 0 && !compareDialogOpen && (
        <div className="fixed inset-x-4 bottom-3 z-40 mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-xl border border-border bg-background/95 px-4 py-2.5 shadow-brand backdrop-blur">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
            <span className="shrink-0 text-xs font-semibold text-muted-foreground tabular-nums">
              {compareList.length}/3 :
            </span>
            {compareList.map((p) => (
              <span
                key={p.id}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-secondary/70 px-2 py-1 text-xs font-medium text-foreground"
              >
                <span className="max-w-32 truncate">{p.title}</span>
                <button
                  type="button"
                  aria-label={`Retirer ${p.title}`}
                  onClick={() => removeCompareProduct(p.id)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareList([])}
              className="hidden text-xs text-muted-foreground hover:text-foreground sm:inline"
            >
              Effacer
            </button>
            <Button
              type="button"
              size="sm"
              onClick={() => setCompareDialogOpen(true)}
              className="h-8 bg-gradient-brand text-xs text-brand-foreground whitespace-nowrap"
            >
              Comparer ({compareList.length})
            </Button>
          </div>
        </div>
      )}

      <PhoneComparisonModal
        open={compareDialogOpen}
        onOpenChange={setCompareDialogOpen}
        products={compareList}
        availableProducts={allProductsQuery.data ?? []}
        onAddProduct={addCompareProduct}
        onRemoveProduct={removeCompareProduct}
        onClearAll={() => {
          setCompareList([]);
          setCompareDialogOpen(false);
        }}
      />
    </div>
  );
}

function ActiveFilterTag({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/70 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-secondary whitespace-nowrap"
    >
      <span>{label}</span>
      <X className="h-3 w-3 text-muted-foreground" />
    </button>
  );
}
