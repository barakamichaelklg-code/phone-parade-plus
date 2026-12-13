import { useEffect, useState } from "react";
import {
  formatPrice,
  normalizeDisplayCurrency,
  type DisplayCurrency,
} from "@/lib/format";

interface ProductPriceProps {
  amount: number;
  compareAtAmount?: number | null;
  currency?: string | null;
  size?: "sm" | "md" | "lg";
  align?: "left" | "right";
  showToggle?: boolean;
}

export function ProductPrice({
  amount,
  compareAtAmount,
  currency,
  size = "sm",
  align = "left",
  showToggle = true,
}: ProductPriceProps) {
  const nativeCurrency = normalizeDisplayCurrency(currency);
  const [selectedCurrency, setSelectedCurrency] = useState<DisplayCurrency>(nativeCurrency);

  useEffect(() => {
    setSelectedCurrency(nativeCurrency);
  }, [nativeCurrency]);

  const priceClass =
    size === "lg"
      ? "text-3xl font-bold tabular-nums text-foreground"
      : size === "md"
        ? "text-lg font-bold tabular-nums text-foreground"
        : "text-base font-bold tabular-nums text-foreground";

  const hasDiscount =
    typeof compareAtAmount === "number" && compareAtAmount > amount;

  return (
    <div className={align === "right" ? "flex flex-col items-end gap-1" : "flex flex-col items-start gap-1"}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={priceClass}>
          {formatPrice(amount, currency ?? "CDF", selectedCurrency)}
        </span>
        {hasDiscount && (
          <span className="text-xs text-muted-foreground line-through tabular-nums">
            {formatPrice(compareAtAmount, currency ?? "CDF", selectedCurrency)}
          </span>
        )}
        {showToggle && (
          <div
            className="inline-flex items-center rounded-md border border-border bg-secondary/40 p-0.5 text-[11px]"
            role="group"
            aria-label="Devise de ce produit"
          >
            {(
              [
                { value: "CDF", label: "FC" },
                { value: "USD", label: "$" },
              ] as const
            ).map((opt) => {
              const active = selectedCurrency === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedCurrency(opt.value);
                  }}
                  aria-pressed={active}
                  className={`rounded-sm px-1.5 py-0.5 font-semibold leading-none transition-colors ${
                    active
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
