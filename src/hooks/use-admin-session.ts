import { useCallback, useEffect, useState } from "react";

interface AdminAuthMeta {
  envConfigured: boolean;
  isClaimed: boolean;
  authenticated: boolean;
}

// Held strictly in JS memory (never localStorage, sessionStorage, or cookies)
let memoryAdminToken: string | null = null;
const tokenListeners = new Set<(token: string | null) => void>();

function setMemoryAdminToken(next: string | null) {
  memoryAdminToken = next;
  for (const listener of tokenListeners) {
    listener(next);
  }
}

export function getMemoryAdminToken(): string | null {
  return memoryAdminToken;
}

export function useAdminSession() {
  const [token, setToken] = useState<string | null>(memoryAdminToken);
  const [meta, setMeta] = useState<AdminAuthMeta>({
    envConfigured: false,
    isClaimed: false,
    authenticated: false,
  });
  const [metaLoading, setMetaLoading] = useState(typeof window !== "undefined");

  useEffect(() => {
    const onChange = (next: string | null) => setToken(next);
    tokenListeners.add(onChange);
    return () => {
      tokenListeners.delete(onChange);
    };
  }, []);

  const refreshMeta = useCallback(async (overrideToken?: string | null) => {
    if (typeof window === "undefined") return;
    setMetaLoading(true);
    try {
      const activeToken = overrideToken !== undefined ? overrideToken : memoryAdminToken;
      const res = await fetch("/api/admin-auth", {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {},
      });
      if (!res.ok) return;
      const data = (await res.json()) as AdminAuthMeta;
      setMeta(data);
      if (activeToken && !data.authenticated) {
        setMemoryAdminToken(null);
      }
    } finally {
      setMetaLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMeta();
  }, [refreshMeta]);

  const claimPassword = useCallback(
    async (password: string) => {
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "claim", password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || "Impossible d'enregistrer le mot de passe.");
      }
      setMemoryAdminToken(data.token);
      setMeta((m) => ({ ...m, isClaimed: true, authenticated: true }));
      return data.token;
    },
    [],
  );

  const loginWithPassword = useCallback(async (password: string) => {
    const res = await fetch("/api/admin-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "login", password }),
    });
    const data = (await res.json()) as { token?: string; error?: string };
    if (!res.ok || !data.token) {
      throw new Error(data.error || "Mot de passe incorrect.");
    }
    setMemoryAdminToken(data.token);
    setMeta((m) => ({ ...m, authenticated: true }));
    return data.token;
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const activeToken = memoryAdminToken;
      if (!activeToken) throw new Error("Session administrateur requise.");
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({ action: "change", currentPassword, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Impossible de modifier le mot de passe.");
      }
    },
    [],
  );

  const updateServerStatus = useCallback(async (isActive: boolean, reason: string) => {
    const activeToken = memoryAdminToken;
    if (!activeToken) throw new Error("Authentification par mot de passe requise.");
    const res = await fetch("/api/system-status", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${activeToken}`,
      },
      body: JSON.stringify({ isActive, reason }),
    });
    const data = (await res.json()) as {
      isActive?: boolean;
      reason?: string;
      updatedAt?: string | null;
      error?: string;
    };
    if (!res.ok) {
      if (res.status === 401) setMemoryAdminToken(null);
      throw new Error(data.error || "Impossible de mettre à jour le statut.");
    }
    window.dispatchEvent(new CustomEvent("phonepay:system-status-updated", { detail: data }));
    return data;
  }, []);

  const lockAdminSession = useCallback(() => {
    setMemoryAdminToken(null);
    setMeta((m) => ({ ...m, authenticated: false }));
  }, []);

  return {
    token,
    isPasswordAdmin: Boolean(token),
    envConfigured: meta.envConfigured,
    isClaimed: meta.isClaimed,
    metaLoading,
    refreshMeta,
    claimPassword,
    loginWithPassword,
    changePassword,
    updateServerStatus,
    lockAdminSession,
  };
}
