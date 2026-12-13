import { createVerify, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import firebaseConfig from "../../firebase-applet-config.json";

const UPLOAD_DIR = path.resolve(process.cwd(), ".uploads");
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_EXT: Record<string, "jpg" | "png" | "webp"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const EXT_CONTENT_TYPE: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const globalMedia = globalThis as typeof globalThis & {
  __phonepayMediaCache?: Map<string, { buf: Buffer; mime: string }>;
  __phonepayGoogleCerts?: { certs: Record<string, string>; expiresAt: number };
};

function getMemoryMediaCache() {
  if (!globalMedia.__phonepayMediaCache) {
    globalMedia.__phonepayMediaCache = new Map();
  }
  return globalMedia.__phonepayMediaCache;
}

function resolveSafeUploadPath(filename: string): string | null {
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) return null;
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) return null;
  return resolved;
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const cached = globalMedia.__phonepayGoogleCerts;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.certs;
  }

  const res = await fetch(
    "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com",
  );
  if (!res.ok) {
    throw new Error("Impossible de récupérer les certificats Google.");
  }
  const certs = (await res.json()) as Record<string, string>;
  globalMedia.__phonepayGoogleCerts = {
    certs,
    expiresAt: Date.now() + 1000 * 60 * 30,
  };
  return certs;
}

async function verifyFirebaseIdToken(token: string): Promise<string | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  try {
    const header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8")) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
    };

    if (header.alg !== "RS256" || !header.kid) return null;
    if (payload.aud !== firebaseConfig.projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${firebaseConfig.projectId}`) return null;
    if (!payload.sub || typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) {
      return null;
    }

    const certs = await fetchGooglePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = createVerify("RSA-SHA256");
    verifier.update(`${headerB64}.${payloadB64}`);
    const valid = verifier.verify(cert, Buffer.from(sigB64, "base64url"));
    return valid ? payload.sub : null;
  } catch {
    return null;
  }
}

export interface VerifiedUserIdentity {
  uid: string;
  provider: "firebase" | "supabase" | "admin";
}

export async function verifyUserIdentity(
  authHeader: string | null,
): Promise<VerifiedUserIdentity | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const { verifyAdminBearerToken } = await import("@/lib/admin-auth.server");
  if (verifyAdminBearerToken(authHeader)) {
    return { uid: "admin", provider: "admin" };
  }

  const fbUid = await verifyFirebaseIdToken(token);
  if (fbUid) {
    return { uid: fbUid, provider: "firebase" };
  }

  try {
    const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY =
      process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      return null;
    }
    const { createClient } = await import("@supabase/supabase-js");
    const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await sb.auth.getUser(token);
    if (!error && data.user?.id) {
      return { uid: data.user.id, provider: "supabase" };
    }
    return null;
  } catch {
    return null;
  }
}

export async function verifyVendorUploadAuth(authHeader: string | null): Promise<boolean> {
  const identity = await verifyUserIdentity(authHeader);
  return Boolean(identity);
}

export async function storeVendorImageFromDataUrl(
  dataUrl: string,
): Promise<{ ok: true; url: string } | { ok: false; status: number; error: string }> {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    return {
      ok: false,
      status: 400,
      error: "Format d'image invalide. Utilisez PNG, JPEG ou WebP.",
    };
  }

  const mime = match[1];
  const ext = ALLOWED_MIME_EXT[mime];
  if (!ext) {
    return { ok: false, status: 400, error: "Format d'image non pris en charge." };
  }

  const buf = Buffer.from(match[2], "base64");
  if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "La photo dépasse la limite autorisée (2 Mo maximum).",
    };
  }

  const filename = `${randomUUID()}.${ext}`;
  const targetPath = resolveSafeUploadPath(filename);
  if (!targetPath) {
    return { ok: false, status: 400, error: "Nom de fichier invalide." };
  }

  getMemoryMediaCache().set(filename, { buf, mime });
  try {
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(targetPath, buf);
  } catch {
    // Memory cache already retains uploaded buffer if disk is ephemeral
  }

  return { ok: true, url: `/api/vendor-media?id=${filename}` };
}

export async function readVendorImage(
  id: string,
): Promise<{ buf: Buffer; mime: string } | null> {
  const targetPath = resolveSafeUploadPath(id);
  if (!targetPath) return null;

  const cached = getMemoryMediaCache().get(id);
  if (cached) return cached;

  const ext = path.extname(id).slice(1);
  const mime = EXT_CONTENT_TYPE[ext];
  if (!mime) return null;

  try {
    const buf = await readFile(targetPath);
    getMemoryMediaCache().set(id, { buf, mime });
    return { buf, mime };
  } catch {
    return null;
  }
}
