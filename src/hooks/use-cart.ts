import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { PRODUCT_SELECT, productImage, type CatalogProduct } from "@/lib/catalog";
import {
  fetchFirestoreCart,
  removeFirestoreCartItem,
  updateFirestoreCartItem,
  upsertFirestoreCartItem,
} from "@/lib/firebase-store";
import {
  convertCurrency,
  normalizeDisplayCurrency,
  type DisplayCurrency,
} from "@/lib/format";

const CART_SELECT =
  "id, quantity, saved_for_later, product_id, products(id, title, slug, price, currency, stock, shop_id, shops(id, name, slug), product_images(url, sort_order))";

export interface CartItemRow {
  id: string;
  quantity: number;
  saved_for_later: boolean;
  product_id: string;
  products: {
    id: string;
    title: string;
    slug: string;
    price: number;
    currency: string;
    stock: number;
    shop_id: string;
    shops: { id: string; name: string; slug: string } | null;
    product_images: { url: string; sort_order: number }[] | null;
  } | null;
}

export function useCart() {
  const { user, authProvider } = useAuth();
  const qc = useQueryClient();

  const query = useQuery<CartItemRow[]>({
    queryKey: ["cart", user?.id, authProvider],
    enabled: !!user && !!authProvider,
    queryFn: async () => {
      if (!user) return [];
      if (authProvider === "firebase") {
        const docs = await fetchFirestoreCart(user.id);
        return docs.map((d) => ({
          id: d.id,
          quantity: d.quantity,
          saved_for_later: d.savedForLater,
          product_id: d.productId,
          products: {
            id: d.productId,
            title: d.title,
            slug: d.productSlug,
            price: d.price,
            currency: d.currency,
            stock: 99,
            shop_id: d.shopId,
            shops: {
              id: d.shopId,
              name: d.shopName ?? "Boutique PHONEPAY",
              slug: d.shopId,
            },
            product_images: d.imageUrl ? [{ url: d.imageUrl, sort_order: 0 }] : null,
          },
        }));
      }

      const { data, error } = await supabase
        .from("cart_items")
        .select(CART_SELECT)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as CartItemRow[];
    },
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["cart"] });

  const addItem = useMutation({
    mutationFn: async ({ productId, quantity = 1 }: { productId: string; quantity?: number }) => {
      if (!user) throw new Error("auth");

      if (authProvider === "firebase") {
        let prod: CatalogProduct | null = null;
        if (productId.startsWith("pub-")) {
          const res = await fetch(`/api/public-listings?id=${encodeURIComponent(productId)}`, {
            cache: "no-store",
          });
          if (res.ok) {
            const { item } = (await res.json()) as {
              item?: {
                id: string;
                ownerId: string;
                shopName: string;
                title: string;
                price: number;
                currency: string;
                stock: number;
                imageUrl: string;
              };
            };
            if (item) {
              prod = {
                id: item.id,
                title: item.title,
                slug: item.id,
                price: item.price,
                currency: item.currency || "CDF",
                stock: item.stock,
                sales_count: 0,
                shop_id: item.ownerId,
                created_at: new Date().toISOString(),
                product_images: item.imageUrl ? [{ url: item.imageUrl, sort_order: 0 }] : null,
                shops: { id: item.ownerId, name: item.shopName, slug: item.ownerId },
              };
            }
          }
        } else if (productId.startsWith("lst-")) {
          const { doc, getDoc } = await import("firebase/firestore");
          const { db } = await import("@/lib/firebase");
          const snap = await getDoc(doc(db, "vendor_listings", productId));
          if (snap.exists()) {
            const d = snap.data() as Record<string, unknown>;
            prod = {
              id: snap.id,
              title: String(d.title ?? ""),
              slug: snap.id,
              price: Number(d.price ?? 0),
              currency: String(d.currency ?? "CDF"),
              stock: Number(d.stock ?? 0),
              sales_count: 0,
              shop_id: String(d.vendorId ?? ""),
              created_at: new Date().toISOString(),
              product_images: typeof d.imageUrl === "string" ? [{ url: d.imageUrl, sort_order: 0 }] : null,
              shops: { id: String(d.vendorId ?? ""), name: String(d.shopName ?? "Boutique"), slug: String(d.vendorId ?? "") },
            };
          }
        }
        if (!prod) {
          const { data: prodData, error: prodErr } = await supabase
            .from("products")
            .select(PRODUCT_SELECT)
            .eq("id", productId)
            .maybeSingle();
          if (prodErr) throw prodErr;
          prod = prodData as unknown as CatalogProduct | null;
        }
        if (!prod) throw new Error("Produit introuvable");

        await upsertFirestoreCartItem(user.id, {
          productId: prod.id,
          productSlug: prod.slug,
          title: prod.title,
          price: prod.price,
          currency: prod.currency,
          imageUrl: productImage(prod) ?? undefined,
          shopId: prod.shop_id,
          shopName: prod.shops?.name,
          quantity,
        });
        return;
      }

      if (productId.startsWith("lst-") || productId.startsWith("pub-")) {
        throw new Error("Connectez-vous avec Google pour commander une annonce directe.");
      }

      const existing = (query.data ?? []).find((i) => i.product_id === productId && !i.saved_for_later);
      if (existing) {
        const { error } = await supabase
          .from("cart_items")
          .update({ quantity: existing.quantity + quantity })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("cart_items")
          .insert({ user_id: user.id, product_id: productId, quantity });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      invalidate();
      toast.success("Produit ajouté au panier");
    },
    onError: (e: Error) =>
      toast.error(
        e.message === "auth"
          ? "Connectez-vous pour ajouter au panier"
          : e.message || "Impossible d'ajouter au panier",
      ),
  });

  const updateItem = useMutation({
    mutationFn: async ({ id, quantity, saved }: { id: string; quantity?: number; saved?: boolean }) => {
      if (authProvider === "firebase" && user) {
        await updateFirestoreCartItem(user.id, id, {
          quantity,
          savedForLater: saved,
        });
        return;
      }
      const patch: { quantity?: number; saved_for_later?: boolean } = {};
      if (quantity !== undefined) patch.quantity = quantity;
      if (saved !== undefined) patch.saved_for_later = saved;
      const { error } = await supabase.from("cart_items").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const removeItem = useMutation({
    mutationFn: async (id: string) => {
      if (authProvider === "firebase" && user) {
        await removeFirestoreCartItem(user.id, id);
        return;
      }
      const { error } = await supabase.from("cart_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Produit retiré du panier");
    },
  });

  const items = (query.data ?? []).filter((i) => !i.saved_for_later);
  const saved = (query.data ?? []).filter((i) => i.saved_for_later);
  const allUsd =
    items.length > 0 &&
    items.every((i) => normalizeDisplayCurrency(i.products?.currency) === "USD");
  const subtotalCurrency: DisplayCurrency = allUsd ? "USD" : "CDF";
  const subtotal = items.reduce(
    (sum, i) =>
      sum +
      convertCurrency(
        i.products?.price ?? 0,
        i.products?.currency ?? "CDF",
        subtotalCurrency,
      ) *
        i.quantity,
    0,
  );
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return {
    items,
    saved,
    subtotal,
    subtotalCurrency,
    count,
    isLoading: query.isLoading,
    addItem,
    updateItem,
    removeItem,
  };
}
