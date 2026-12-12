import { useEffect, useState } from "react";
import { doc, onSnapshot, Timestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { DEFAULT_ACTIVE_REASON, type SystemStatusRecord } from "@/lib/firebase-store";

export interface AppStatusState extends SystemStatusRecord {
  loading: boolean;
}

export function useAppStatus(): AppStatusState {
  const [state, setState] = useState<AppStatusState>({
    isActive: true,
    reason: DEFAULT_ACTIVE_REASON,
    updatedBy: "",
    updatedAt: null,
    loading: typeof window !== "undefined",
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const statusPath = "system/status";
    const statusRef = doc(db, "system", "status");

    const unsubscribe = onSnapshot(
      statusRef,
      (snap) => {
        if (!snap.exists()) {
          setState({
            isActive: true,
            reason: DEFAULT_ACTIVE_REASON,
            updatedBy: "",
            updatedAt: null,
            loading: false,
          });
          return;
        }
        const data = snap.data();
        const ts = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
        setState({
          isActive: data.isActive !== false,
          reason: typeof data.reason === "string" && data.reason ? data.reason : DEFAULT_ACTIVE_REASON,
          updatedBy: typeof data.updatedBy === "string" ? data.updatedBy : "",
          updatedAt: ts,
          loading: false,
        });
      },
      (error) => {
        setState((prev) => ({ ...prev, loading: false }));
        handleFirestoreError(error, OperationType.GET, statusPath);
      },
    );

    return unsubscribe;
  }, []);

  return state;
}
