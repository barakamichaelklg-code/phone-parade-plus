import { Link } from "@tanstack/react-router";
import { ShoppingCart, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/lib/format";
import { productImage } from "@/lib/catalog";
import { useCart } from "@/hooks/use-cart";

export interface ProductCardData {
  id: string;
  title: string;
  slug: string;
  price: number;
  compare_at_price?: number | null;
  currency: string;
  rating?: number | null;
  stock: number;
  product_images?: { url: string; sort_order: number }[] | null;
  shops?: { name: string; slug: string } | null;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { addItem } = useCart();
  const discount =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round((1 - product.price / product.compare_at_price) * 100)
      : null;

  return (
    <Card className="group overflow-hidden p-0 shadow-soft transition-all hover:-translate-y-1 hover:shadow-brand">
      <Link to="/products/$slug" params={{ slug: product.slug }} className="block">
        <div className="relative aspect-square overflow-hidden bg-secondary">
          <img
            src={productImage(product)}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {discount && (
            <span className="absolute left-3 top-3 rounded-md bg-accent px-2 py-1 text-xs font-bold text-accent-foreground">
              -{discount}%
            </span>
          )}
          {product.stock === 0 && (
            <span className="absolute right-3 top-3 rounded-md bg-destructive px-2 py-1 text-xs font-semibold text-destructive-foreground">
              Rupture
            </span>
          )}
        </div>
      </Link>
      <div className="space-y-2 p-4">
        <Link to="/products/$slug" params={{ slug: product.slug }}>
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug hover:text-brand">{product.title}</h3>
        </Link>
        {product.shops && <p className="text-xs text-muted-foreground">{product.shops.name}</p>}
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Star className="h-3.5 w-3.5 fill-accent text-accent" />
          {product.rating?.toFixed(1) ?? "—"}
        </div>
        <div className="flex items-end justify-between gap-2 pt-1">
          <div>
            <div className="text-base font-bold">{formatPrice(product.price, product.currency)}</div>
            {product.compare_at_price && (
              <div className="text-xs text-muted-foreground line-through">
                {formatPrice(product.compare_at_price, product.currency)}
              </div>
            )}
          </div>
          <Button
            size="icon"
            variant="secondary"
            aria-label="Ajouter au panier"
            disabled={product.stock === 0 || addItem.isPending}
            onClick={() => addItem.mutate({ productId: product.id })}
          >
            <ShoppingCart className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
