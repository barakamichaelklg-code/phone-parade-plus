import { supabase } from "@/integrations/supabase/client";
import { convertCurrency } from "@/lib/format";
import { SLUG_IMAGE_FALLBACK, extractPhoneSpecs, type CameraFeature } from "@/lib/smartphone-assets";

export const PRODUCT_SELECT =
  "id, title, slug, description, price, compare_at_price, currency, stock, color, memory, ram, warranty_months, rating, sales_count, is_featured, category_id, brand_id, shop_id, created_at, product_images(url, sort_order), shops(id, name, slug, city, country, rating), brands(id, name, slug), categories(id, name, slug)";

export interface CatalogProduct {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  price: number;
  compare_at_price?: number | null;
  currency: string;
  stock: number;
  color?: string | null;
  memory?: string | null;
  ram?: string | null;
  warranty_months?: number | null;
  rating?: number | null;
  sales_count: number;
  is_featured?: boolean;
  category_id?: string | null;
  brand_id?: string | null;
  shop_id: string;
  created_at: string;
  cpu?: string | null;
  camera_mp?: number | null;
  camera_specs?: string | null;
  camera_features?: string[] | null;
  screen?: string | null;
  battery?: string | null;
  weight_g?: number | null;
  dimensions?: string | null;
  product_images?: { url: string; sort_order: number }[] | null;
  shops?: { id: string; name: string; slug: string; city?: string | null; country?: string | null; rating?: number | null } | null;
  brands?: { id: string; name: string; slug: string } | null;
  categories?: { id: string; name: string; slug: string } | null;
}

export type CatalogFilters = {
  search?: string;
  category?: string;
  brand?: string;
  brands?: string[];
  min?: number;
  max?: number;
  ram?: string[];
  minCameraMp?: number;
  cameraFeatures?: CameraFeature[];
  inStock?: boolean;
  sort?: string;
};

export async function fetchCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, icon, sort_order")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchBrands() {
  const { data, error } = await supabase.from("brands").select("id, name, slug").order("name");
  if (error) throw error;
  return data ?? [];
}

export async function fetchShops() {
  const { data, error } = await supabase
    .from("shops")
    .select("id, name, slug, description, city, country, rating, logo_url, banner_url")
    .eq("status", "active")
    .order("rating", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchShopBySlug(slug: string) {
  const { data, error } = await supabase
    .from("shops")
    .select("id, name, slug, description, city, country, rating, logo_url, banner_url, phone, email, address")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchProducts(
  filters: CatalogFilters & { shopId?: string; featured?: boolean; limit?: number } = {},
): Promise<CatalogProduct[]> {
  let q = supabase.from("products").select(PRODUCT_SELECT).eq("is_active", true);

  if (filters.search) q = q.ilike("title", `%${filters.search}%`);
  if (filters.shopId) q = q.eq("shop_id", filters.shopId);
  if (filters.featured) q = q.eq("is_featured", true);
  if (filters.min !== undefined) q = q.gte("price", filters.min);
  if (filters.max !== undefined) q = q.lte("price", filters.max);

  if (filters.category) {
    const { data: cat } = await supabase.from("categories").select("id").eq("slug", filters.category).maybeSingle();
    if (cat) q = q.eq("category_id", cat.id);
  }
  if (filters.brand) {
    const { data: brand } = await supabase.from("brands").select("id").eq("slug", filters.brand).maybeSingle();
    if (brand) q = q.eq("brand_id", brand.id);
  }

  switch (filters.sort) {
    case "price_asc":
      q = q.order("price", { ascending: true });
      break;
    case "price_desc":
      q = q.order("price", { ascending: false });
      break;
    case "rating":
      q = q.order("rating", { ascending: false, nullsFirst: false });
      break;
    case "popular":
      q = q.order("sales_count", { ascending: false });
      break;
    default:
      q = q.order("created_at", { ascending: false });
  }

  if (filters.limit) q = q.limit(filters.limit);

  const { data, error } = await q;
  if (error) throw error;

  let items = (data ?? []) as unknown as CatalogProduct[];

  if (typeof window !== "undefined" && !filters.shopId && !filters.featured) {
    const extraItems: CatalogProduct[] = [];

    try {
      const { fetchActiveVendorListings } = await import("@/lib/firebase-store");
      const vendorDocs = await fetchActiveVendorListings(40);
      for (const v of vendorDocs) {
        extraItems.push({
          id: v.id,
          title: v.title,
          slug: v.id,
          description: v.description ?? null,
          price: v.price,
          currency: v.currency || "CDF",
          stock: v.stock,
          ram: v.ram ?? null,
          memory: v.memory ?? null,
          camera_specs: v.camera ?? null,
          sales_count: 0,
          rating: 5,
          shop_id: v.vendorId,
          created_at: v.createdAt ? v.createdAt.toISOString() : new Date().toISOString(),
          product_images: v.imageUrl ? [{ url: v.imageUrl, sort_order: 0 }] : null,
          shops: { id: v.vendorId, name: v.shopName, slug: v.vendorId },
          brands: { id: v.brand.toLowerCase(), name: v.brand, slug: v.brand.toLowerCase() },
          categories: { id: "smartphones", name: "Smartphones", slug: "smartphones" },
        });
      }
    } catch {
      // Keep catalog functional even if Firestore query is unavailable
    }

    try {
      const res = await fetch("/api/public-listings", { cache: "no-store" });
      if (res.ok) {
        const payload = (await res.json()) as {
          items?: {
            id: string;
            ownerId: string;
            shopName: string;
            title: string;
            brand: string;
            price: number;
            currency: string;
            stock: number;
            ram?: string;
            memory?: string;
            camera?: string;
            description?: string;
            imageUrl: string;
            createdAt: string;
          }[];
        };
        for (const p of payload.items ?? []) {
          extraItems.push({
            id: p.id,
            title: p.title,
            slug: p.id,
            description: p.description ?? null,
            price: p.price,
            currency: p.currency || "CDF",
            stock: p.stock,
            ram: p.ram ?? null,
            memory: p.memory ?? null,
            camera_specs: p.camera ?? null,
            sales_count: 0,
            rating: 5,
            shop_id: p.ownerId,
            created_at: p.createdAt || new Date().toISOString(),
            product_images: p.imageUrl ? [{ url: p.imageUrl, sort_order: 0 }] : null,
            shops: { id: p.ownerId, name: p.shopName, slug: p.ownerId },
            brands: { id: p.brand.toLowerCase(), name: p.brand, slug: p.brand.toLowerCase() },
            categories: { id: "smartphones", name: "Smartphones", slug: "smartphones" },
          });
        }
      }
    } catch {
      // Keep catalog functional even if public-listings fetch fails
    }

    const filteredExtra = extraItems.filter((item) => {
      if (filters.search && !item.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
      const priceInCdf = convertCurrency(item.price, item.currency, "CDF");
      if (filters.min !== undefined && priceInCdf < filters.min) return false;
      if (filters.max !== undefined && priceInCdf > filters.max) return false;
      if (filters.brand && item.brands?.slug !== filters.brand.toLowerCase()) return false;
      return true;
    });
    items = [...filteredExtra, ...items];
  }

  if (filters.brands && filters.brands.length > 0) {
    items = items.filter((p) => p.brands?.slug && filters.brands!.includes(p.brands.slug));
  }
  if (filters.inStock) {
    items = items.filter((p) => p.stock > 0);
  }
  if (filters.ram && filters.ram.length > 0) {
    items = items.filter((p) => {
      const specs = extractPhoneSpecs(p);
      return specs.ramGb !== null && filters.ram!.includes(String(specs.ramGb));
    });
  }
  if (filters.minCameraMp !== undefined) {
    items = items.filter((p) => {
      const specs = extractPhoneSpecs(p);
      return specs.cameraMp !== null && specs.cameraMp >= filters.minCameraMp!;
    });
  }
  if (filters.cameraFeatures && filters.cameraFeatures.length > 0) {
    items = items.filter((p) => {
      const specs = extractPhoneSpecs(p);
      return filters.cameraFeatures!.every((f) => specs.cameraFeatures.includes(f));
    });
  }
  if (filters.sort === "camera_desc") {
    items = [...items].sort((a, b) => {
      const mpA = extractPhoneSpecs(a).cameraMp ?? 0;
      const mpB = extractPhoneSpecs(b).cameraMp ?? 0;
      return mpB - mpA;
    });
  }

  return items;
}

export async function fetchProductBySlug(slug: string) {
  if (typeof window !== "undefined" && slug.startsWith("pub-")) {
    try {
      const res = await fetch(`/api/public-listings?id=${encodeURIComponent(slug)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const { item } = (await res.json()) as {
          item?: {
            id: string;
            ownerId: string;
            shopName: string;
            title: string;
            brand: string;
            price: number;
            currency: string;
            stock: number;
            ram?: string;
            memory?: string;
            camera?: string;
            description?: string;
            imageUrl: string;
            createdAt: string;
          };
        };
        if (item) {
          return {
            id: item.id,
            title: item.title,
            slug: item.id,
            description: item.description ?? null,
            price: item.price,
            currency: item.currency || "CDF",
            stock: item.stock,
            ram: item.ram ?? null,
            memory: item.memory ?? null,
            camera_specs: item.camera ?? null,
            sales_count: 0,
            rating: 5,
            shop_id: item.ownerId,
            created_at: item.createdAt || new Date().toISOString(),
            product_images: item.imageUrl ? [{ url: item.imageUrl, sort_order: 0 }] : null,
            shops: { id: item.ownerId, name: item.shopName, slug: item.ownerId },
            brands: { id: item.brand.toLowerCase(), name: item.brand, slug: item.brand.toLowerCase() },
            categories: { id: "smartphones", name: "Smartphones", slug: "smartphones" },
          } as CatalogProduct & { sku?: string | null; dimensions?: string | null; weight_g?: number | null; video_url?: string | null; views_count?: number };
        }
      }
    } catch {
      // Fall through
    }
  }

  if (typeof window !== "undefined" && slug.startsWith("lst-")) {
    try {
      const { doc, getDoc } = await import("firebase/firestore");
      const { db } = await import("@/lib/firebase");
      const snap = await getDoc(doc(db, "vendor_listings", slug));
      if (snap.exists()) {
        const d = snap.data() as Record<string, unknown>;
        return {
          id: snap.id,
          title: String(d.title ?? ""),
          slug: snap.id,
          description: typeof d.description === "string" ? d.description : null,
          price: Number(d.price ?? 0),
          currency: String(d.currency ?? "CDF"),
          stock: Number(d.stock ?? 0),
          ram: typeof d.ram === "string" ? d.ram : null,
          memory: typeof d.memory === "string" ? d.memory : null,
          camera_specs: typeof d.camera === "string" ? d.camera : null,
          sales_count: 0,
          rating: 5,
          shop_id: String(d.vendorId ?? ""),
          created_at: new Date().toISOString(),
          product_images: typeof d.imageUrl === "string" ? [{ url: d.imageUrl, sort_order: 0 }] : null,
          shops: { id: String(d.vendorId ?? ""), name: String(d.shopName ?? "Boutique"), slug: String(d.vendorId ?? "") },
          brands: { id: String(d.brand ?? "").toLowerCase(), name: String(d.brand ?? "Smartphone"), slug: String(d.brand ?? "").toLowerCase() },
          categories: { id: "smartphones", name: "Smartphones", slug: "smartphones" },
        } as CatalogProduct & { sku?: string | null; dimensions?: string | null; weight_g?: number | null; video_url?: string | null; views_count?: number };
      }
    } catch {
      // Fall through to Supabase lookup
    }
  }

  const { data, error } = await supabase
    .from("products")
    .select(
      "id, title, slug, description, price, compare_at_price, currency, stock, color, memory, ram, warranty_months, rating, sales_count, is_featured, category_id, brand_id, shop_id, created_at, sku, dimensions, weight_g, video_url, views_count, product_images(url, sort_order), shops(id, name, slug, city, country, rating), brands(id, name, slug), categories(id, name, slug)",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data as (CatalogProduct & { sku?: string | null; dimensions?: string | null; weight_g?: number | null; video_url?: string | null; views_count?: number }) | null;
}

export async function fetchReviews(productId: string) {
  if (productId.startsWith("lst-") || productId.startsWith("pub-")) {
    return [];
  }
  const { data, error } = await supabase
    .from("reviews")
    .select("id, rating, comment, created_at, user_id")
    .eq("product_id", productId)
    .eq("is_approved", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export function productImage(p: {
  slug?: string | null;
  product_images?: { url: string; sort_order: number }[] | null;
}): string | null {
  if (p.slug && SLUG_IMAGE_FALLBACK[p.slug]) {
    return SLUG_IMAGE_FALLBACK[p.slug];
  }
  const imgs = [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const url = imgs[0]?.url;
  if (!url || url.includes("picsum.photos")) return null;
  return url;
}
