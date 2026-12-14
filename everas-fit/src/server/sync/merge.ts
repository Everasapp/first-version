/**
 * Idempotent entity merge for workout/walk histories.
 * Never drops remote-only or local-only rows; LWW on overlapping ids.
 */

export type SyncEntity = {
  id: string;
  updatedAt?: string;
  endedAt?: string;
  startedAt?: string;
  [key: string]: unknown;
};

function entityStamp(item: SyncEntity): number {
  const candidates = [item.updatedAt, item.endedAt, item.startedAt];
  for (const c of candidates) {
    if (typeof c === "string") {
      const t = Date.parse(c);
      if (Number.isFinite(t)) return t;
    }
  }
  return 0;
}

export function mergeEntityLists(
  local: unknown,
  remote: unknown,
): { merged: SyncEntity[]; conflicts: string[] } {
  const localList = Array.isArray(local) ? (local as SyncEntity[]) : [];
  const remoteList = Array.isArray(remote) ? (remote as SyncEntity[]) : [];
  const map = new Map<string, SyncEntity>();
  const conflicts: string[] = [];

  for (const item of remoteList) {
    if (!item || typeof item !== "object" || typeof item.id !== "string") continue;
    map.set(item.id, item);
  }

  for (const item of localList) {
    if (!item || typeof item !== "object" || typeof item.id !== "string") continue;
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
      continue;
    }
    const localTs = entityStamp(item);
    const remoteTs = entityStamp(existing);
    if (localTs === remoteTs) {
      // Prefer local shape when stamps equal (same device continuity).
      map.set(item.id, { ...existing, ...item });
    } else if (localTs > remoteTs) {
      map.set(item.id, item);
      if (JSON.stringify(existing) !== JSON.stringify(item)) conflicts.push(item.id);
    } else if (JSON.stringify(existing) !== JSON.stringify(item)) {
      conflicts.push(item.id);
    }
  }

  const merged = [...map.values()].sort((a, b) => entityStamp(a) - entityStamp(b));
  return { merged, conflicts };
}

export function pickNewerJson(
  localJson: string,
  localUpdatedAt: string,
  remoteJson: string,
  remoteUpdatedAt: string,
): { json: string; updatedAt: string; conflict: boolean } {
  const localTs = Date.parse(localUpdatedAt) || 0;
  const remoteTs = Date.parse(remoteUpdatedAt) || 0;
  if (localTs === remoteTs) {
    return {
      json: localJson || remoteJson || "{}",
      updatedAt: localUpdatedAt || remoteUpdatedAt,
      conflict: localJson !== remoteJson && Boolean(localJson) && Boolean(remoteJson),
    };
  }
  if (localTs > remoteTs) {
    return {
      json: localJson,
      updatedAt: localUpdatedAt,
      conflict: remoteJson !== localJson && Boolean(remoteJson),
    };
  }
  return {
    json: remoteJson,
    updatedAt: remoteUpdatedAt,
    conflict: localJson !== remoteJson && Boolean(localJson),
  };
}
