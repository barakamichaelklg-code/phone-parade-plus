import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  BatteryCharging,
  Camera,
  Check,
  Cpu,
  Monitor,
  Plus,
  ShoppingCart,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ProductMedia } from "@/components/product-media";
import { ProductPrice } from "@/components/product-price";
import { useCart } from "@/hooks/use-cart";
import type { CatalogProduct } from "@/lib/catalog";
import { convertCurrency, formatPrice } from "@/lib/format";
import { CAMERA_FEATURE_LABELS, extractPhoneSpecs } from "@/lib/smartphone-assets";

export interface PhoneComparisonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: CatalogProduct[];
  availableProducts?: CatalogProduct[];
  maxItems?: number;
  onAddProduct?: (product: CatalogProduct) => void;
  onRemoveProduct: (productId: string) => void;
  onClearAll?: () => void;
}

interface SpecRow {
  key: string;
  section: "overview" | "performance" | "camera" | "battery" | "design";
  label: string;
  values: string[];
  highlightIndex?: number | null;
  highlightNote?: string;
}

export function PhoneComparisonModal({
  open,
  onOpenChange,
  products,
  availableProducts = [],
  maxItems = 3,
  onAddProduct,
  onRemoveProduct,
  onClearAll,
}: PhoneComparisonModalProps) {
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const { addItem } = useCart();

  const specsByProduct = useMemo(
    () => products.map((p) => ({ product: p, specs: extractPhoneSpecs(p) })),
    [products],
  );

  const addableCandidates = useMemo(() => {
    const selectedIds = new Set(products.map((p) => p.id));
    return availableProducts.filter(
      (p) => !selectedIds.has(p.id) && (!p.categories?.slug || p.categories.slug === "smartphones"),
    );
  }, [availableProducts, products]);

  const rows = useMemo<SpecRow[]>(() => {
    if (specsByProduct.length === 0) return [];

    const maxNumericIndex = (nums: (number | null)[]): number | null => {
      if (specsByProduct.length < 2) return null;
      const valid = nums.filter((n): n is number => n !== null);
      if (valid.length < 2) return null;
      const maxVal = Math.max(...valid);
      const minVal = Math.min(...valid);
      if (maxVal === minVal) return null;
      const idx = nums.findIndex((n) => n === maxVal);
      return idx >= 0 ? idx : null;
    };

    const minNumericIndex = (nums: (number | null)[]): number | null => {
      if (specsByProduct.length < 2) return null;
      const valid = nums.filter((n): n is number => n !== null);
      if (valid.length < 2) return null;
      const minVal = Math.min(...valid);
      const maxVal = Math.max(...valid);
      if (maxVal === minVal) return null;
      const idx = nums.findIndex((n) => n === minVal);
      return idx >= 0 ? idx : null;
    };

    const allRows: SpecRow[] = [
      {
        key: "price",
        section: "overview",
        label: "Prix",
        values: specsByProduct.map(({ product }) => formatPrice(product.price, product.currency)),
        highlightIndex: minNumericIndex(
          specsByProduct.map(({ product }) => convertCurrency(product.price, product.currency, "CDF")),
        ),
        highlightNote: "Meilleur prix",
      },
      {
        key: "rating",
        section: "overview",
        label: "Note clients",
        values: specsByProduct.map(({ product }) =>
          product.rating ? `${product.rating.toFixed(1)} / 5` : "—",
        ),
        highlightIndex: maxNumericIndex(specsByProduct.map(({ product }) => product.rating ?? null)),
        highlightNote: "Mieux noté",
      },
      {
        key: "stock",
        section: "overview",
        label: "Disponibilité",
        values: specsByProduct.map(({ product }) =>
          product.stock > 0 ? `${product.stock} en stock` : "Rupture",
        ),
      },
      {
        key: "warranty",
        section: "overview",
        label: "Garantie",
        values: specsByProduct.map(({ specs }) => specs.warrantyLabel ?? "—"),
      },
      {
        key: "shop",
        section: "overview",
        label: "Boutique",
        values: specsByProduct.map(({ product }) => product.shops?.name ?? "—"),
      },
      {
        key: "cpu",
        section: "performance",
        label: "Processeur (CPU)",
        values: specsByProduct.map(({ specs }) => specs.cpuLabel ?? "—"),
      },
      {
        key: "ram",
        section: "performance",
        label: "Mémoire vive (RAM)",
        values: specsByProduct.map(({ specs }) => specs.ramLabel ?? "—"),
        highlightIndex: maxNumericIndex(specsByProduct.map(({ specs }) => specs.ramGb)),
        highlightNote: "Plus de RAM",
      },
      {
        key: "storage",
        section: "performance",
        label: "Stockage interne",
        values: specsByProduct.map(({ specs }) => specs.storageLabel ?? "—"),
      },
      {
        key: "camera_main",
        section: "camera",
        label: "Capteur photo",
        values: specsByProduct.map(({ specs }) => specs.cameraLabel ?? "—"),
        highlightIndex: maxNumericIndex(specsByProduct.map(({ specs }) => specs.cameraMp)),
        highlightNote: "Plus haute résolution",
      },
      {
        key: "camera_features",
        section: "camera",
        label: "Optiques & vidéo",
        values: specsByProduct.map(({ specs }) =>
          specs.cameraFeatures.length > 0
            ? specs.cameraFeatures.map((f) => CAMERA_FEATURE_LABELS[f]).join(" · ")
            : "—",
        ),
      },
      {
        key: "battery",
        section: "battery",
        label: "Batterie & charge",
        values: specsByProduct.map(({ specs }) => specs.batteryLabel ?? "—"),
        highlightIndex: maxNumericIndex(specsByProduct.map(({ specs }) => specs.batteryMah)),
        highlightNote: "Plus grande capacité",
      },
      {
        key: "screen",
        section: "battery",
        label: "Écran",
        values: specsByProduct.map(({ specs }) => specs.screenLabel ?? "—"),
      },
      {
        key: "color",
        section: "design",
        label: "Coloris",
        values: specsByProduct.map(({ product }) => product.color ?? "—"),
      },
      {
        key: "weight",
        section: "design",
        label: "Poids",
        values: specsByProduct.map(({ specs }) => specs.weightLabel ?? "—"),
        highlightIndex: minNumericIndex(specsByProduct.map(({ product }) => product.weight_g ?? null)),
        highlightNote: "Plus léger",
      },
      {
        key: "dimensions",
        section: "design",
        label: "Dimensions",
        values: specsByProduct.map(({ product }) => product.dimensions ?? "—"),
      },
    ];

    if (!onlyDifferences || specsByProduct.length < 2) return allRows;
    return allRows.filter((row) => new Set(row.values).size > 1);
  }, [specsByProduct, onlyDifferences]);

  const sections: {
    id: SpecRow["section"];
    title: string;
    icon: typeof Cpu;
  }[] = [
    { id: "performance", title: "Processeur & Mémoire", icon: Cpu },
    { id: "camera", title: "Appareil photo & Vidéo", icon: Camera },
    { id: "battery", title: "Batterie & Écran", icon: BatteryCharging },
    { id: "overview", title: "Prix & Garantie", icon: Star },
    { id: "design", title: "Format & Finition", icon: Monitor },
  ];

  const canAddMore = products.length < maxItems && Boolean(onAddProduct) && addableCandidates.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-5xl flex-col overflow-hidden p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <div>
              <DialogTitle className="text-xl font-bold">
                Comparateur technique ({products.length}/{maxItems})
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                Comparez côte à côte processeur (CPU), batterie, appareil photo, RAM et prix.
              </DialogDescription>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {products.length >= 2 && (
                <div className="flex items-center gap-2">
                  <Switch
                    id="compare-only-diff"
                    checked={onlyDifferences}
                    onCheckedChange={setOnlyDifferences}
                  />
                  <Label htmlFor="compare-only-diff" className="cursor-pointer text-xs font-medium">
                    Différences uniquement
                  </Label>
                </div>
              )}

              {onClearAll && products.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs text-muted-foreground hover:text-destructive"
                  onClick={onClearAll}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Tout effacer
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <p className="text-base font-semibold text-foreground">
              Aucun smartphone sélectionné pour la comparaison.
            </p>
            <p className="max-w-md text-sm text-muted-foreground">
              Cliquez sur « Comparer » sur jusqu'à {maxItems} modèles du catalogue ou sélectionnez un smartphone ci-dessous.
            </p>
            {onAddProduct && addableCandidates.length > 0 && (
              <div className="mt-2 w-72">
                <Select
                  onValueChange={(id) => {
                    const found = addableCandidates.find((c) => c.id === id);
                    if (found) onAddProduct(found);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un smartphone…" />
                  </SelectTrigger>
                  <SelectContent>
                    {addableCandidates.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-auto px-6 py-5">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border align-top">
                  <th className="sticky left-0 z-10 w-44 bg-background pb-4 pr-4 text-left align-bottom font-medium text-muted-foreground">
                    Modèles sélectionnés
                  </th>
                  {products.map((p) => (
                    <th key={p.id} className="min-w-52 px-3 pb-4 text-left align-top font-normal">
                      <div className="flex h-full flex-col gap-2.5">
                        <div className="relative">
                          <Link
                            to="/products/$slug"
                            params={{ slug: p.slug }}
                            onClick={() => onOpenChange(false)}
                            className="block overflow-hidden rounded-lg border border-border/70"
                          >
                            <ProductMedia product={p} className="aspect-[4/3] w-full" />
                          </Link>
                          <button
                            type="button"
                            aria-label={`Retirer ${p.title}`}
                            onClick={() => onRemoveProduct(p.id)}
                            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-muted-foreground shadow-sm transition-colors hover:bg-background hover:text-foreground"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span>{p.brands?.name ?? "PHONEPAY"}</span>
                            <span className="flex items-center gap-1 tabular-nums">
                              <Star className="h-3 w-3 fill-accent text-accent" />
                              {p.rating?.toFixed(1) ?? "—"}
                            </span>
                          </div>
                          <Link
                            to="/products/$slug"
                            params={{ slug: p.slug }}
                            onClick={() => onOpenChange(false)}
                            className="line-clamp-2 font-semibold text-foreground hover:text-brand"
                          >
                            {p.title}
                          </Link>
                          <ProductPrice amount={p.price} currency={p.currency} size="sm" />
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          className="mt-auto w-full bg-gradient-brand text-brand-foreground"
                          disabled={p.stock === 0 || addItem.isPending}
                          onClick={() => addItem.mutate({ productId: p.id })}
                        >
                          <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
                          {p.stock === 0 ? "Rupture" : "Ajouter au panier"}
                        </Button>
                      </div>
                    </th>
                  ))}

                  {canAddMore && (
                    <th className="min-w-48 px-3 pb-4 text-left align-top font-normal">
                      <div className="flex h-full min-h-56 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-secondary/20 p-4 text-center">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                          <Plus className="h-4 w-4" />
                        </span>
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-foreground">Ajouter un modèle</p>
                          <p className="text-xs text-muted-foreground">
                            Jusqu'à {maxItems} smartphones
                          </p>
                        </div>
                        <Select
                          onValueChange={(id) => {
                            const found = addableCandidates.find((c) => c.id === id);
                            if (found && onAddProduct) onAddProduct(found);
                          }}
                        >
                          <SelectTrigger className="h-9 bg-background text-xs">
                            <SelectValue placeholder="Sélectionner…" />
                          </SelectTrigger>
                          <SelectContent>
                            {addableCandidates.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.title} · {formatPrice(c.price, c.currency)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="tabular-nums">
                {sections.map((section) => {
                  const sectionRows = rows.filter((r) => r.section === section.id);
                  if (sectionRows.length === 0) return null;
                  const SectionIcon = section.icon;
                  return (
                    <SectionRows
                      key={section.id}
                      title={section.title}
                      icon={<SectionIcon className="h-4 w-4 text-brand" />}
                      rows={sectionRows}
                      colSpan={1 + products.length + (canAddMore ? 1 : 0)}
                      hasAddColumn={canAddMore}
                      products={products}
                    />
                  );
                })}

                {rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={1 + products.length + (canAddMore ? 1 : 0)}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      Toutes les caractéristiques comparées sont identiques entre ces modèles.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SectionRows({
  title,
  icon,
  rows,
  colSpan,
  hasAddColumn,
  products,
}: {
  title: string;
  icon: React.ReactNode;
  rows: SpecRow[];
  colSpan: number;
  hasAddColumn: boolean;
  products: CatalogProduct[];
}) {
  return (
    <>
      <tr className="bg-secondary/35">
        <th
          colSpan={colSpan}
          className="px-2 py-2 text-left text-xs font-semibold text-foreground"
        >
          <span className="inline-flex items-center gap-2">
            {icon}
            {title}
          </span>
        </th>
      </tr>
      {rows.map((row) => (
        <tr key={row.key} className="border-b border-border/70">
          <td className="sticky left-0 z-10 bg-background py-3 pr-4 font-medium text-muted-foreground">
            {row.label}
          </td>
          {row.values.map((val, idx) => {
            const isBest = row.highlightIndex === idx;
            return (
              <td
                key={`${row.key}-${products[idx]?.id ?? idx}`}
                className={`px-3 py-3 align-top ${
                  isBest ? "bg-brand/[0.04] font-semibold text-foreground" : "text-foreground"
                }`}
              >
                <div className="leading-snug">{val}</div>
                {isBest && row.highlightNote && (
                  <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand">
                    <Check className="h-3 w-3" />
                    <span>{row.highlightNote}</span>
                  </div>
                )}
              </td>
            );
          })}
          {hasAddColumn && <td className="px-3 py-3 text-muted-foreground/40">—</td>}
        </tr>
      ))}
    </>
  );
}
