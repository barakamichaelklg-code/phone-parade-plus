import { supabase } from "@/integrations/supabase/client";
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
