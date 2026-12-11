"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "everasfit-demo-session";
const listeners = new Set<() => void>();

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

function readDemoFlag() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function useDemoSession() {
  const isDemo = useSyncExternalStore(subscribe, readDemoFlag, () => false);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const enterDemo = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore quota / private mode failures; navigation still works.
    }
    emit();
  }, []);

  const exitDemo = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    emit();
  }, []);

  return { ready, isDemo, enterDemo, exitDemo };
}
