import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

const CART_SELECT =
  "id, quantity, saved_for_later, product_id, products(id, title, slug, price, currency, stock, shop_id, shops(id, name, slug), product_images(url, sort_order))";

export function useCart() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["cart", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cart_items")
        .select(CART_SELECT)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["cart"] });

  const addItem = useMutation({
    mutationFn: async ({ productId, quantity = 1 }: { productId: string; quantity?: number }) => {
      if (!user) throw new Error("auth");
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
      toast.error(e.message === "auth" ? "Connectez-vous pour ajouter au panier" : "Impossible d'ajouter au panier"),
  });

  const updateItem = useMutation({
    mutationFn: async ({ id, quantity, saved }: { id: string; quantity?: number; saved?: boolean }) => {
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
  const subtotal = items.reduce((sum, i) => sum + (i.products?.price ?? 0) * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return { items, saved, subtotal, count, isLoading: query.isLoading, addItem, updateItem, removeItem };
}
