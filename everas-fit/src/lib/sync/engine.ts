"use client";

import type { AuthUser } from "@/src/lib/auth/client";
import { applyRemoteSyncData } from "./applyRemote";
import {
  collectLocalSyncBundle,
  readSyncMeta,
  saveLocalBackup,
  writeSyncMeta,
} from "./localBundle";

export async function pushLocalToServer(): Promise<{
  ok: boolean;
  conflicts?: string[];
  error?: string;
  syncedAt?: string;
}> {
  const bundle = collectLocalSyncBundle();
  const res = await fetch("/api/sync/push", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bundle),
    signal: AbortSignal.timeout(12000),
  });
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: Record<string, unknown>;
    conflicts?: string[];
    syncedAt?: string;
    error?: string;
  } | null;
  if (!res.ok || !data?.ok || !data.data) {
    return { ok: false, error: data?.error || "Sincronizzazione non riuscita." };
  }
  const meta = readSyncMeta();
  applyRemoteSyncData(data.data, {
    ...meta,
    lastSyncedAt: data.syncedAt || new Date().toISOString(),
    lastPushAt: data.syncedAt || new Date().toISOString(),
    lastPullAt: data.syncedAt || new Date().toISOString(),
  });
  return {
    ok: true,
    conflicts: data.conflicts,
    syncedAt: data.syncedAt,
  };
}

export async function pullRemoteToLocal(user: AuthUser): Promise<{
  ok: boolean;
  error?: string;
  syncedAt?: string;
}> {
  const res = await fetch("/api/sync/pull", {
    credentials: "include",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: Record<string, unknown>;
    syncedAt?: string;
    error?: string;
  } | null;
  if (!res.ok || !data?.ok || !data.data) {
    return { ok: false, error: data?.error || "Download non riuscito." };
  }
  applyRemoteSyncData(data.data, {
    lastSyncedAt: data.syncedAt || new Date().toISOString(),
    lastPullAt: data.syncedAt || new Date().toISOString(),
    lastPushAt: readSyncMeta().lastPushAt,
    userId: user.id,
    email: user.email,
  });
  return { ok: true, syncedAt: data.syncedAt };
}

/**
 * Bind session identity without pulling/pushing profile data.
 * Used mid-onboarding so OTP does not wipe an in-progress draft.
 */
export function attachSessionAfterOtp(user: AuthUser): void {
  writeSyncMeta({
    ...readSyncMeta(),
    userId: user.id,
    email: user.email,
  });
}

/**
 * After OTP: if device has local profile, backup + push (migrate).
 * Else pull remote snapshot.
 */
export async function bootstrapAfterLogin(user: AuthUser): Promise<{
  ok: boolean;
  mode: "migrated" | "pulled" | "merged" | "session";
  error?: string;
  conflicts?: string[];
}> {
  saveLocalBackup();
  const local = collectLocalSyncBundle();
  const hasLocalProfile =
    local.profile &&
    typeof local.profile === "object" &&
    typeof (local.profile as { email?: string }).email === "string";

  if (hasLocalProfile) {
    const pushed = await pushLocalToServer();
    if (!pushed.ok) {
      return { ok: false, mode: "migrated", error: pushed.error };
    }
    writeSyncMeta({
      lastSyncedAt: pushed.syncedAt || new Date().toISOString(),
      lastPushAt: pushed.syncedAt || new Date().toISOString(),
      lastPullAt: pushed.syncedAt || new Date().toISOString(),
      userId: user.id,
      email: user.email,
    });
    return {
      ok: true,
      mode: pushed.conflicts?.length ? "merged" : "migrated",
      conflicts: pushed.conflicts,
    };
  }

  const pulled = await pullRemoteToLocal(user);
  if (!pulled.ok) return { ok: false, mode: "pulled", error: pulled.error };
  return { ok: true, mode: "pulled" };
}

export async function syncNow(user: AuthUser): Promise<{
  ok: boolean;
  error?: string;
  conflicts?: string[];
}> {
  saveLocalBackup();
  const pushed = await pushLocalToServer();
  if (!pushed.ok) return pushed;
  const pulled = await pullRemoteToLocal(user);
  if (!pulled.ok) return pulled;
  return { ok: true, conflicts: pushed.conflicts };
}
