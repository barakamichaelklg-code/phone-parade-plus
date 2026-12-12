import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Smartphone, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOutAll } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";

interface Props {
  title: string;
  subtitle?: string;
  badge?: string;
  children: ReactNode;
}

export function DashboardShell({ title, subtitle, badge, children }: Props) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOutAll();
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="min-h-screen bg-secondary/30">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
              <Smartphone className="h-4 w-4" />
            </span>
            PHONE<span className="text-brand">PAY</span>
          </Link>
          {badge && (
            <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
              {badge}
            </span>
          )}
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="whitespace-nowrap shrink-0">
              <Link to="/">Voir le site</Link>
            </Button>
            <Button variant="ghost" size="sm" className="whitespace-nowrap shrink-0" onClick={signOut}>
              <LogOut className="mr-2 h-4 w-4" /> Déconnexion
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
