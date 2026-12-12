import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import { syncFirebaseUserProfile, type MarketplaceRole } from "@/lib/firebase-store";

type SignInOptions = {
  redirect_uri?: string;
  extraParams?: Record<string, string>;
};

export const lovable = {
  auth: {
    signInWithOAuth: async (
      provider: "google" | "apple" | "microsoft" | "lovable",
      opts?: SignInOptions,
    ) => {
      if (provider !== "google" && provider !== "lovable") {
        return {
          redirected: false,
          error: new Error("Seule la connexion Google via Firebase est activée."),
        };
      }

      try {
        const credential = await signInWithPopup(auth, googleProvider);
        const role: MarketplaceRole =
          opts?.extraParams?.role === "vendor" ? "vendor" : "client";

        try {
          await syncFirebaseUserProfile(credential.user, role);
        } catch (syncErr) {
          console.error("Erreur synchronisation profil Firestore:", syncErr);
        }

        const idToken = await credential.user.getIdToken();
        return {
          redirected: false,
          error: undefined,
          tokens: {
            access_token: idToken,
            refresh_token: credential.user.refreshToken,
          },
        };
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";

        let message = "Impossible de finaliser la connexion Google.";
        if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
          message = "Fenêtre Google fermée avant la fin de la connexion.";
        } else if (code === "auth/popup-blocked") {
          message = "Votre navigateur a bloqué la fenêtre Google. Autorisez les pop-ups puis réessayez.";
        } else if (code === "auth/unauthorized-domain") {
          message = "Ce domaine n'est pas encore autorisé dans Firebase Auth.";
        } else if (err instanceof Error && err.message) {
          message = err.message;
        }

        return {
          redirected: false,
          error: new Error(message),
        };
      }
    },
  },
};
