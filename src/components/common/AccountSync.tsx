"use client";

import { useEffect } from "react";
import { currentSnapshot, pullAndMerge, pushSnapshot } from "@/lib/authClient";
import { useAppStore } from "@/store/useAppStore";

/**
 * Keeps the signed-in account's progress in the database: merges the server copy once when the app opens, then
 * pushes changes (debounced). Renders nothing. If the server says the session is gone, the user is sent to login.
 */
export function AccountSync() {
  const hydrated = useAppStore((state) => state.hydrated);
  const sessionId = useAppStore((state) => state.session?.id ?? null);

  useEffect(() => {
    if (!hydrated || !sessionId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let unsubscribe: (() => void) | undefined;
    let lastPushed = "";

    pullAndMerge().then((status) => {
      if (cancelled) return;
      if (status === "expired") {
        useAppStore.getState().endSession();
        useAppStore.getState().pushToast("toast.sessionExpired", undefined, "info");
        return;
      }
      lastPushed = JSON.stringify(currentSnapshot());
      void pushSnapshot();
      unsubscribe = useAppStore.subscribe(() => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          const next = JSON.stringify(currentSnapshot());
          if (next === lastPushed) return;
          lastPushed = next;
          void pushSnapshot().then((ok) => {
            if (!ok) lastPushed = "";
          });
        }, 1500);
      });
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      unsubscribe?.();
    };
  }, [hydrated, sessionId]);

  return null;
}
