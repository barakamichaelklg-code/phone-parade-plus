import { useState } from "react";
import { Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { productImage } from "@/lib/catalog";

interface ProductMediaProps {
  product: {
    title?: string | null;
    slug?: string | null;
    product_images?: { url: string; sort_order: number }[] | null;
    brands?: { name: string } | null;
  };
  className?: string;
  imgClassName?: string;
  loading?: "lazy" | "eager";
}

export function ProductMedia({
  product,
  className,
  imgClassName,
  loading = "lazy",
}: ProductMediaProps) {
  const src = productImage(product);
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "relative flex flex-col items-center justify-center overflow-hidden bg-secondary/70 p-4 text-center",
          className,
        )}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-background text-primary shadow-soft">
          <Smartphone className="h-6 w-6" />
        </div>
        {product.brands?.name && (
          <span className="mt-2.5 text-[11px] font-medium tracking-wide text-muted-foreground">
            {product.brands.name}
          </span>
        )}
        {product.title && (
          <span className="mt-0.5 line-clamp-2 max-w-[16ch] text-xs font-semibold text-foreground/80">
            {product.title}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden bg-secondary/40", className)}>
      <img
        src={src}
        alt={product.title ?? "Produit PHONEPAY"}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn("h-full w-full object-cover", imgClassName)}
      />
    </div>
  );
}
