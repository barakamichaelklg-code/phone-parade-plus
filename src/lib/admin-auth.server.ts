import { createHmac, createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export interface ServerSystemStatus {
  isActive: boolean;
  reason: string;
  updatedAt: string | null;
}

interface AdminVaultState {
  claimedHash: string | null;
  sessionKey: Buffer | null;
  systemStatus: ServerSystemStatus;
}

const DEFAULT_ACTIVE_REASON = "Plateforme opérationnelle et sécurisée.";
const DEFAULT_LOCKDOWN_REASON =
  "Application temporairement désactivée par l'administrateur pour protection contre une cyberattaque.";

const globalForAdmin = globalThis as typeof globalThis & {
  __phonepayAdminVault?: AdminVaultState;
};

function getVault(): AdminVaultState {
  if (!globalForAdmin.__phonepayAdminVault) {
    globalForAdmin.__phonepayAdminVault = {
      claimedHash: null,
      sessionKey: null,
      systemStatus: {
        isActive: true,
        reason: DEFAULT_ACTIVE_REASON,
        updatedAt: null,
      },
    };
  }
  return globalForAdmin.__phonepayAdminVault;
}

function getSessionSecret(): Buffer {
  const envSecret = (process.env.ADMIN_SESSION_SECRET || process.env.JWT_SECRET || "").trim();
  if (envSecret.length >= 16) {
    return createHash("sha256").update(envSecret).digest();
  }
  const vault = getVault();
  if (!vault.sessionKey) {
    vault.sessionKey = randomBytes(32);
  }
  return vault.sessionKey;
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? "").trim();
}

function hashScrypt(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

function verifyScrypt(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

function verifyPlainConstantTime(candidate: string, expected: string): boolean {
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function getAdminAuthMeta(authHeader: string | null) {
  const vault = getVault();
  const envConfigured = getEnvPasscode().length > 0;
  const isClaimed = envConfigured || Boolean(vault.claimedHash);
  const authenticated = verifyAdminBearerToken(authHeader);
  return { envConfigured, isClaimed, authenticated };
}

export function issueAdminToken(): string {
  const payload = {
    role: "admin",
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 8,
    jti: randomBytes(12).toString("hex"),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getSessionSecret()).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifyAdminBearerToken(authHeader: string | null): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return false;
  const payloadB64 = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!payloadB64 || !providedSig) return false;

  const expectedSig = createHmac("sha256", getSessionSecret()).update(payloadB64).digest("base64url");
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === "admin" && typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function claimAdminPassword(password: string): { ok: true; token: string } | { ok: false; status: number; error: string } {
  const envPass = getEnvPasscode();
  const vault = getVault();

  if (envPass.length > 0) {
    return {
      ok: false,
      status: 403,
      error: "Un mot de passe administrateur est déjà défini dans la configuration serveur.",
    };
  }
  if (vault.claimedHash) {
    return {
      ok: false,
      status: 409,
      error: "Le mot de passe administrateur a déjà été défini.",
    };
  }
  if (password.length < 8 || password.length > 128) {
    return {
      ok: false,
      status: 400,
      error: "Le mot de passe doit contenir entre 8 et 128 caractères.",
    };
  }

  vault.claimedHash = hashScrypt(password);
  return { ok: true, token: issueAdminToken() };
}

export function authenticateAdminPassword(password: string): { ok: true; token: string } | { ok: false; status: number; error: string } {
  const envPass = getEnvPasscode();
  const vault = getVault();

  if (envPass.length > 0) {
    if (!verifyPlainConstantTime(password, envPass)) {
      return { ok: false, status: 401, error: "Mot de passe administrateur incorrect." };
    }
    return { ok: true, token: issueAdminToken() };
  }

  if (!vault.claimedHash) {
    return {
      ok: false,
      status: 400,
      error: "Aucun mot de passe défini. Créez d'abord votre mot de passe administrateur.",
    };
  }

  if (!verifyScrypt(password, vault.claimedHash)) {
    return { ok: false, status: 401, error: "Mot de passe administrateur incorrect." };
  }

  return { ok: true, token: issueAdminToken() };
}

export function changeAdminPassword(
  authHeader: string | null,
  currentPassword: string,
  newPassword: string,
): { ok: true } | { ok: false; status: number; error: string } {
  if (!verifyAdminBearerToken(authHeader)) {
    return { ok: false, status: 401, error: "Session administrateur expirée ou invalide." };
  }
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return {
      ok: false,
      status: 403,
      error: "Le mot de passe est géré via la variable serveur ADMIN_PASSCODE.",
    };
  }
  const vault = getVault();
  if (!vault.claimedHash || !verifyScrypt(currentPassword, vault.claimedHash)) {
    return { ok: false, status: 401, error: "Mot de passe actuel incorrect." };
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return {
      ok: false,
      status: 400,
      error: "Le nouveau mot de passe doit contenir entre 8 et 128 caractères.",
    };
  }
  vault.claimedHash = hashScrypt(newPassword);
  return { ok: true };
}

export function getServerSystemStatus(): ServerSystemStatus {
  return { ...getVault().systemStatus };
}

export function updateServerSystemStatus(
  isActive: boolean,
  reason?: string,
): ServerSystemStatus {
  const vault = getVault();
  const cleanReason =
    (reason ?? "").trim().slice(0, 300) ||
    (isActive ? DEFAULT_ACTIVE_REASON : DEFAULT_LOCKDOWN_REASON);

  vault.systemStatus = {
    isActive,
    reason: cleanReason,
    updatedAt: new Date().toISOString(),
  };
  return { ...vault.systemStatus };
}
