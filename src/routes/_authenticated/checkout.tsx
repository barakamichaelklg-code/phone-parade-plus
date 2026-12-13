import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CreditCard, Loader2 } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  convertCurrency,
  formatPrice,
  normalizeDisplayCurrency,
  PAYMENT_METHOD_LABELS,
  type DisplayCurrency,
} from "@/lib/format";
import { productImage } from "@/lib/catalog";
import { clearFirestoreActiveCart, createFirestoreOrder } from "@/lib/firebase-store";

const SHIPPING_CDF = 5000;
const SHIPPING_USD = 5;

type PaymentMethod =
  | "mobile_money"
  | "orange_money"
  | "airtel_money"
  | "mpesa"
  | "visa"
  | "mastercard"
  | "paypal"
  | "stripe"
  | "cash_on_delivery";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({
    meta: [
      { title: "Paiement sécurisé — PHONEPAY" },
      { name: "description", content: "Finalisez votre commande PHONEPAY : adresse de livraison, mode de paiement et confirmation." },
      { property: "og:title", content: "Paiement sécurisé — PHONEPAY" },
      { property: "og:description", content: "Réglez vos achats par Mobile Money, carte bancaire ou à la livraison." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { user, authProvider } = useAuth();
  const { items, subtotal, subtotalCurrency } = useCart();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    address_line: "",
    city: "",
    country: "Côte d'Ivoire",
    postal_code: "",
  });
  const [method, setMethod] = useState<PaymentMethod>("mobile_money");
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const shippingAmount = items.length
    ? subtotalCurrency === "USD"
      ? SHIPPING_USD
      : SHIPPING_CDF
    : 0;
  const total = subtotal + shippingAmount;

  const placeOrder = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Non connecté");
      if (!items.length) throw new Error("Panier vide");

      const byShop = new Map<string, typeof items>();
      for (const it of items) {
        const shopId = it.products?.shop_id;
        if (!shopId) continue;
        byShop.set(shopId, [...(byShop.get(shopId) ?? []), it]);
      }

      if (authProvider === "firebase") {
        const created: string[] = [];
        for (const [shopId, shopItems] of byShop) {
          const shopAllUsd = shopItems.every(
            (i) => normalizeDisplayCurrency(i.products?.currency) === "USD",
          );
          const shopCurrency: DisplayCurrency = shopAllUsd ? "USD" : "CDF";
          const shopShipping = shopCurrency === "USD" ? SHIPPING_USD : SHIPPING_CDF;
          const sub = shopItems.reduce(
            (s, i) =>
              s +
              convertCurrency(
                i.products?.price ?? 0,
                i.products?.currency ?? "CDF",
                shopCurrency,
              ) *
                i.quantity,
            0,
          );
          const orderNumber = `PP-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;
          const itemsSummary = shopItems
            .map((i) => `${i.quantity}x ${i.products?.title ?? "Smartphone"}`)
            .join(", ");
          const itemsCount = shopItems.reduce((s, i) => s + i.quantity, 0);

          await createFirestoreOrder(user.id, {
            orderNumber,
            shopId,
            paymentMethod: method,
            status: method === "cash_on_delivery" ? "pending" : "paid",
            subtotal: sub,
            shippingAmount: shopShipping,
            totalAmount: sub + shopShipping,
            currency: shopCurrency,
            shippingCity: form.city,
            shippingCountry: form.country,
            itemsCount,
            itemsSummary,
          });
          created.push(orderNumber);
        }
        await clearFirestoreActiveCart(
          user.id,
          items.map((i) => i.id),
        );
        return created;
      }

      const { data: address, error: addrErr } = await supabase
        .from("addresses")
        .insert({ ...form, user_id: user.id })
        .select("id")
        .single();
      if (addrErr) throw addrErr;

      const created: string[] = [];
      for (const [shopId, shopItems] of byShop) {
        const shopAllUsd = shopItems.every(
          (i) => normalizeDisplayCurrency(i.products?.currency) === "USD",
        );
        const shopCurrency: DisplayCurrency = shopAllUsd ? "USD" : "CDF";
        const shopShipping = shopCurrency === "USD" ? SHIPPING_USD : SHIPPING_CDF;
        const sub = shopItems.reduce(
          (s, i) =>
            s +
            convertCurrency(
              i.products?.price ?? 0,
              i.products?.currency ?? "CDF",
              shopCurrency,
            ) *
              i.quantity,
          0,
        );
        const { data: order, error: orderErr } = await supabase
          .from("orders")
          .insert({
            order_number: `PP-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
            customer_id: user.id,
            shop_id: shopId,
            address_id: address.id,
            subtotal: sub,
            shipping_amount: shopShipping,
            discount_amount: 0,
            total_amount: sub + shopShipping,
            currency: shopCurrency,
          })
          .select("id, order_number")
          .single();
        if (orderErr) throw orderErr;

        const { error: itemsErr } = await supabase.from("order_items").insert(
          shopItems.map((i) => ({
            order_id: order.id,
            product_id: i.product_id,
            product_title: i.products?.title ?? "Produit",
            product_image: productImage(i.products ?? {}),
            unit_price: convertCurrency(
              i.products?.price ?? 0,
              i.products?.currency ?? "CDF",
              shopCurrency,
            ),
            quantity: i.quantity,
            subtotal:
              convertCurrency(
                i.products?.price ?? 0,
                i.products?.currency ?? "CDF",
                shopCurrency,
              ) * i.quantity,
          })),
        );
        if (itemsErr) throw itemsErr;

        const { error: payErr } = await supabase.from("payments").insert({
          order_id: order.id,
          method,
          amount: sub + shopShipping,
          currency: shopCurrency,
          status: method === "cash_on_delivery" ? "pending" : "paid",
          paid_at: method === "cash_on_delivery" ? null : new Date().toISOString(),
        });
        if (payErr) throw payErr;

        created.push(order.order_number);
      }

      const { error: clearErr } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("saved_for_later", false);
      if (clearErr) throw clearErr;

      return created;
    },
    onSuccess: (numbers) => {
      qc.invalidateQueries({ queryKey: ["cart"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      toast.success(`Commande confirmée (${numbers.join(", ")})`);
      navigate({ to: "/account" });
    },
    onError: (e: Error) => toast.error(e.message || "Le paiement a échoué"),
  });

  const canSubmit =
    form.full_name && form.phone && form.address_line && form.city && form.country && items.length > 0;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Paiement</h1>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <Card className="p-6">
              <h2 className="font-semibold">Adresse de livraison</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="full_name">Nom complet</Label>
                  <Input id="full_name" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="phone">Téléphone</Label>
                  <Input id="phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="address_line">Adresse</Label>
                  <Input id="address_line" value={form.address_line} onChange={(e) => set("address_line", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="city">Ville</Label>
                  <Input id="city" value={form.city} onChange={(e) => set("city", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="country">Pays</Label>
                  <Input id="country" value={form.country} onChange={(e) => set("country", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="postal_code">Code postal (optionnel)</Label>
                  <Input id="postal_code" value={form.postal_code} onChange={(e) => set("postal_code", e.target.value)} />
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="font-semibold">Mode de paiement</h2>
              <div className="mt-4 max-w-sm">
                <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Paiement simulé en environnement de démonstration : aucune somme n'est réellement prélevée.
              </p>
            </Card>
          </div>

          <Card className="h-fit p-5">
            <h2 className="font-semibold">Votre commande</h2>
            <div className="mt-4 space-y-3">
              {items.map((i) => (
                <div key={i.id} className="flex justify-between gap-3 text-sm">
                  <span className="line-clamp-2 text-muted-foreground">
                    {i.quantity} × {i.products?.title}
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatPrice(
                      (i.products?.price ?? 0) * i.quantity,
                      i.products?.currency ?? "CDF",
                    )}
                  </span>
                </div>
              ))}
            </div>
            <Separator className="my-4" />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sous-total</span>
                <span className="tabular-nums">{formatPrice(subtotal, subtotalCurrency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Livraison</span>
                <span className="tabular-nums">{formatPrice(shippingAmount, subtotalCurrency)}</span>
              </div>
            </div>
            <Separator className="my-4" />
            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(total, subtotalCurrency)}</span>
            </div>
            <Button
              className="mt-5 w-full bg-gradient-brand text-brand-foreground shadow-brand"
              disabled={!canSubmit || placeOrder.isPending}
              onClick={() => placeOrder.mutate()}
            >
              {placeOrder.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="mr-2 h-4 w-4" />
              )}
              Confirmer et payer
            </Button>
          </Card>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
