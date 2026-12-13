import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const STORE_DIR = path.resolve(process.cwd(), ".uploads");
const STORE_FILE = path.resolve(STORE_DIR, "public-listings.json");

export interface PublicListingRecord {
  id: string;
  ownerId: string;
  shopName: string;
  title: string;
  brand: string;
  price: number;
  currency: string;
  stock: number;
  ram?: string;
  memory?: string;
  camera?: string;
  description?: string;
  imageUrl: string;
  createdAt: string;
}

const globalListings = globalThis as typeof globalThis & {
  __phonepayPublicListings?: PublicListingRecord[];
  __phonepayPublicListingsLoaded?: boolean;
};

async function ensureLoaded(): Promise<PublicListingRecord[]> {
  if (globalListings.__phonepayPublicListingsLoaded && globalListings.__phonepayPublicListings) {
    return globalListings.__phonepayPublicListings;
  }
  try {
    const raw = await readFile(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      globalListings.__phonepayPublicListings = parsed as PublicListingRecord[];
      globalListings.__phonepayPublicListingsLoaded = true;
      return globalListings.__phonepayPublicListings;
    }
  } catch {
    // Initialize empty list when file does not exist yet
  }
  globalListings.__phonepayPublicListings = globalListings.__phonepayPublicListings ?? [];
  globalListings.__phonepayPublicListingsLoaded = true;
  return globalListings.__phonepayPublicListings;
}

async function persistListings(items: PublicListingRecord[]) {
  globalListings.__phonepayPublicListings = items;
  globalListings.__phonepayPublicListingsLoaded = true;
  try {
    await mkdir(STORE_DIR, { recursive: true });
    await writeFile(STORE_FILE, JSON.stringify(items, null, 2), "utf8");
  } catch {
    // Memory cache remains active if filesystem is read-only
  }
}

export async function listPublicListings(ownerId?: string): Promise<PublicListingRecord[]> {
  const all = await ensureLoaded();
  const filtered = ownerId ? all.filter((item) => item.ownerId === ownerId) : all;
  return [...filtered].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function getPublicListingById(id: string): Promise<PublicListingRecord | null> {
  const all = await ensureLoaded();
  return all.find((item) => item.id === id) ?? null;
}

export async function createPublicListing(
  ownerId: string,
  input: Omit<PublicListingRecord, "id" | "ownerId" | "createdAt">,
): Promise<PublicListingRecord> {
  const all = await ensureLoaded();
  const record: PublicListingRecord = {
    id: `pub-${randomUUID().slice(0, 12)}`,
    ownerId,
    shopName: input.shopName.trim().slice(0, 120) || "Boutique PHONEPAY",
    title: input.title.trim().slice(0, 160),
    brand: input.brand.trim().slice(0, 60) || "Smartphone",
    price: Math.max(0, Number(input.price)),
    currency: (input.currency || "CDF").slice(0, 10),
    stock: Math.min(9999, Math.max(0, Math.round(input.stock))),
    ram: input.ram?.trim().slice(0, 32) || undefined,
    memory: input.memory?.trim().slice(0, 32) || undefined,
    camera: input.camera?.trim().slice(0, 80) || undefined,
    description: input.description?.trim().slice(0, 1000) || undefined,
    imageUrl: input.imageUrl.trim().slice(0, 500),
    createdAt: new Date().toISOString(),
  };
  await persistListings([record, ...all]);
  return record;
}

export async function deletePublicListing(
  id: string,
  requesterUid: string,
  isAdmin: boolean,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const all = await ensureLoaded();
  const target = all.find((item) => item.id === id);
  if (!target) {
    return { ok: false, status: 404, error: "Article introuvable." };
  }
  if (!isAdmin && target.ownerId !== requesterUid) {
    return { ok: false, status: 403, error: "Vous ne pouvez supprimer que vos propres articles." };
  }
  await persistListings(all.filter((item) => item.id !== id));
  return { ok: true };
}
