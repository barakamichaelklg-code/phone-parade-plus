import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  Store,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DashboardShell } from "@/components/dashboard-shell";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  createFirestoreVendorListing,
  deleteFirestoreVendorListing,
  fetchVendorListingsByOwner,
} from "@/lib/firebase-store";
import { convertCurrency, formatPrice, type DisplayCurrency } from "@/lib/format";
import { ProductPrice } from "@/components/product-price";

export const Route = createFileRoute("/_authenticated/vendor")({
  head: () => ({ meta: [{ title: "Dashboard vendeur — PHONEPAY" }] }),
  component: VendorDashboard,
});

const BRAND_OPTIONS = ["Apple", "Samsung", "Xiaomi", "Tecno", "Infinix", "Google", "Autre"];

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Lecture de l'image impossible."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Fichier image invalide."));
      img.onload = () => {
        const maxSide = 960;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Traitement image indisponible."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function isSafeDisplayImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/api/vendor-media?id=")) return true;
  if (trimmed.startsWith("data:image/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

interface VendorProductItem {
  id: string;
  title: string;
  shopName: string;
  brand: string;
  price: number;
  currency: string;
  stock: number;
  imageUrl: string;
  ram?: string;
  memory?: string;
  camera?: string;
}

function VendorDashboard() {
  const { user, firebaseUser, session, authProvider } = useAuth();
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const defaultShopName = String(user?.user_metadata?.full_name ?? "Ma Boutique PHONEPAY").trim();

  const [shopName, setShopName] = useState(defaultShopName || "Ma Boutique PHONEPAY");
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("Samsung");
  const [currency, setCurrency] = useState<DisplayCurrency>("CDF");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("5");
  const [ram, setRam] = useState("");
  const [memory, setMemory] = useState("");
  const [camera, setCamera] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const listingsQuery = useQuery<VendorProductItem[]>({
    queryKey: ["vendor-listings", user?.id, authProvider],
    enabled: !!user && !!authProvider,
    queryFn: async () => {
      if (!user) return [];
      if (authProvider === "firebase") {
        const docs = await fetchVendorListingsByOwner(user.id);
        return docs.map((d) => ({
          id: d.id,
          title: d.title,
          shopName: d.shopName,
          brand: d.brand,
          price: d.price,
          currency: d.currency,
          stock: d.stock,
          imageUrl: d.imageUrl,
          ram: d.ram,
          memory: d.memory,
          camera: d.camera,
        }));
      }

      const supabaseItems: VendorProductItem[] = [];
      const { data: shops } = await supabase
        .from("shops")
        .select("id, name")
        .eq("owner_id", user.id);
      const shopIds = (shops ?? []).map((s) => s.id);
      if (shopIds.length > 0) {
        const { data: prods, error } = await supabase
          .from("products")
          .select("id, title, price, currency, stock, ram, memory, shops(name), brands(name), product_images(url, sort_order)")
          .in("shop_id", shopIds)
          .order("created_at", { ascending: false });
        if (!error && prods) {
          for (const p of prods) {
            const row = p as unknown as {
              id: string;
              title: string;
              price: number;
              currency: string;
              stock: number;
              ram?: string | null;
              memory?: string | null;
              shops?: { name: string } | null;
              brands?: { name: string } | null;
              product_images?: { url: string; sort_order: number }[] | null;
            };
            supabaseItems.push({
              id: row.id,
              title: row.title,
              shopName: row.shops?.name ?? "Ma Boutique",
              brand: row.brands?.name ?? "Smartphone",
              price: Number(row.price),
              currency: row.currency || "CDF",
              stock: Number(row.stock),
              imageUrl: row.product_images?.[0]?.url ?? "",
              ram: row.ram ?? undefined,
              memory: row.memory ?? undefined,
            });
          }
        }
      }

      const res = await fetch(`/api/public-listings?ownerId=${encodeURIComponent(user.id)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const payload = (await res.json()) as {
          items?: {
            id: string;
            title: string;
            shopName: string;
            brand: string;
            price: number;
            currency: string;
            stock: number;
            imageUrl: string;
            ram?: string;
            memory?: string;
            camera?: string;
          }[];
        };
        for (const item of payload.items ?? []) {
          supabaseItems.push(item);
        }
      }

      return supabaseItems;
    },
  });

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Format accepté : JPG, PNG ou WebP uniquement.");
      return;
    }

    setUploadingPhoto(true);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file);
      setImagePreview(compressedDataUrl);

      const bearerToken =
        authProvider === "firebase" && firebaseUser
          ? await firebaseUser.getIdToken()
          : session?.access_token ?? "";

      const res = await fetch("/api/vendor-media", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
        },
        body: JSON.stringify({ dataUrl: compressedDataUrl }),
      });

      const payload = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !payload.url) {
        throw new Error(payload.error || "Échec de l'envoi de la photo.");
      }

      setImageUrl(payload.url);
      toast.success("Photo importée et prête à être publiée.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Impossible de charger la photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  const publishMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Connexion requise.");
      const numPrice = Number(price);
      const numStock = Number(stock);
      if (title.trim().length < 2) throw new Error("Entrez le nom du produit.");
      if (!Number.isFinite(numPrice) || numPrice <= 0) throw new Error("Entrez un prix valide.");
      if (!Number.isFinite(numStock) || numStock < 0) throw new Error("Entrez un stock valide.");

      const finalPhoto = imageUrl.trim();
      if (!isSafeDisplayImageUrl(finalPhoto)) {
        throw new Error("Ajoutez une photo de la marchandise (fichier ou URL https://).");
      }

      if (authProvider === "firebase") {
        await createFirestoreVendorListing(user.id, {
          shopName: shopName.trim() || "Boutique PHONEPAY",
          title: title.trim(),
          brand,
          price: numPrice,
          currency,
          stock: numStock,
          ram: ram.trim() || undefined,
          memory: memory.trim() || undefined,
          camera: camera.trim() || undefined,
          description: description.trim() || undefined,
          imageUrl: finalPhoto,
          status: "active",
        });
        return;
      }

      // For Supabase users: try native shop+product if vendor role exists, otherwise save publicly via verified API
      const { data: existingShops } = await supabase
        .from("shops")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1);

      let shopId = existingShops?.[0]?.id;
      if (!shopId) {
        const shopSlug = `shop-${user.id.slice(0, 8)}-${Date.now().toString(36)}`;
        const { data: createdShop } = await supabase
          .from("shops")
          .insert({
            owner_id: user.id,
            name: shopName.trim() || "Boutique PHONEPAY",
            slug: shopSlug,
            status: "active",
          })
          .select("id")
          .single();
        if (createdShop?.id) shopId = createdShop.id;
      }

      if (shopId) {
        const prodSlug = `${title
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;

        const { data: createdProd, error: prodErr } = await supabase
          .from("products")
          .insert({
            shop_id: shopId,
            title: title.trim(),
            slug: prodSlug,
            description: description.trim() || null,
            price: numPrice,
            currency,
            stock: Math.round(numStock),
            ram: ram.trim() || null,
            memory: memory.trim() || null,
            is_active: true,
          })
          .select("id")
          .single();
        if (!prodErr && createdProd?.id) {
          await supabase.from("product_images").insert({
            product_id: createdProd.id,
            url: finalPhoto,
            sort_order: 0,
          });
          return;
        }
      }

      const bearerToken = session?.access_token ?? "";
      const res = await fetch("/api/public-listings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
        },
        body: JSON.stringify({
          shopName: shopName.trim() || "Boutique PHONEPAY",
          title: title.trim(),
          brand,
          price: numPrice,
          currency,
          stock: Math.round(numStock),
          ram: ram.trim() || undefined,
          memory: memory.trim() || undefined,
          camera: camera.trim() || undefined,
          description: description.trim() || undefined,
          imageUrl: finalPhoto,
        }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(payload.error || "Publication impossible.");
      }
    },
    onSuccess: () => {
      toast.success("Marchandise publiée et visible par tout le monde !");
      setTitle("");
      setPrice("");
      setStock("5");
      setRam("");
      setMemory("");
      setCamera("");
      setDescription("");
      setImageUrl("");
      setImagePreview("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      qc.invalidateQueries({ queryKey: ["vendor-listings"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["catalog-all-products"] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Publication impossible.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (id.startsWith("pub-")) {
        const bearerToken =
          authProvider === "firebase" && firebaseUser
            ? await firebaseUser.getIdToken()
            : session?.access_token ?? "";
        const res = await fetch(`/api/public-listings?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {},
        });
        if (!res.ok) throw new Error("Suppression impossible.");
        return;
      }
      if (authProvider === "firebase") {
        await deleteFirestoreVendorListing(id);
        return;
      }
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Article supprimé.");
      qc.invalidateQueries({ queryKey: ["vendor-listings"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["catalog-all-products"] });
    },
    onError: () => toast.error("Suppression impossible."),
  });

  const listings = listingsQuery.data ?? [];
  const totalStock = listings.reduce((sum, item) => sum + item.stock, 0);
  const totalValue = listings.reduce(
    (sum, item) => sum + convertCurrency(item.price, item.currency, "CDF") * item.stock,
    0,
  );
  const previewSrc = imagePreview || (isSafeDisplayImageUrl(imageUrl) ? imageUrl : "");

  return (
    <DashboardShell
      title="Publier une marchandise"
      subtitle="Ouvert à tous les utilisateurs : publiez votre produit et sa photo, ils seront immédiatement visibles par tout le monde."
      badge="Tous les utilisateurs"
    >
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card className="border border-border p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Articles publiés</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{listings.length}</div>
        </Card>
        <Card className="border border-border p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Unités en stock</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Store className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{totalStock}</div>
        </Card>
        <Card className="border border-border p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Valeur du stock</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{formatPrice(totalValue, "CDF")}</div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="border border-border bg-card p-6">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
              <Camera className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Publier une marchandise et sa photo
              </h2>
              <p className="text-sm text-muted-foreground">
                Importez une photo nette du produit puis renseignez le prix et les caractéristiques.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              publishMutation.mutate();
            }}
            className="mt-5 space-y-5"
          >
            <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
              <div>
                <Label className="mb-2 block">Photo de la marchandise</Label>
                <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-secondary/40">
                  {previewSrc ? (
                    <img
                      src={previewSrc}
                      alt={title || "Aperçu marchandise"}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 px-3 text-center text-xs text-muted-foreground">
                      <ImagePlus className="h-6 w-6 text-brand" />
                      <span>Aucune photo sélectionnée</span>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelected}
                  className="hidden"
                  id="vendor-photo-file"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2.5 w-full whitespace-nowrap"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-1.5 h-4 w-4" />
                  )}
                  {uploadingPhoto ? "Envoi…" : "Choisir une photo"}
                </Button>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="vendor-shop">Nom de la boutique</Label>
                  <Input
                    id="vendor-shop"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    maxLength={120}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="vendor-title">Nom de la marchandise</Label>
                  <Input
                    id="vendor-title"
                    placeholder="Ex: iPhone 15 Pro Max 256 Go"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={160}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="vendor-image-url">Ou lien direct de la photo (https://)</Label>
                  <Input
                    id="vendor-image-url"
                    placeholder="https://… ou généré après envoi du fichier"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setImagePreview("");
                    }}
                    maxLength={500}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Marque</Label>
                <Select value={brand} onValueChange={setBrand}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BRAND_OPTIONS.map((b) => (
                      <SelectItem key={b} value={b}>
                        {b}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Devise</Label>
                <Select value={currency} onValueChange={(v) => setCurrency(v as DisplayCurrency)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CDF">Franc congolais (FC)</SelectItem>
                    <SelectItem value="USD">Dollar ($)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vendor-price">
                  Prix ({currency === "USD" ? "$" : "FC"})
                </Label>
                <Input
                  id="vendor-price"
                  type="number"
                  min={0}
                  step={currency === "USD" ? "0.01" : "500"}
                  placeholder={currency === "USD" ? "850" : "450000"}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vendor-stock">Stock disponible</Label>
                <Input
                  id="vendor-stock"
                  type="number"
                  min={0}
                  max={9999}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="vendor-ram">RAM (optionnel)</Label>
                <Input
                  id="vendor-ram"
                  placeholder="Ex: 8 Go"
                  value={ram}
                  onChange={(e) => setRam(e.target.value)}
                  maxLength={32}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vendor-memory">Stockage (optionnel)</Label>
                <Input
                  id="vendor-memory"
                  placeholder="Ex: 256 Go"
                  value={memory}
                  onChange={(e) => setMemory(e.target.value)}
                  maxLength={32}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vendor-camera">Caméra (optionnel)</Label>
                <Input
                  id="vendor-camera"
                  placeholder="Ex: 48 Mpx OIS"
                  value={camera}
                  onChange={(e) => setCamera(e.target.value)}
                  maxLength={80}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vendor-description">Description</Label>
              <Textarea
                id="vendor-description"
                rows={3}
                maxLength={1000}
                placeholder="État neuf scellé, garantie constructeur, accessoires inclus…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              disabled={publishMutation.isPending || uploadingPhoto}
              className="w-full bg-gradient-brand text-brand-foreground shadow-brand"
            >
              {publishMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              Publier la marchandise
            </Button>
          </form>
        </Card>

        <Card className="border border-border bg-card p-6">
          <div className="border-b border-border pb-4">
            <h2 className="text-lg font-semibold text-foreground">
              Mes marchandises publiées ({listings.length})
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Vos articles visibles sur la marketplace PHONEPAY.
            </p>
          </div>

          <div className="mt-4 space-y-3">
            {listingsQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Chargement de vos articles…</p>
            ) : listings.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center">
                <Package className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium text-foreground">
                  Aucune marchandise publiée
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ajoutez une photo et remplissez le formulaire ci-contre pour publier votre premier article.
                </p>
              </div>
            ) : (
              listings.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-lg border border-border p-3"
                >
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-md bg-secondary">
                    {isSafeDisplayImageUrl(item.imageUrl) ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                        <Package className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-foreground">{item.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {item.brand} · {item.shopName} · Stock {item.stock}
                    </div>
                    <div className="mt-1">
                      <ProductPrice amount={item.price} currency={item.currency} size="sm" />
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Supprimer ${item.title}`}
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(item.id)}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
