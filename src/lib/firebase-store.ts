import type { User as FirebaseUser } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";

export type MarketplaceRole = "client" | "vendor";

export interface FirestoreCartItemRecord {
  id: string;
  userId: string;
  productId: string;
  productSlug: string;
  title: string;
  price: number;
  currency: string;
  imageUrl?: string;
  shopId: string;
  shopName?: string;
  quantity: number;
  savedForLater: boolean;
}

export interface FirestoreOrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  shopId: string;
  paymentMethod: string;
  status: "pending" | "paid" | "shipped" | "delivered" | "cancelled";
  subtotal: number;
  shippingAmount: number;
  totalAmount: number;
  currency: string;
  shippingCity: string;
  shippingCountry: string;
  itemsCount: number;
  itemsSummary: string;
  createdAt?: unknown;
}

export interface FirestoreComparisonRecord {
  id: string;
  userId: string;
  title: string;
  productIds: string[];
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128);
  return cleaned || "item";
}

export async function syncFirebaseUserProfile(
  user: FirebaseUser,
  requestedRole: MarketplaceRole = "client",
): Promise<void> {
  if (!user.uid || !user.emailVerified) return;

  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const userRef = doc(db, "users", user.uid);
  const privateRef = doc(db, "users", user.uid, "private", "info");

  const displayName = (user.displayName || user.email?.split("@")[0] || "Client PHONEPAY")
    .trim()
    .slice(0, 120);
  const photoUrl = (user.photoURL || "").trim().slice(0, 500);
  const email = (user.email || "").trim().slice(0, 255);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const batch = writeBatch(db);
      const profilePayload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        role: requestedRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoUrl) profilePayload.photoUrl = photoUrl;

      batch.set(userRef, profilePayload);
      batch.set(privateRef, {
        uid: user.uid,
        email,
        language: "fr",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return;
    }

    const existingData = snap.data();
    const profilePatch: Record<string, unknown> = {
      displayName,
      updatedAt: serverTimestamp(),
    };
    if (photoUrl) profilePatch.photoUrl = photoUrl;
    else if (typeof existingData.photoUrl === "string") profilePatch.photoUrl = existingData.photoUrl;

    if (existingData.displayName !== displayName || (photoUrl && existingData.photoUrl !== photoUrl)) {
      await updateDoc(userRef, profilePatch);
    }

    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(privateRef, {
        uid: user.uid,
        email,
        language: "fr",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else if (email && privateSnap.data().email !== email) {
      await updateDoc(privateRef, {
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
    throw error instanceof Error ? error : new Error(privatePath);
  }
}

export async function fetchFirebaseUserRoles(user: FirebaseUser): Promise<("client" | "vendor" | "admin")[]> {
  const roles = new Set<"client" | "vendor" | "admin">(["client"]);
  if (user.emailVerified && user.email?.toLowerCase() === "barakamichaelklg@gmail.com") {
    roles.add("admin");
  }

  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));
    if (userSnap.exists()) {
      const r = userSnap.data().role;
      if (r === "vendor" || r === "client") roles.add(r);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
  }

  try {
    const adminSnap = await getDoc(doc(db, "admins", user.uid));
    if (adminSnap.exists()) roles.add("admin");
  } catch {
    // Non-admins do not require admin document access if denied
  }

  return [...roles];
}

export async function fetchFirestoreCart(uid: string): Promise<FirestoreCartItemRecord[]> {
  const path = `users/${uid}/cart`;
  try {
    const q = query(collection(db, "users", uid, "cart"), orderBy("createdAt", "asc"), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId ?? uid),
        productId: String(data.productId ?? d.id),
        productSlug: String(data.productSlug ?? ""),
        title: String(data.title ?? ""),
        price: Number(data.price ?? 0),
        currency: String(data.currency ?? "XOF"),
        imageUrl: typeof data.imageUrl === "string" ? data.imageUrl : undefined,
        shopId: String(data.shopId ?? ""),
        shopName: typeof data.shopName === "string" ? data.shopName : undefined,
        quantity: Number(data.quantity ?? 1),
        savedForLater: Boolean(data.savedForLater),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertFirestoreCartItem(
  uid: string,
  input: Omit<FirestoreCartItemRecord, "id" | "userId" | "savedForLater">,
): Promise<void> {
  const itemId = sanitizeId(input.productId);
  const path = `users/${uid}/cart/${itemId}`;
  const itemRef = doc(db, "users", uid, "cart", itemId);
  try {
    const existingSnap = await getDoc(itemRef);
    if (existingSnap.exists()) {
      const currentQty = Number(existingSnap.data().quantity ?? 0);
      const nextQty = Math.min(99, Math.max(1, currentQty + input.quantity));
      await updateDoc(itemRef, {
        quantity: nextQty,
        savedForLater: false,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const payload: Record<string, unknown> = {
      userId: uid,
      productId: sanitizeId(input.productId),
      productSlug: input.productSlug.slice(0, 160),
      title: input.title.slice(0, 200),
      price: Math.max(0, Number(input.price)),
      currency: (input.currency || "XOF").slice(0, 10),
      shopId: sanitizeId(input.shopId),
      quantity: Math.min(99, Math.max(1, Math.round(input.quantity))),
      savedForLater: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.imageUrl) payload.imageUrl = input.imageUrl.slice(0, 500);
    if (input.shopName) payload.shopName = input.shopName.slice(0, 160);

    const batch = writeBatch(db);
    batch.set(itemRef, payload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateFirestoreCartItem(
  uid: string,
  itemId: string,
  patch: { quantity?: number; savedForLater?: boolean },
): Promise<void> {
  const safeId = sanitizeId(itemId);
  const path = `users/${uid}/cart/${safeId}`;
  try {
    const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.quantity !== undefined) {
      updates.quantity = Math.min(99, Math.max(1, Math.round(patch.quantity)));
    }
    if (patch.savedForLater !== undefined) {
      updates.savedForLater = patch.savedForLater;
    }
    await updateDoc(doc(db, "users", uid, "cart", safeId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeFirestoreCartItem(uid: string, itemId: string): Promise<void> {
  const safeId = sanitizeId(itemId);
  const path = `users/${uid}/cart/${safeId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "cart", safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearFirestoreActiveCart(uid: string, itemIds: string[]): Promise<void> {
  if (itemIds.length === 0) return;
  const path = `users/${uid}/cart`;
  try {
    const batch = writeBatch(db);
    for (const id of itemIds) {
      batch.delete(doc(db, "users", uid, "cart", sanitizeId(id)));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createFirestoreOrder(
  uid: string,
  input: Omit<FirestoreOrderRecord, "id" | "userId" | "createdAt">,
): Promise<string> {
  const orderId = sanitizeId(input.orderNumber);
  const path = `users/${uid}/orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, "users", uid, "orders", orderId), {
      orderNumber: input.orderNumber.slice(0, 64),
      userId: uid,
      shopId: sanitizeId(input.shopId),
      paymentMethod: input.paymentMethod.slice(0, 40),
      status: input.status === "paid" ? "paid" : "pending",
      subtotal: Math.max(0, Number(input.subtotal)),
      shippingAmount: Math.max(0, Number(input.shippingAmount)),
      totalAmount: Math.max(0, Number(input.totalAmount)),
      currency: (input.currency || "XOF").slice(0, 10),
      shippingCity: input.shippingCity.trim().slice(0, 100),
      shippingCountry: input.shippingCountry.trim().slice(0, 100),
      itemsCount: Math.min(100, Math.max(1, Math.round(input.itemsCount))),
      itemsSummary: input.itemsSummary.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return input.orderNumber;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchFirestoreOrders(uid: string): Promise<FirestoreOrderRecord[]> {
  const path = `users/${uid}/orders`;
  try {
    const q = query(collection(db, "users", uid, "orders"), orderBy("createdAt", "desc"), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orderNumber: String(data.orderNumber ?? d.id),
        userId: String(data.userId ?? uid),
        shopId: String(data.shopId ?? ""),
        paymentMethod: String(data.paymentMethod ?? ""),
        status: (data.status as FirestoreOrderRecord["status"]) ?? "pending",
        subtotal: Number(data.subtotal ?? 0),
        shippingAmount: Number(data.shippingAmount ?? 0),
        totalAmount: Number(data.totalAmount ?? 0),
        currency: String(data.currency ?? "XOF"),
        shippingCity: String(data.shippingCity ?? ""),
        shippingCountry: String(data.shippingCountry ?? ""),
        itemsCount: Number(data.itemsCount ?? 1),
        itemsSummary: String(data.itemsSummary ?? ""),
        createdAt: data.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveFirestoreComparison(
  uid: string,
  title: string,
  productIds: string[],
): Promise<string> {
  const cleanIds = productIds.map(sanitizeId).filter(Boolean).slice(0, 3);
  if (cleanIds.length === 0) throw new Error("Sélectionnez au moins un smartphone.");
  const comparisonId = sanitizeId(`cmp-${Date.now().toString(36)}`);
  const path = `users/${uid}/comparisons/${comparisonId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, "users", uid, "comparisons", comparisonId), {
      userId: uid,
      title: title.trim().slice(0, 120) || "Comparaison smartphones",
      productIds: cleanIds,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return comparisonId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface SystemStatusRecord {
  isActive: boolean;
  reason: string;
  updatedBy: string;
  updatedAt: Date | null;
}

export const DEFAULT_LOCKDOWN_REASON =
  "Application temporairement désactivée par l'administrateur pour protection contre une cyberattaque.";

export const DEFAULT_ACTIVE_REASON = "Plateforme opérationnelle et sécurisée.";

export async function setSystemStatus(
  uid: string,
  isActive: boolean,
  reason?: string,
): Promise<void> {
  const path = "system/status";
  const statusRef = doc(db, "system", "status");
  const cleanReason =
    (reason ?? "").trim().slice(0, 300) ||
    (isActive ? DEFAULT_ACTIVE_REASON : DEFAULT_LOCKDOWN_REASON);

  try {
    const existingSnap = await getDoc(statusRef);
    if (!existingSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(statusRef, {
        isActive,
        reason: cleanReason,
        updatedBy: sanitizeId(uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return;
    }

    await updateDoc(statusRef, {
      isActive,
      reason: cleanReason,
      updatedBy: sanitizeId(uid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface VendorListingRecord {
  id: string;
  vendorId: string;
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
  status: "active" | "paused";
  createdAt?: Date | null;
}

export async function createFirestoreVendorListing(
  uid: string,
  input: Omit<VendorListingRecord, "id" | "vendorId" | "createdAt">,
): Promise<string> {
  const listingId = sanitizeId(`lst-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `vendor_listings/${listingId}`;
  try {
    const payload: Record<string, unknown> = {
      vendorId: sanitizeId(uid),
      shopName: input.shopName.trim().slice(0, 120) || "Boutique PHONEPAY",
      title: input.title.trim().slice(0, 160),
      brand: input.brand.trim().slice(0, 60) || "Smartphone",
      price: Math.max(0, Number(input.price)),
      currency: (input.currency || "XOF").slice(0, 10),
      stock: Math.min(9999, Math.max(0, Math.round(input.stock))),
      imageUrl: input.imageUrl.trim().slice(0, 500),
      status: input.status === "paused" ? "paused" : "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.ram?.trim()) payload.ram = input.ram.trim().slice(0, 32);
    if (input.memory?.trim()) payload.memory = input.memory.trim().slice(0, 32);
    if (input.camera?.trim()) payload.camera = input.camera.trim().slice(0, 80);
    if (input.description?.trim()) payload.description = input.description.trim().slice(0, 1000);

    const batch = writeBatch(db);
    batch.set(doc(db, "vendor_listings", listingId), payload);
    await batch.commit();
    return listingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapVendorListingDoc(id: string, data: Record<string, unknown>): VendorListingRecord {
  const rawCreated = data.createdAt as { toDate?: () => Date } | undefined;
  return {
    id,
    vendorId: String(data.vendorId ?? ""),
    shopName: String(data.shopName ?? ""),
    title: String(data.title ?? ""),
    brand: String(data.brand ?? ""),
    price: Number(data.price ?? 0),
    currency: String(data.currency ?? "XOF"),
    stock: Number(data.stock ?? 0),
    ram: typeof data.ram === "string" ? data.ram : undefined,
    memory: typeof data.memory === "string" ? data.memory : undefined,
    camera: typeof data.camera === "string" ? data.camera : undefined,
    description: typeof data.description === "string" ? data.description : undefined,
    imageUrl: String(data.imageUrl ?? ""),
    status: data.status === "paused" ? "paused" : "active",
    createdAt: rawCreated?.toDate ? rawCreated.toDate() : null,
  };
}

export async function fetchVendorListingsByOwner(uid: string): Promise<VendorListingRecord[]> {
  const path = "vendor_listings";
  try {
    const { where } = await import("firebase/firestore");
    const q = query(
      collection(db, "vendor_listings"),
      where("vendorId", "==", sanitizeId(uid)),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapVendorListingDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchActiveVendorListings(maxItems = 50): Promise<VendorListingRecord[]> {
  const path = "vendor_listings";
  try {
    const { where } = await import("firebase/firestore");
    const q = query(
      collection(db, "vendor_listings"),
      where("status", "==", "active"),
      limit(Math.min(100, Math.max(1, maxItems))),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapVendorListingDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteFirestoreVendorListing(listingId: string): Promise<void> {
  const safeId = sanitizeId(listingId);
  const path = `vendor_listings/${safeId}`;
  try {
    await deleteDoc(doc(db, "vendor_listings", safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
