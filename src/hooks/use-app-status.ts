import { useCallback, useEffect, useState } from "react";
import { doc, onSnapshot, Timestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { DEFAULT_ACTIVE_REASON, type SystemStatusRecord } from "@/lib/firebase-store";

export interface AppStatusState extends SystemStatusRecord {
  loading: boolean;
}

interface SnapshotSlice {
  isActive: boolean;
  reason: string;
  updatedBy: string;
  updatedAt: Date | null;
  ready: boolean;
}

export function useAppStatus(): AppStatusState {
  const [fbState, setFbState] = useState<SnapshotSlice>({
    isActive: true,
    reason: DEFAULT_ACTIVE_REASON,
    updatedBy: "",
    updatedAt: null,
    ready: typeof window === "undefined",
  });

  const [srvState, setSrvState] = useState<SnapshotSlice>({
    isActive: true,
    reason: DEFAULT_ACTIVE_REASON,
    updatedBy: "",
    updatedAt: null,
    ready: typeof window === "undefined",
  });

  const fetchServerStatus = useCallback(async () => {
    if (typeof window === "undefined") return;
    try {
      const res = await fetch("/api/system-status", { cache: "no-store" });
      if (!res.ok) {
        setSrvState((prev) => ({ ...prev, ready: true }));
        return;
      }
      const data = (await res.json()) as {
        isActive?: boolean;
        reason?: string;
        updatedAt?: string | null;
      };
      setSrvState({
        isActive: data.isActive !== false,
        reason: typeof data.reason === "string" && data.reason ? data.reason : DEFAULT_ACTIVE_REASON,
        updatedBy: "admin",
        updatedAt: data.updatedAt ? new Date(data.updatedAt) : null,
        ready: true,
      });
    } catch {
      setSrvState((prev) => ({ ...prev, ready: true }));
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    void fetchServerStatus();

    const onLocalStatusEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ isActive?: boolean; reason?: string; updatedAt?: string | null }>).detail;
      if (!detail) return;
      setSrvState({
        isActive: detail.isActive !== false,
        reason: typeof detail.reason === "string" && detail.reason ? detail.reason : DEFAULT_ACTIVE_REASON,
        updatedBy: "admin",
        updatedAt: detail.updatedAt ? new Date(detail.updatedAt) : new Date(),
        ready: true,
      });
    };
    window.addEventListener("phonepay:system-status-updated", onLocalStatusEvent);

    const statusPath = "system/status";
    const statusRef = doc(db, "system", "status");
    const unsubscribe = onSnapshot(
      statusRef,
      (snap) => {
        if (!snap.exists()) {
          setFbState({
            isActive: true,
            reason: DEFAULT_ACTIVE_REASON,
            updatedBy: "",
            updatedAt: null,
            ready: true,
          });
          return;
        }
        const data = snap.data();
        const ts = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
        setFbState({
          isActive: data.isActive !== false,
          reason: typeof data.reason === "string" && data.reason ? data.reason : DEFAULT_ACTIVE_REASON,
          updatedBy: typeof data.updatedBy === "string" ? data.updatedBy : "",
          updatedAt: ts,
          ready: true,
        });
      },
      (error) => {
        setFbState((prev) => ({ ...prev, ready: true }));
        handleFirestoreError(error, OperationType.GET, statusPath);
      },
    );

    return () => {
      window.removeEventListener("phonepay:system-status-updated", onLocalStatusEvent);
      unsubscribe();
    };
  }, [fetchServerStatus]);

  const fbTime = fbState.updatedAt ? fbState.updatedAt.getTime() : 0;
  const srvTime = srvState.updatedAt ? srvState.updatedAt.getTime() : 0;

  const chosen = srvTime > fbTime ? srvState : fbTime > 0 ? fbState : srvState;

  return {
    isActive: chosen.isActive,
    reason: chosen.reason,
    updatedBy: chosen.updatedBy,
    updatedAt: chosen.updatedAt,
    loading: !fbState.ready && !srvState.ready,
  };
}
