import { supabase } from "@/integrations/supabase/client";

export const PRODUCT_SELECT =
  "id, title, slug, description, price, compare_at_price, currency, stock, color, memory, ram, warranty_months, rating, sales_count, is_featured, category_id, brand_id, shop_id, created_at, product_images(url, sort_order), shops(id, name, slug, city, country, rating), brands(id, name, slug), categories(id, name, slug)";

export type CatalogFilters = {
  search?: string;
  category?: string;
  brand?: string;
  min?: number;
  max?: number;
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

export async function fetchProducts(filters: CatalogFilters & { shopId?: string; featured?: boolean; limit?: number }) {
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
  return data ?? [];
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
  return data;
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

export function productImage(p: { product_images?: { url: string; sort_order: number }[] | null }) {
  const imgs = [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  return imgs[0]?.url ?? "https://picsum.photos/seed/phonepay/900/900";
}
