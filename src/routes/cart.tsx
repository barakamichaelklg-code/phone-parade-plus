import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2, Heart, ShoppingBag } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { formatPrice } from "@/lib/format";
import { ProductMedia } from "@/components/product-media";
import { ProductPrice } from "@/components/product-price";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Mon panier — PHONEPAY" },
      { name: "description", content: "Vérifiez les articles de votre panier PHONEPAY et passez commande en toute sécurité." },
      { property: "og:title", content: "Mon panier — PHONEPAY" },
      { property: "og:description", content: "Gérez vos articles et finalisez votre commande sur PHONEPAY." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { user, loading } = useAuth();
  const { items, saved, subtotal, subtotalCurrency, updateItem, removeItem } = useCart();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Mon panier</h1>

        {!loading && !user ? (
          <Card className="mt-8 flex flex-col items-center gap-4 p-10 text-center">
            <ShoppingBag className="h-10 w-10 text-brand" />
            <p className="text-muted-foreground">Connectez-vous pour retrouver votre panier.</p>
            <Button asChild className="bg-gradient-brand text-brand-foreground">
              <Link to="/auth">Se connecter</Link>
            </Button>
          </Card>
        ) : items.length === 0 ? (
          <Card className="mt-8 flex flex-col items-center gap-4 p-10 text-center">
            <ShoppingBag className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">Votre panier est vide.</p>
            <Button asChild>
              <Link to="/products">Parcourir le catalogue</Link>
            </Button>
          </Card>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
            <div className="space-y-4">
              {items.map((item) => (
                <Card key={item.id} className="flex gap-4 p-4">
                  <ProductMedia
                    product={item.products ?? {}}
                    className="h-24 w-24 shrink-0 rounded-lg"
                  />
                  <div className="flex-1">
                    <h2 className="font-semibold">{item.products?.title}</h2>
                    <p className="text-sm text-muted-foreground">{item.products?.shops?.name}</p>
                    <div className="mt-1">
                      <ProductPrice
                        amount={item.products?.price ?? 0}
                        currency={item.products?.currency ?? "CDF"}
                        size="sm"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <div className="flex items-center rounded-lg border border-border">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Réduire"
                          onClick={() => updateItem.mutate({ id: item.id, quantity: Math.max(1, item.quantity - 1) })}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Augmenter"
                          onClick={() => updateItem.mutate({ id: item.id, quantity: item.quantity + 1 })}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => updateItem.mutate({ id: item.id, saved: true })}>
                        <Heart className="mr-1 h-4 w-4" /> Plus tard
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => removeItem.mutate(item.id)}>
                        <Trash2 className="mr-1 h-4 w-4" /> Retirer
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}

              {saved.length > 0 && (
                <div className="pt-4">
                  <h2 className="mb-3 font-semibold">Enregistrés pour plus tard</h2>
                  <div className="space-y-3">
                    {saved.map((item) => (
                      <Card key={item.id} className="flex items-center gap-4 p-4">
                        <ProductMedia
                          product={item.products ?? {}}
                          className="h-16 w-16 shrink-0 rounded-lg"
                        />
                        <div className="flex-1 text-sm">
                          <p className="font-medium">{item.products?.title}</p>
                          <p className="text-muted-foreground tabular-nums">
                            {formatPrice(item.products?.price ?? 0, item.products?.currency ?? "CDF")}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => updateItem.mutate({ id: item.id, saved: false })}>
                          Remettre au panier
                        </Button>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Card className="h-fit p-5">
              <h2 className="font-semibold">Récapitulatif</h2>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sous-total</span>
                  <span className="font-medium tabular-nums">
                    {formatPrice(subtotal, subtotalCurrency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Livraison</span>
                  <span className="font-medium">Calculée au paiement</span>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="tabular-nums">{formatPrice(subtotal, subtotalCurrency)}</span>
              </div>
              <Button asChild className="mt-5 w-full bg-gradient-brand text-brand-foreground shadow-brand">
                <Link to="/checkout">Passer la commande</Link>
              </Button>
            </Card>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
