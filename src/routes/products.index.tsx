import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import {
  SmartphoneCatalog,
  type CatalogSort,
  type SmartphoneCatalogFilters,
} from "@/components/smartphone-catalog";
import type { CameraFeature } from "@/lib/smartphone-assets";

type ProductSearch = {
  q?: string;
  category?: string;
  brand?: string;
  ram?: string;
  cameraMp?: number;
  cameraFeatures?: string;
  inStock?: boolean;
  sort?: CatalogSort;
  min?: number;
  max?: number;
};

const VALID_SORTS = new Set<CatalogSort>([
  "recent",
  "price_asc",
  "price_desc",
  "rating",
  "popular",
  "camera_desc",
]);

export const Route = createFileRoute("/products/")({
  validateSearch: (search: Record<string, unknown>): ProductSearch => ({
    q: typeof search.q === "string" && search.q ? search.q : undefined,
    category: typeof search.category === "string" && search.category ? search.category : undefined,
    brand: typeof search.brand === "string" && search.brand ? search.brand : undefined,
    ram:
      typeof search.ram === "string" && search.ram
        ? search.ram
        : typeof search.ram === "number" && !Number.isNaN(search.ram)
          ? String(search.ram)
          : undefined,
    cameraMp:
      search.cameraMp !== undefined && !Number.isNaN(Number(search.cameraMp))
        ? Number(search.cameraMp)
        : undefined,
    cameraFeatures:
      typeof search.cameraFeatures === "string" && search.cameraFeatures
        ? search.cameraFeatures
        : undefined,
    inStock: search.inStock === true || search.inStock === "true" ? true : undefined,
    sort:
      typeof search.sort === "string" && VALID_SORTS.has(search.sort as CatalogSort)
        ? (search.sort as CatalogSort)
        : undefined,
    min:
      search.min !== undefined && search.min !== "" && !Number.isNaN(Number(search.min))
        ? Number(search.min)
        : undefined,
    max:
      search.max !== undefined && search.max !== "" && !Number.isNaN(Number(search.max))
        ? Number(search.max)
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Catalogue smartphones & accessoires — PHONEPAY" },
      {
        name: "description",
        content:
          "Filtrez notre catalogue de smartphones par marque, fourchette de prix, RAM et caractéristiques photo sur PHONEPAY.",
      },
      { property: "og:title", content: "Catalogue smartphones & accessoires — PHONEPAY" },
      {
        property: "og:description",
        content:
          "Comparez les smartphones par marque, prix, RAM et appareil photo sur PHONEPAY.",
      },
    ],
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/products/" });

  const catalogFilters: SmartphoneCatalogFilters = {
    q: search.q,
    category: search.category ?? (search.q ? "all" : "smartphones"),
    brands: search.brand ? search.brand.split(",").filter(Boolean) : undefined,
    ram: search.ram ? search.ram.split(",").filter(Boolean) : undefined,
    minCameraMp: search.cameraMp,
    cameraFeatures: search.cameraFeatures
      ? (search.cameraFeatures.split(",").filter(Boolean) as CameraFeature[])
      : undefined,
    inStock: search.inStock,
    min: search.min,
    max: search.max,
    sort: search.sort ?? "recent",
  };

  const handleFiltersChange = (next: SmartphoneCatalogFilters) => {
    navigate({
      search: {
        q: next.q || undefined,
        category: next.category || undefined,
        brand: next.brands?.length ? next.brands.join(",") : undefined,
        ram: next.ram?.length ? next.ram.join(",") : undefined,
        cameraMp: next.minCameraMp,
        cameraFeatures: next.cameraFeatures?.length ? next.cameraFeatures.join(",") : undefined,
        inStock: next.inStock ? true : undefined,
        min: next.min,
        max: next.max,
        sort: next.sort && next.sort !== "recent" ? next.sort : undefined,
      },
      replace: true,
    });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <SmartphoneCatalog
          filters={catalogFilters}
          onFiltersChange={handleFiltersChange}
          defaultCategory="smartphones"
          showCategoryTabs
        />
      </main>
      <SiteFooter />
    </div>
  );
}
