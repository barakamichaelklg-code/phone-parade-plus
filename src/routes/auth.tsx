import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Smartphone, Mail, Lock, User as UserIcon, Phone, Store, ShoppingBag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

const searchSchema = z.object({
  mode: z.enum(["client", "vendor"]).optional(),
  next: z.enum(["/admin", "/account", "/vendor"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  beforeLoad: async ({ search }) => {
    const target = search.next ?? "/account";
    if (typeof window !== "undefined") {
      await auth.authStateReady();
      if (auth.currentUser) throw redirect({ to: target });
    }
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: target });
  },
  head: () => ({
    meta: [
      { title: "Connexion — PHONEPAY" },
      { name: "description", content: "Connectez-vous ou créez un compte sur PHONEPAY, la marketplace des smartphones et accessoires." },
    ],
  }),
  component: AuthPage,
});

const emailSchema = z.string().trim().email("Email invalide").max(255);
const passwordSchema = z.string().min(6, "6 caractères minimum").max(72);
const nameSchema = z.string().trim().min(2, "Nom trop court").max(100);

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<"client" | "vendor">(search.mode ?? "client");
  const [busy, setBusy] = useState(false);

  const postAuthDestination = search.next ?? (role === "vendor" ? "/vendor" : "/account");

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = emailSchema.safeParse(fd.get("email"));
    const password = passwordSchema.safeParse(fd.get("password"));
    if (!email.success) return toast.error(email.error.issues[0].message);
    if (!password.success) return toast.error(password.error.issues[0].message);

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.data,
      password: password.data,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Bienvenue !");
    navigate({ to: search.next ?? "/account" });
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = nameSchema.safeParse(fd.get("name"));
    const email = emailSchema.safeParse(fd.get("email"));
    const password = passwordSchema.safeParse(fd.get("password"));
    const phone = String(fd.get("phone") ?? "").trim();
    if (!name.success) return toast.error(name.error.issues[0].message);
    if (!email.success) return toast.error(email.error.issues[0].message);
    if (!password.success) return toast.error(password.error.issues[0].message);

    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: email.data,
      password: password.data,
      options: {
        emailRedirectTo: `${window.location.origin}/account`,
        data: { full_name: name.data, phone, role },
      },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Compte créé — vous êtes connecté.");
    navigate({ to: postAuthDestination });
  }

  async function handleGoogle() {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}${postAuthDestination}`,
        extraParams: { role },
      });
      if (result.error) {
        toast.error(result.error.message || "Connexion Google impossible");
        return;
      }
      if (result.redirected) return;
      toast.success("Connecté avec Google !");
      navigate({ to: postAuthDestination });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Connexion Google impossible");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-hero px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2 font-bold text-lg text-brand-foreground">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-background/10 backdrop-blur">
            <Smartphone className="h-5 w-5" />
          </span>
          PHONE<span className="text-accent">PAY</span>
        </Link>

        <Card className="p-6 shadow-brand">
          <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Se connecter</TabsTrigger>
              <TabsTrigger value="signup">Créer un compte</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-6">
              <form onSubmit={handleSignIn} className="space-y-4">
                <Field id="email" name="email" label="Email" type="email" icon={<Mail className="h-4 w-4" />} required />
                <Field id="password" name="password" label="Mot de passe" type="password" icon={<Lock className="h-4 w-4" />} required />
                <Button type="submit" disabled={busy} className="w-full bg-gradient-brand text-brand-foreground hover:opacity-90">
                  {busy ? "Connexion…" : "Se connecter"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-6">
              <div className="mb-4 grid grid-cols-2 gap-2">
                <RoleTile
                  active={role === "client"} onClick={() => setRole("client")}
                  icon={<ShoppingBag className="h-5 w-5" />} title="Client" desc="Acheter"
                />
                <RoleTile
                  active={role === "vendor"} onClick={() => setRole("vendor")}
                  icon={<Store className="h-5 w-5" />} title="Vendeur" desc="Ouvrir une boutique"
                />
              </div>
              <form onSubmit={handleSignUp} className="space-y-4">
                <Field id="name" name="name" label="Nom complet" icon={<UserIcon className="h-4 w-4" />} required />
                <Field id="phone" name="phone" label="Téléphone" type="tel" icon={<Phone className="h-4 w-4" />} />
                <Field id="signup-email" name="email" label="Email" type="email" icon={<Mail className="h-4 w-4" />} required />
                <Field id="signup-password" name="password" label="Mot de passe" type="password" icon={<Lock className="h-4 w-4" />} required />
                <Button type="submit" disabled={busy} className="w-full bg-gradient-brand text-brand-foreground hover:opacity-90">
                  {busy ? "Création…" : "Créer mon compte"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">OU</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <Button variant="outline" className="w-full" onClick={handleGoogle} disabled={busy}>
            <GoogleIcon /> {busy ? "Connexion Google…" : "Continuer avec Google"}
          </Button>
        </Card>

        <p className="mt-4 text-center text-xs text-brand-foreground/70">
          En continuant, vous acceptez les CGU de PHONEPAY.
        </p>
      </div>
    </div>
  );
}

function Field({ id, name, label, type = "text", icon, required }: { id: string; name: string; label: string; type?: string; icon?: React.ReactNode; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        {icon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</span>}
        <Input id={id} name={name} type={type} required={required} className={icon ? "pl-9" : ""} autoComplete={type === "password" ? "current-password" : "on"} />
      </div>
    </div>
  );
}

function RoleTile({ active, onClick, icon, title, desc }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <button
      type="button" onClick={onClick}
      className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all ${
        active ? "border-brand bg-brand/5 shadow-brand" : "border-border hover:border-brand/50"
      }`}
    >
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${active ? "bg-gradient-brand text-brand-foreground" : "bg-secondary text-primary"}`}>{icon}</span>
      <div>
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
    </button>
  );
}

function GoogleIcon() {
  return (
    <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.5 0 10.5-2.1 14.2-5.6l-6.6-5.4C29.6 34.7 26.9 36 24 36c-5.2 0-9.6-3.3-11.2-8l-6.5 5C9.6 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.3-4.1 5.7l6.6 5.4C41.1 36.5 44 30.7 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  );
}
