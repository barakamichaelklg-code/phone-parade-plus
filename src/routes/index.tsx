import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  Smartphone, Headphones, Watch, Battery, Cable, Zap,
  ShieldCheck, Truck, MessagesSquare, Store, Search, ArrowRight, Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SmartphoneCatalog } from "@/components/smartphone-catalog";
import heroImg from "@/assets/hero-phonepay.jpg";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

const CATEGORIES = [
  { name: "Smartphones", slug: "smartphones", icon: Smartphone },
  { name: "Écouteurs", slug: "audio", icon: Headphones },
  { name: "Montres", slug: "montres", icon: Watch },
  { name: "Tablettes", slug: "tablettes", icon: Battery },
  { name: "Câbles USB", slug: "chargeurs", icon: Cable },
  { name: "Coques", slug: "coques", icon: Zap },
];

const FEATURES = [
  { icon: ShieldCheck, title: "Paiement sécurisé", desc: "Mobile Money, cartes bancaires, PayPal — protégé de bout en bout." },
  { icon: Truck, title: "Livraison rapide", desc: "Suivi en temps réel et livraison à domicile partout." },
  { icon: MessagesSquare, title: "Chat direct", desc: "Discutez avec le vendeur avant d'acheter, en temps réel." },
  { icon: Store, title: "Milliers de boutiques", desc: "Chaque vendeur validé dispose d'un espace dédié." },
];

function LandingPage() {
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState("");

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = heroQuery.trim();
    navigate({
      to: "/products",
      search: q ? { q, category: "all" } : { category: "smartphones" },
    });
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-hero text-brand-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-2 md:py-24 md:items-center">
          <div>
            <Badge className="mb-4 bg-accent text-accent-foreground hover:bg-accent">Marketplace #1 en Afrique</Badge>
            <h1 className="text-4xl font-bold tracking-tight md:text-6xl">
              Achetez, vendez et discutez <span className="text-accent">en toute sécurité</span>.
            </h1>
            <p className="mt-5 max-w-xl text-base text-brand-foreground/80 md:text-lg">
              PHONEPAY réunit smartphones, écouteurs, montres connectées, chargeurs et tous les accessoires téléphoniques dans une seule marketplace fiable.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex w-full max-w-lg items-center gap-2 rounded-xl bg-background p-2 shadow-brand"
            >
              <Search className="ml-2 h-5 w-5 text-muted-foreground" />
              <Input
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder="Rechercher un iPhone, un chargeur, une montre…"
                className="border-0 bg-transparent text-foreground shadow-none focus-visible:ring-0"
              />
              <Button type="submit" className="bg-gradient-brand text-brand-foreground hover:opacity-90">
                Chercher
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
                <Link to="/products">Explorer les smartphones</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-brand-foreground/30 bg-transparent text-brand-foreground hover:bg-brand-foreground/10">
                <Link to="/auth" search={{ mode: "vendor" } as never}>
                  Vendre sur PHONEPAY <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="mt-8 flex items-center gap-6 text-sm text-brand-foreground/80">
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-accent text-accent" /> 4.8/5
              </div>
              <div>10 000+ vendeurs</div>
              <div>50 000+ produits</div>
            </div>
          </div>

          <div className="relative">
            <img
              src={heroImg}
              alt="Smartphones et accessoires disponibles sur PHONEPAY"
              className="mx-auto w-full max-w-lg rounded-2xl shadow-brand"
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold md:text-3xl">Catégories populaires</h2>
            <p className="text-muted-foreground">Trouvez rapidement ce dont vous avez besoin.</p>
          </div>
          <Link to="/products" className="text-sm font-semibold text-brand hover:underline">
            Voir tout le catalogue
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map(({ name, slug, icon: Icon }) => (
            <Link key={name} to="/products" search={{ category: slug }}>
              <Card className="group flex cursor-pointer flex-col items-center justify-center gap-3 p-6 shadow-soft transition-all hover:-translate-y-1 hover:shadow-brand">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-gradient-brand group-hover:text-brand-foreground">
                  <Icon className="h-6 w-6" />
                </span>
                <span className="text-sm font-medium">{name}</span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* SMARTPHONE CATALOG */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 pb-16">
        <SmartphoneCatalog
          defaultCategory="smartphones"
          showCategoryTabs={false}
          title="Catalogue smartphones"
          subtitle="Filtrez par marque, fourchette de prix, RAM et capteur photo pour trouver le téléphone idéal."
        />
      </section>

      {/* FEATURES */}
      <section id="how" className="bg-secondary/40 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold md:text-3xl">Pourquoi PHONEPAY ?</h2>
            <p className="mt-2 text-muted-foreground">Une expérience marketplace pensée pour la confiance.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <Card key={title} className="p-6 shadow-soft">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-gradient-brand text-brand-foreground shadow-brand">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA VENDOR */}
      <section id="shops" className="mx-auto max-w-7xl px-4 py-16">
        <Card className="overflow-hidden bg-gradient-hero p-10 text-brand-foreground shadow-brand md:p-14">
          <div className="grid gap-6 md:grid-cols-2 md:items-center">
            <div>
              <Badge className="mb-3 bg-accent text-accent-foreground hover:bg-accent">Vendeurs</Badge>
              <h2 className="text-3xl font-bold md:text-4xl">Ouvrez votre boutique en 5 minutes</h2>
              <p className="mt-3 text-brand-foreground/80">
                Créez votre profil vendeur, ajoutez vos produits, gérez vos commandes et discutez avec vos clients — tout depuis un dashboard clair et puissant.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
                <Link to="/auth" search={{ mode: "vendor" } as never}>Devenir vendeur</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-brand-foreground/30 bg-transparent text-brand-foreground hover:bg-brand-foreground/10">
                <Link to="/auth">Se connecter</Link>
              </Button>
            </div>
          </div>
        </Card>
      </section>

      <SiteFooter />
    </div>
  );
}
