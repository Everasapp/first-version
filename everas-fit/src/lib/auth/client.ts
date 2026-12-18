"use client";

export type AuthUser = {
  id: string;
  email: string;
  emailVerifiedAt: string;
};

export async function fetchAuthMe(): Promise<{
  authenticated: boolean;
  user: AuthUser | null;
}> {
  try {
    const res = await fetch("/api/auth/me", {
      credentials: "include",
      cache: "no-store",
      // Avoid infinite Welcome/DemoGate "Caricamento…" on flaky mobile networks.
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as {
      authenticated?: boolean;
      user?: AuthUser | null;
    };
    return {
      authenticated: Boolean(data.authenticated && data.user),
      user: data.user ?? null,
    };
  } catch {
    return { authenticated: false, user: null };
  }
}

export async function requestOtp(
  email: string,
  purpose: "login" | "link_local" = "login",
): Promise<{ ok: boolean; error?: string; needsResendKey?: boolean }> {
  const res = await fetch("/api/auth/request-otp", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, purpose }),
  });
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
    needsResendKey?: boolean;
  } | null;
  if (!res.ok || !data?.ok) {
    return {
      ok: false,
      error: data?.error || "Invio codice non riuscito.",
      needsResendKey: data?.needsResendKey,
    };
  }
  return { ok: true };
}

export async function verifyOtp(
  email: string,
  code: string,
): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  const res = await fetch("/api/auth/verify-otp", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, code }),
  });
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    user?: AuthUser;
    error?: string;
  } | null;
  if (!res.ok || !data?.ok || !data.user) {
    return { ok: false, error: data?.error || "Codice non valido." };
  }
  return { ok: true, user: data.user };
}

/** Operator test login — requires ADMIN_LOGIN_* on the server. */
export async function adminLogin(
  email: string,
  password: string,
): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  const res = await fetch("/api/auth/admin-login", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    user?: AuthUser;
    error?: string;
  } | null;
  if (!res.ok || !data?.ok || !data.user) {
    return { ok: false, error: data?.error || "Accesso non riuscito." };
  }
  return { ok: true, user: data.user };
}

export type AdminRegistrant = {
  id: string;
  email: string;
  name: string | null;
  level: string | null;
  newsletterOptIn: boolean | null;
  emailVerifiedAt: string;
  createdAt: string;
  updatedAt: string;
};

export async function fetchAdminRegistrants(): Promise<{
  ok: boolean;
  count?: number;
  registrants?: AdminRegistrant[];
  error?: string;
  status?: number;
}> {
  const res = await fetch("/api/admin/registrants", {
    credentials: "include",
    cache: "no-store",
  });
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    count?: number;
    registrants?: AdminRegistrant[];
    error?: string;
  } | null;
  if (!res.ok || !data?.ok || !data.registrants) {
    return {
      ok: false,
      error: data?.error || "Elenco non disponibile.",
      status: res.status,
    };
  }
  return { ok: true, count: data.count ?? data.registrants.length, registrants: data.registrants };
}

export async function logoutRemote(): Promise<void> {
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  }).catch(() => null);
}

export async function deleteAccountRemote(): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch("/api/auth/delete-account", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirm: "DELETE" }),
  });
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
  } | null;
  if (!res.ok || !data?.ok) {
    return { ok: false, error: data?.error || "Eliminazione non riuscita." };
  }
  return { ok: true };
}
