import { Link } from "@tanstack/react-router";
import { Smartphone } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-bold text-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground">
              <Smartphone className="h-4 w-4" />
            </span>
            PHONE<span className="text-brand">PAY</span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Achetez, vendez et discutez en toute sécurité.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Marketplace</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/" className="hover:text-foreground">Smartphones</Link></li>
            <li><Link to="/" className="hover:text-foreground">Accessoires</Link></li>
            <li><Link to="/" className="hover:text-foreground">Boutiques</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Vendre</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/auth" search={{ mode: "vendor" }}>Devenir vendeur</Link></li>
            <li><Link to="/vendor" className="hover:text-foreground">Dashboard</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Support</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/" className="hover:text-foreground">Aide</Link></li>
            <li><Link to="/" className="hover:text-foreground">Contact</Link></li>
            <li><Link to="/admin" className="hover:text-foreground">Administration</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} PHONEPAY. Tous droits réservés.
      </div>
    </footer>
  );
}
