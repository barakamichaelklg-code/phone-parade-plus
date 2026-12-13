import { Link, useNavigate } from "@tanstack/react-router";
import { Smartphone, ShoppingCart, User as UserIcon, LogOut, LayoutDashboard, Search, Shield, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { useAdminSession } from "@/hooks/use-admin-session";
import { useQueryClient } from "@tanstack/react-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function SiteHeader() {
  const { user, primaryRole, hasRole, loading, signOut } = useAuth();
  const { isPasswordAdmin } = useAdminSession();
  const { count } = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isAdmin = hasRole("admin") || isPasswordAdmin;
  const dashboardPath =
    primaryRole === "admin" ? "/admin" :
    primaryRole === "vendor" ? "/vendor" : "/account";

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-bold text-lg tracking-tight whitespace-nowrap">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-brand text-brand-foreground shadow-brand">
            <Smartphone className="h-5 w-5" />
          </span>
          <span>
            PHONE<span className="text-brand">PAY</span>
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
          <Link to="/" className="hover:text-foreground transition-colors whitespace-nowrap" activeOptions={{ exact: true }}>Accueil</Link>
          <Link to="/products" className="hover:text-foreground transition-colors whitespace-nowrap">Smartphones</Link>
          <Link to="/shops" className="hover:text-foreground transition-colors whitespace-nowrap">Boutiques</Link>
          <Link to="/vendor" className="hover:text-foreground transition-colors whitespace-nowrap">Publier</Link>
          <Link to="/" hash="how" className="hover:text-foreground transition-colors whitespace-nowrap">Comment ça marche</Link>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Button asChild variant="ghost" size="icon" aria-label="Rechercher">
            <Link to="/products">
              <Search className="h-5 w-5" />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon" aria-label="Panier" className="relative">
            <Link to="/cart">
              <ShoppingCart className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground tabular-nums">
                  {count}
                </span>
              )}
            </Link>
          </Button>
          {(isAdmin || (!loading && !user)) && (
            <Button asChild variant="outline" size="sm" className="whitespace-nowrap shrink-0">
              <Link to="/admin">
                <Shield className="mr-1.5 h-4 w-4" />
                Admin
              </Link>
            </Button>
          )}
          {loading ? null : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Compte">
                  <UserIcon className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate({ to: dashboardPath })}>
                  <LayoutDashboard className="mr-2 h-4 w-4" /> Mon espace
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate({ to: "/vendor" })}>
                  <Store className="mr-2 h-4 w-4" /> Publier une marchandise
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem onClick={() => navigate({ to: "/admin" })}>
                    <Shield className="mr-2 h-4 w-4" /> Administration
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" /> Se déconnecter
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm" className="bg-gradient-brand text-brand-foreground hover:opacity-90 shadow-brand whitespace-nowrap shrink-0">
              <Link to="/auth">Se connecter</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
