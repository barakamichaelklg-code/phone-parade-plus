import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Camera,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Package,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Star,
  Store,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEFAULT_ACTIVE_REASON,
  DEFAULT_LOCKDOWN_REASON,
  fetchActiveVendorListings,
  setSystemStatus,
} from "@/lib/firebase-store";
import { fetchProducts, fetchShops, productImage, type CatalogProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { signOutAll, useAuth } from "@/hooks/use-auth";
import { useAppStatus } from "@/hooks/use-app-status";
import { useAdminSession } from "@/hooks/use-admin-session";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Administration — PHONEPAY" }] }),
  component: AdminDashboard,
});

type AdminSection = "overview" | "security" | "catalog" | "shops";

const NAV_ITEMS: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Vue d'ensemble", icon: LayoutDashboard },
  { id: "security", label: "Sécurité & Urgence", icon: ShieldAlert },
  { id: "catalog", label: "Catalogue & Produits", icon: Package },
  { id: "shops", label: "Boutiques", icon: Store },
];

function isSafeImage(url: string | null | undefined): url is string {
  if (!url) return false;
  if (url.startsWith("/") || url.startsWith("data:image/")) return true;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

function AdminDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, authProvider, hasRole, loading: authLoading } = useAuth();
  const appStatus = useAppStatus();
  const {
    isPasswordAdmin,
    envConfigured,
    isClaimed,
    metaLoading,
    claimPassword,
    loginWithPassword,
    changePassword,
    updateServerStatus,
    lockAdminSession,
  } = useAdminSession();

  const isFirebaseAdmin = authProvider === "firebase" && hasRole("admin");
  const isSupabaseAdmin = authProvider === "supabase" && hasRole("admin");
  const isAuthorized = isPasswordAdmin || isFirebaseAdmin || isSupabaseAdmin;

  const [section, setSection] = useState<AdminSection>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [reasonInput, setReasonInput] = useState(DEFAULT_LOCKDOWN_REASON);
  const [pendingAction, setPendingAction] = useState<"activate" | "deactivate" | null>(null);

  const [passwordInput, setPasswordInput] = useState("");
  const [confirmInput, setConfirmInput] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmNewPwd, setConfirmNewPwd] = useState("");
  const [changeBusy, setChangeBusy] = useState(false);

  useEffect(() => {
    if (!appStatus.isActive && appStatus.reason) {
      setReasonInput(appStatus.reason);
    }
  }, [appStatus.isActive, appStatus.reason]);

  const productsQuery = useQuery<CatalogProduct[]>({
    queryKey: ["admin-products"],
    enabled: isAuthorized,
    queryFn: () => fetchProducts({ limit: 80 }),
  });

  const shopsQuery = useQuery({
    queryKey: ["admin-shops"],
    enabled: isAuthorized,
    queryFn: () => fetchShops(),
  });

  const vendorListingsQuery = useQuery({
    queryKey: ["admin-vendor-listings"],
    enabled: isAuthorized,
    queryFn: () => fetchActiveVendorListings(50),
  });

  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const shops = useMemo(() => shopsQuery.data ?? [], [shopsQuery.data]);
  const vendorListings = useMemo(() => vendorListingsQuery.data ?? [], [vendorListingsQuery.data]);

  const metrics = useMemo(() => {
    const totalProducts = products.length;
    const totalVendorItems = vendorListings.length;
    const totalStock = products.reduce((sum, p) => sum + Math.max(0, Number(p.stock || 0)), 0);
    const inStockCount = products.filter((p) => p.stock > 0).length;
    const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
    const outOfStockCount = products.filter((p) => p.stock <= 0).length;
    const catalogValue = products.reduce(
      (sum, p) => sum + Math.max(0, Number(p.price || 0)) * Math.max(0, Number(p.stock || 0)),
      0,
    );

    const byBrandMap = new Map<string, { brand: string; produits: number; stock: number }>();
    for (const p of products) {
      const brandName = p.brands?.name || "Autre";
      const current = byBrandMap.get(brandName) ?? { brand: brandName, produits: 0, stock: 0 };
      current.produits += 1;
      current.stock += Math.max(0, Number(p.stock || 0));
      byBrandMap.set(brandName, current);
    }
    const brandChartData = [...byBrandMap.values()]
      .sort((a, b) => b.produits - a.produits)
      .slice(0, 7);

    const shopNames = new Set(shops.map((s) => s.name));
    for (const vl of vendorListings) {
      if (vl.shopName) shopNames.add(vl.shopName);
    }

    return {
      totalProducts,
      totalVendorItems,
      totalShops: shopNames.size,
      totalStock,
      inStockCount,
      lowStockCount,
      outOfStockCount,
      catalogValue,
      brandChartData,
    };
  }, [products, shops, vendorListings]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.brands?.name ?? "").toLowerCase().includes(q) ||
        (p.shops?.name ?? "").toLowerCase().includes(q),
    );
  }, [products, searchQuery]);

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const merged = [
      ...shops.map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        city: s.city ?? "—",
        country: s.country ?? "—",
        rating: s.rating ?? 5,
        source: "Boutique vérifiée",
      })),
      ...vendorListings
        .filter((v) => !shops.some((s) => s.name.toLowerCase() === v.shopName.toLowerCase()))
        .map((v) => ({
          id: v.id,
          name: v.shopName,
          slug: "",
          city: "En ligne",
          country: "Marketplace",
          rating: 5,
          source: "Vendeur direct",
        })),
    ];

    const uniqueByName = new Map<string, (typeof merged)[number]>();
    for (const item of merged) {
      const key = item.name.toLowerCase();
      if (!uniqueByName.has(key)) uniqueByName.set(key, item);
    }
    const list = [...uniqueByName.values()];
    if (!q) return list;
    return list.filter(
      (s) => s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q),
    );
  }, [shops, vendorListings, searchQuery]);

  async function handleClaimSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (passwordInput.length < 8) {
      toast.error("Choisissez un mot de passe d'au moins 8 caractères.");
      return;
    }
    if (passwordInput !== confirmInput) {
      toast.error("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setAuthBusy(true);
    try {
      await claimPassword(passwordInput);
      setPasswordInput("");
      setConfirmInput("");
      toast.success("Mot de passe administrateur enregistré.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur lors de la configuration.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!passwordInput) {
      toast.error("Entrez votre mot de passe administrateur.");
      return;
    }
    setAuthBusy(true);
    try {
      await loginWithPassword(passwordInput);
      setPasswordInput("");
      toast.success("Administration déverrouillée.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Mot de passe incorrect.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGoogleAdmin() {
    setAuthBusy(true);
    try {
      const res = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/admin`,
      });
      if (res.error) {
        toast.error(res.error.message || "Connexion Google impossible.");
        return;
      }
      toast.success("Connecté avec Google.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Connexion Google impossible.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleToggleApp(nextActive: boolean) {
    if (!isPasswordAdmin && !isFirebaseAdmin) {
      toast.error("Déverrouillez l'administration avec votre mot de passe ou Google.");
      return;
    }

    setPendingAction(nextActive ? "activate" : "deactivate");
    try {
      const targetReason = nextActive
        ? DEFAULT_ACTIVE_REASON
        : reasonInput.trim() || DEFAULT_LOCKDOWN_REASON;

      const tasks: Promise<unknown>[] = [];
      if (isPasswordAdmin) {
        tasks.push(updateServerStatus(nextActive, targetReason));
      }
      if (isFirebaseAdmin && user) {
        tasks.push(setSystemStatus(user.id, nextActive, targetReason));
      }

      await Promise.all(tasks);
      toast.success(
        nextActive
          ? "Application activée — l'accès public est rétabli."
          : "Application désactivée — mode protection cyberattaque activé.",
      );
    } catch (error) {
      console.error(error);
      toast.error("Impossible de modifier l'état de l'application.");
    } finally {
      setPendingAction(null);
    }
  }

  async function handleChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newPwd.length < 8) {
      toast.error("Le nouveau mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (newPwd !== confirmNewPwd) {
      toast.error("Les nouveaux mots de passe ne correspondent pas.");
      return;
    }
    setChangeBusy(true);
    try {
      await changePassword(currentPwd, newPwd);
      setCurrentPwd("");
      setNewPwd("");
      setConfirmNewPwd("");
      toast.success("Mot de passe administrateur mis à jour.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Mise à jour impossible.");
    } finally {
      setChangeBusy(false);
    }
  }

  async function handleSignOut() {
    lockAdminSession();
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOutAll();
    navigate({ to: "/", replace: true });
  }

  if (metaLoading || authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <p className="text-sm text-muted-foreground">Chargement de l'espace administrateur…</p>
      </div>
    );
  }

  if (!isAuthorized) {
    const needsSetup = !isClaimed && !envConfigured;
    return (
      <div className="flex min-h-screen flex-col bg-secondary/30">
        <header className="border-b border-border bg-background">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
            <Link to="/" className="flex items-center gap-2 font-bold whitespace-nowrap shrink-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
                <Smartphone className="h-4 w-4" />
              </span>
              PHONE<span className="text-brand">PAY</span>
            </Link>
            <Button asChild variant="outline" size="sm" className="whitespace-nowrap shrink-0">
              <Link to="/">Retour au site</Link>
            </Button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
          <Card className="w-full border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                {needsSetup ? <KeyRound className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
              </span>
              <div>
                <h1 className="text-lg font-bold text-foreground">
                  {needsSetup ? "Définir votre mot de passe Admin" : "Accès Administrateur"}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {needsSetup
                    ? "Créez votre mot de passe personnel (chiffré côté serveur)."
                    : "Entrez votre mot de passe pour contrôler l'application."}
                </p>
              </div>
            </div>

            {needsSetup ? (
              <form onSubmit={handleClaimSubmit} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="admin-new-password">Votre mot de passe (min. 8 caractères)</Label>
                  <Input
                    id="admin-new-password"
                    type="password"
                    autoComplete="new-password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    required
                    minLength={8}
                    maxLength={128}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="admin-confirm-password">Confirmer le mot de passe</Label>
                  <Input
                    id="admin-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    required
                    minLength={8}
                    maxLength={128}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={authBusy}
                  className="w-full bg-gradient-brand text-brand-foreground"
                >
                  {authBusy ? "Enregistrement…" : "Enregistrer et accéder à Admin"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="admin-password">Mot de passe administrateur</Label>
                  <Input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={authBusy}
                  className="w-full bg-gradient-brand text-brand-foreground"
                >
                  {authBusy ? "Vérification…" : "Déverrouiller l'administration"}
                </Button>
              </form>
            )}

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">OU</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              disabled={authBusy}
              onClick={handleGoogleAdmin}
              className="w-full"
            >
              Continuer avec Google (compte Admin)
            </Button>
          </Card>
        </main>
      </div>
    );
  }

  const formattedUpdatedAt = appStatus.updatedAt
    ? new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "short",
        timeStyle: "medium",
      }).format(appStatus.updatedAt)
    : "État initial";

  const activeSectionTitle =
    NAV_ITEMS.find((item) => item.id === section)?.label ?? "Administration";

  return (
    <div className="flex min-h-screen bg-secondary/35 text-foreground">
      {/* Persistent Left Sidebar (Desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
            <Smartphone className="h-4 w-4" />
          </span>
          <span className="font-bold tracking-tight text-sidebar-foreground">
            PHONE<span className="text-brand">PAY</span>
          </span>
          <span className="ml-auto rounded-md bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
            Admin
          </span>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navigation administration">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}

          <div className="my-4 border-t border-sidebar-border pt-4">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Espace vendeur
            </p>
            <Link
              to="/vendor"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <Camera className="h-4 w-4 shrink-0 text-brand" />
              <span className="truncate">Publier une marchandise</span>
            </Link>
          </div>
        </nav>

        <div className="space-y-2 border-t border-sidebar-border p-3">
          <Button asChild variant="outline" size="sm" className="w-full justify-start">
            <Link to="/">
              <ExternalLink className="mr-2 h-4 w-4 shrink-0" />
              Voir la marketplace
            </Link>
          </Button>
          {isPasswordAdmin && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={lockAdminSession}
              className="w-full justify-start text-muted-foreground hover:text-foreground"
            >
              <Lock className="mr-2 h-4 w-4 shrink-0" />
              Verrouiller Admin
            </Button>
          )}
          {user && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="w-full justify-start text-muted-foreground hover:text-destructive"
            >
              <LogOut className="mr-2 h-4 w-4 shrink-0" />
              Déconnexion
            </Button>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-border bg-card">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2 lg:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
                <Smartphone className="h-4 w-4" />
              </span>
              <span className="font-bold">PHONEPAY</span>
            </div>

            <div className="hidden lg:block">
              <div className="text-xs text-muted-foreground">Administration PHONEPAY</div>
              <h1 className="text-base font-bold leading-tight text-foreground">
                {activeSectionTitle}
              </h1>
            </div>

            <div className="relative ml-auto w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher produit, marque, boutique…"
                aria-label="Rechercher produit, marque ou boutique"
                className="h-9 pl-9 text-sm"
              />
            </div>

            <div
              className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 sm:inline-flex ${
                appStatus.isActive
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              }`}
            >
              {appStatus.isActive ? (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{appStatus.isActive ? "App active" : "App désactivée"}</span>
            </div>

            {appStatus.isActive ? (
              <Button
                type="button"
                size="sm"
                disabled={pendingAction !== null || appStatus.loading}
                onClick={() => handleToggleApp(false)}
                className="bg-red-600 text-white hover:bg-red-700 whitespace-nowrap shrink-0"
              >
                {pendingAction === "deactivate" ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldOff className="mr-1.5 h-3.5 w-3.5" />
                )}
                Désactiver
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={pendingAction !== null || appStatus.loading}
                onClick={() => handleToggleApp(true)}
                className="bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
              >
                {pendingAction === "activate" ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                )}
                Activer
              </Button>
            )}
          </div>

          {/* Mobile Section Strip */}
          <div className="flex items-center gap-1 overflow-x-auto border-t border-border px-4 py-2 lg:hidden">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
            <Link
              to="/vendor"
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-brand hover:bg-secondary whitespace-nowrap shrink-0"
            >
              <Camera className="h-3.5 w-3.5" />
              Vendeur
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary whitespace-nowrap shrink-0"
            >
              Site
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 p-4 sm:p-6">
          {(section === "overview" || section === "security") && (
            <Card className="border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground sm:text-lg">
                    Contrôle d'urgence de l'application
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Appuyez sur le bouton rouge pour bloquer immédiatement l'accès public en cas de cyberattaque, et sur le bouton vert pour réactiver PHONEPAY.
                  </p>
                </div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  Mise à jour : {formattedUpdatedAt}
                </div>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
                <div className="space-y-1.5">
                  <Label htmlFor="lockdown-reason">
                    Message affiché aux visiteurs pendant la désactivation
                  </Label>
                  <Input
                    id="lockdown-reason"
                    value={reasonInput}
                    maxLength={300}
                    onChange={(e) => setReasonInput(e.target.value)}
                    placeholder={DEFAULT_LOCKDOWN_REASON}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    size="lg"
                    disabled={pendingAction !== null || appStatus.loading || !appStatus.isActive}
                    onClick={() => handleToggleApp(false)}
                    className="min-h-11 bg-red-600 px-5 font-semibold text-white hover:bg-red-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {pendingAction === "deactivate" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldOff className="mr-2 h-4 w-4" />
                    )}
                    Désactiver l'application
                  </Button>

                  <Button
                    type="button"
                    size="lg"
                    disabled={pendingAction !== null || appStatus.loading || appStatus.isActive}
                    onClick={() => handleToggleApp(true)}
                    className="min-h-11 bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {pendingAction === "activate" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="mr-2 h-4 w-4" />
                    )}
                    Activer l'application
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {section === "overview" && (
            <>
              {/* 4-Column KPI Row */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">
                      Produits catalogue
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
                      <Package className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                    {metrics.totalProducts}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {metrics.inStockCount} disponibles en stock
                  </p>
                </Card>

                <Card className="border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">
                      Articles vendeurs
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Camera className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                    {metrics.totalVendorItems}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Publiés avec photo directe
                  </p>
                </Card>

                <Card className="border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">
                      Boutiques actives
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                      <Store className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                    {metrics.totalShops}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Partenaires & vendeurs
                  </p>
                </Card>

                <Card className="border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">
                      Valeur du stock
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-primary">
                      <TrendingUp className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                    {formatPrice(metrics.catalogValue)}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {metrics.totalStock} unités cumulées
                  </p>
                </Card>
              </div>

              {/* Analytics + Stock Breakdown */}
              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="border border-border bg-card p-5 lg:col-span-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        Répartition du catalogue par marque
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Nombre de modèles et unités en stock selon le catalogue actif.
                      </p>
                    </div>
                  </div>

                  <div className="h-64 w-full">
                    {metrics.brandChartData.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                        Aucune donnée produit disponible pour le moment.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={metrics.brandChartData}
                          margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                          <XAxis
                            dataKey="brand"
                            tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "var(--color-card)",
                              borderColor: "var(--color-border)",
                              borderRadius: "0.5rem",
                              fontSize: "12px",
                            }}
                          />
                          <Bar
                            dataKey="produits"
                            name="Modèles"
                            fill="var(--color-brand)"
                            radius={[6, 6, 0, 0]}
                          />
                          <Bar
                            dataKey="stock"
                            name="Stock"
                            fill="var(--color-primary)"
                            radius={[6, 6, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </Card>

                <Card className="flex flex-col justify-between border border-border bg-card p-5 lg:col-span-4">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      Santé des stocks & publications
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Suivi en temps réel des disponibilités marketplace.
                    </p>

                    <div className="mt-5 space-y-3.5 text-sm">
                      <div className="flex items-center justify-between border-b border-border pb-2.5">
                        <span className="text-muted-foreground">En stock (&gt; 5 unités)</span>
                        <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {Math.max(0, metrics.inStockCount - metrics.lowStockCount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-b border-border pb-2.5">
                        <span className="text-muted-foreground">Stock faible (1–5 unités)</span>
                        <span className="font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                          {metrics.lowStockCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-b border-border pb-2.5">
                        <span className="text-muted-foreground">Rupture de stock</span>
                        <span className="font-semibold tabular-nums text-red-700 dark:text-red-400">
                          {metrics.outOfStockCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Articles vendeurs directs</span>
                        <span className="font-semibold tabular-nums text-brand">
                          {metrics.totalVendorItems}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-border pt-4">
                    <Button
                      asChild
                      className="w-full bg-gradient-brand text-brand-foreground whitespace-nowrap"
                    >
                      <Link to="/vendor">
                        <Camera className="mr-2 h-4 w-4" />
                        Publier une marchandise (photo)
                      </Link>
                    </Button>
                  </div>
                </Card>
              </div>

              {/* Products Overview Table */}
              <Card className="border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      Articles récents & marchandises publiées
                    </h2>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {filteredProducts.length} article(s) affichés
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSection("catalog")}
                    className="whitespace-nowrap shrink-0"
                  >
                    Voir tout le catalogue
                  </Button>
                </div>

                <ProductDataTable
                  products={filteredProducts.slice(0, 10)}
                  loading={productsQuery.isLoading}
                />
              </Card>
            </>
          )}

          {section === "security" && (
            <>
              {isPasswordAdmin && !envConfigured && (
                <Card className="border border-border bg-card p-6">
                  <h2 className="font-semibold text-foreground">
                    Modifier le mot de passe administrateur
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Votre mot de passe est chiffré côté serveur (scrypt) et n'est jamais exposé côté navigateur.
                  </p>
                  <form onSubmit={handleChangePassword} className="mt-4 grid gap-4 md:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="current-admin-pwd">Mot de passe actuel</Label>
                      <Input
                        id="current-admin-pwd"
                        type="password"
                        autoComplete="current-password"
                        value={currentPwd}
                        onChange={(e) => setCurrentPwd(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="next-admin-pwd">Nouveau mot de passe</Label>
                      <Input
                        id="next-admin-pwd"
                        type="password"
                        autoComplete="new-password"
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        required
                        minLength={8}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="confirm-next-admin-pwd">Confirmer</Label>
                      <Input
                        id="confirm-next-admin-pwd"
                        type="password"
                        autoComplete="new-password"
                        value={confirmNewPwd}
                        onChange={(e) => setConfirmNewPwd(e.target.value)}
                        required
                        minLength={8}
                      />
                    </div>
                    <div className="md:col-span-3">
                      <Button type="submit" variant="outline" disabled={changeBusy}>
                        {changeBusy ? "Enregistrement…" : "Mettre à jour le mot de passe"}
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              <Card className="border border-border bg-card p-6">
                <h2 className="font-semibold text-foreground">Modes d'accès administrateur actifs</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-border p-4">
                    <div className="text-xs font-medium text-muted-foreground">
                      Mot de passe personnel Admin
                    </div>
                    <div className="mt-1 text-sm font-semibold text-foreground">
                      {isPasswordAdmin
                        ? "Session déverrouillée (jeton en mémoire uniquement)"
                        : isClaimed || envConfigured
                          ? "Configuré côté serveur"
                          : "Non défini"}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border p-4">
                    <div className="text-xs font-medium text-muted-foreground">
                      Compte Google administrateur
                    </div>
                    <div className="mt-1 text-sm font-semibold text-foreground">
                      {isFirebaseAdmin && user?.email
                        ? `Connecté (${user.email})`
                        : "barakamichaelklg@gmail.com"}
                    </div>
                  </div>
                </div>
              </Card>
            </>
          )}

          {section === "catalog" && (
            <Card className="border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Catalogue complet & marchandises vendeurs
                  </h2>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {filteredProducts.length} article(s) correspondant(s)
                  </p>
                </div>
                <Button
                  asChild
                  size="sm"
                  className="bg-gradient-brand text-brand-foreground whitespace-nowrap shrink-0"
                >
                  <Link to="/vendor">
                    <Camera className="mr-1.5 h-3.5 w-3.5" />
                    Ajouter une marchandise
                  </Link>
                </Button>
              </div>
              <ProductDataTable
                products={filteredProducts}
                loading={productsQuery.isLoading}
              />
            </Card>
          )}

          {section === "shops" && (
            <Card className="border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Boutiques actives sur PHONEPAY
                  </h2>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {filteredShops.length} boutique(s) enregistrée(s)
                  </p>
                </div>
              </div>

              {shopsQuery.isLoading ? (
                <div className="p-6 text-sm text-muted-foreground">Chargement des boutiques…</div>
              ) : filteredShops.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  Aucune boutique ne correspond à votre recherche.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-secondary/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="px-5 py-3">Boutique</th>
                        <th className="px-4 py-3">Localisation</th>
                        <th className="px-4 py-3">Origine</th>
                        <th className="px-4 py-3 text-right">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredShops.map((shop) => (
                        <tr key={shop.id} className="h-12 hover:bg-secondary/30">
                          <td className="px-5 py-2 font-medium text-foreground">
                            {shop.slug ? (
                              <Link
                                to="/shops/$slug"
                                params={{ slug: shop.slug }}
                                className="hover:text-brand hover:underline"
                              >
                                {shop.name}
                              </Link>
                            ) : (
                              shop.name
                            )}
                          </td>
                          <td className="px-4 py-2 text-muted-foreground">
                            {shop.city}, {shop.country}
                          </td>
                          <td className="px-4 py-2">
                            <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                              {shop.source}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-right font-medium tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {Number(shop.rating).toFixed(1)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}

function ProductDataTable({
  products,
  loading,
}: {
  products: CatalogProduct[];
  loading: boolean;
}) {
  if (loading) {
    return <div className="p-6 text-sm text-muted-foreground">Chargement des articles…</div>;
  }

  if (products.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        Aucun article trouvé. Publiez un article depuis l'espace vendeur.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <th className="px-5 py-3">Produit</th>
            <th className="px-4 py-3">Marque</th>
            <th className="px-4 py-3">Boutique</th>
            <th className="px-4 py-3">Stock</th>
            <th className="px-4 py-3 text-right">Prix</th>
            <th className="px-5 py-3 text-right">Source</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {products.map((p) => {
            const thumb = productImage(p);
            const isVendorDirect = p.id.startsWith("lst-");
            return (
              <tr key={p.id} className="h-12 hover:bg-secondary/30">
                <td className="px-5 py-2">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md bg-secondary">
                      {isSafeImage(thumb) ? (
                        <img
                          src={thumb}
                          alt={p.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <Package className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <Link
                      to="/products/$slug"
                      params={{ slug: p.slug }}
                      className="max-w-[240px] truncate font-medium text-foreground hover:text-brand hover:underline"
                    >
                      {p.title}
                    </Link>
                  </div>
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {p.brands?.name ?? "—"}
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {p.shops?.name ?? "Boutique"}
                </td>
                <td className="px-4 py-2 tabular-nums">
                  <span
                    className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                      p.stock > 5
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : p.stock > 0
                          ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                          : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                    }`}
                  >
                    {p.stock}
                  </span>
                </td>
                <td className="px-4 py-2 text-right font-semibold tabular-nums text-foreground">
                  {formatPrice(p.price, p.currency)}
                </td>
                <td className="px-5 py-2 text-right">
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                      isVendorDirect
                        ? "bg-brand/10 text-brand"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {isVendorDirect ? "Vendeur" : "Catalogue"}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
