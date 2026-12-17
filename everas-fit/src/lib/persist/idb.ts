/**
 * Client IndexedDB helpers with localStorage dual-write fallback.
 * Prefer IDB for larger / more durable session snapshots on mobile.
 */

const DB_NAME = "everasfit-persist-v1";
const DB_VERSION = 1;
const STORE = "kv";

type KvValue = string;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onerror = () => resolve(null);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
    } catch {
      resolve(null);
    }
  });
}

export async function idbGet(key: string): Promise<string | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, "readonly");
      const store = tx.objectStore(STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const val = req.result as KvValue | undefined;
        resolve(typeof val === "string" ? val : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSet(key: string, value: string): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      store.put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbDelete(key: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/** Write to IDB + localStorage. LS remains sync-readable for SSR-free hooks. */
export function dualWriteSync(lsKey: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(lsKey, value);
  } catch {
    // quota
  }
  void idbSet(lsKey, value);
}

export function dualRemoveSync(lsKey: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(lsKey);
  } catch {
    // ignore
  }
  void idbDelete(lsKey);
}

/** Same as dualRemoveSync but awaits IndexedDB so hydrate cannot race-restore. */
export async function dualRemove(lsKey: string): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(lsKey);
  } catch {
    // ignore
  }
  await idbDelete(lsKey);
}

/** Prefer localStorage (sync); hydrate from IDB if LS empty. */
export async function hydrateFromIdbIfMissing(lsKey: string): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const existing = window.localStorage.getItem(lsKey);
    if (existing != null && existing !== "") return existing;
  } catch {
    // ignore
  }
  const fromIdb = await idbGet(lsKey);
  if (fromIdb != null) {
    try {
      window.localStorage.setItem(lsKey, fromIdb);
    } catch {
      // ignore
    }
  }
  return fromIdb;
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) {
    return false;
  }
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
