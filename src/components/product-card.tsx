import { Link } from "@tanstack/react-router";
import { ShoppingCart, Star, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductMedia } from "@/components/product-media";
import { formatPrice } from "@/lib/format";
import { useCart } from "@/hooks/use-cart";
import { extractPhoneSpecs } from "@/lib/smartphone-assets";

export interface ProductCardData {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  price: number;
  compare_at_price?: number | null;
  currency: string;
  rating?: number | null;
  stock: number;
  ram?: string | null;
  memory?: string | null;
  camera_mp?: number | null;
  camera_specs?: string | null;
  camera_features?: string[] | null;
  product_images?: { url: string; sort_order: number }[] | null;
  shops?: { name: string; slug: string } | null;
  brands?: { name: string; slug: string } | null;
}

interface ProductCardProps {
  product: ProductCardData;
  compared?: boolean;
  onToggleCompare?: (product: ProductCardData) => void;
}

export function ProductCard({ product, compared, onToggleCompare }: ProductCardProps) {
  const { addItem } = useCart();
  const specs = extractPhoneSpecs(product);
  const discount =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round((1 - product.price / product.compare_at_price) * 100)
      : null;

  const specSummary = [specs.ramLabel ? `${specs.ramLabel} RAM` : null, specs.cameraMp ? `${specs.cameraMp} Mpx` : null, specs.storageLabel]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card className="group flex h-full flex-col overflow-hidden p-0 shadow-soft transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-brand">
      <Link to="/products/$slug" params={{ slug: product.slug }} className="block">
        <ProductMedia
          product={product}
          className="aspect-[4/3] w-full"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="truncate font-medium">
            {product.brands?.name ?? product.shops?.name ?? "PHONEPAY"}
          </span>
          <span className="flex shrink-0 items-center gap-1 tabular-nums">
            <Star className="h-3.5 w-3.5 fill-accent text-accent" />
            {product.rating?.toFixed(1) ?? "—"}
          </span>
        </div>

        <Link to="/products/$slug" params={{ slug: product.slug }} className="block">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-brand">
            {product.title}
          </h3>
        </Link>

        {specSummary && (
          <p className="truncate text-xs text-muted-foreground tabular-nums">{specSummary}</p>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-border/60 pt-3">
          <div className="min-w-0">
            <div className="text-base font-bold tabular-nums text-foreground">
              {formatPrice(product.price, product.currency)}
            </div>
            <div className="flex items-center gap-1.5 text-xs tabular-nums">
              {product.compare_at_price && product.compare_at_price > product.price ? (
                <>
                  <span className="text-muted-foreground line-through">
                    {formatPrice(product.compare_at_price, product.currency)}
                  </span>
                  {discount && <span className="font-semibold text-brand">-{discount}%</span>}
                </>
              ) : product.stock === 0 ? (
                <span className="font-medium text-destructive">Rupture de stock</span>
              ) : (
                <span className="text-muted-foreground">{product.stock} en stock</span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onToggleCompare && (
              <Button
                type="button"
                size="sm"
                variant={compared ? "default" : "outline"}
                onClick={() => onToggleCompare(product)}
                className={
                  compared
                    ? "h-9 bg-primary px-2.5 text-xs text-primary-foreground whitespace-nowrap"
                    : "h-9 px-2.5 text-xs whitespace-nowrap"
                }
                aria-pressed={compared}
                title="Comparer ce modèle"
              >
                {compared ? <Check className="mr-1 h-3.5 w-3.5" /> : null}
                Comparer
              </Button>
            )}
            <Button
              type="button"
              size="icon"
              variant="secondary"
              aria-label="Ajouter au panier"
              className="h-9 w-9 shrink-0"
              disabled={product.stock === 0 || addItem.isPending}
              onClick={() => addItem.mutate({ productId: product.id })}
            >
              <ShoppingCart className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
