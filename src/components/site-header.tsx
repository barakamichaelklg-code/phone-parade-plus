import { Link, useNavigate } from "@tanstack/react-router";
import { Smartphone, ShoppingCart, User as UserIcon, LogOut, LayoutDashboard, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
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
  const { user, primaryRole, loading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const dashboardPath =
    primaryRole === "admin" ? "/admin" :
    primaryRole === "vendor" ? "/vendor" : "/account";

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-brand text-brand-foreground shadow-brand">
            <Smartphone className="h-5 w-5" />
          </span>
          <span>
            PHONE<span className="text-brand">PAY</span>
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
          <Link to="/" className="hover:text-foreground transition-colors" activeOptions={{ exact: true }}>Accueil</Link>
          <Link to="/" hash="categories" className="hover:text-foreground transition-colors">Catégories</Link>
          <Link to="/" hash="shops" className="hover:text-foreground transition-colors">Boutiques</Link>
          <Link to="/" hash="how" className="hover:text-foreground transition-colors">Comment ça marche</Link>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="Rechercher">
            <Search className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Panier">
            <ShoppingCart className="h-5 w-5" />
          </Button>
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
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" /> Se déconnecter
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm" className="bg-gradient-brand text-brand-foreground hover:opacity-90 shadow-brand">
              <Link to="/auth">Se connecter</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
