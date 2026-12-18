"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/src/components/layout/BrandLogo";
import { Button } from "@/src/components/ui/Button";
import {
  type AdminRegistrant,
  fetchAdminRegistrants,
} from "@/src/lib/auth/client";

function formatWhen(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return iso;
  return new Intl.DateTimeFormat("it-IT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(t));
}

function levelLabel(level: string | null): string {
  if (level === "beginner") return "Principiante";
  if (level === "intermediate") return "Intermedio";
  if (level === "advanced") return "Avanzato";
  return "—";
}

/**
 * Operator console — registrants list. Requires admin session
 * (same credentials as /admin-login, email = ADMIN_LOGIN_EMAIL).
 */
export default function AdminPage() {
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);
  const [registrants, setRegistrants] = useState<AdminRegistrant[]>([]);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    setUnauthorized(false);
    const result = await fetchAdminRegistrants();
    setBusy(false);
    if (!result.ok) {
      if (result.status === 401 || result.status === 403) {
        setUnauthorized(true);
      }
      setError(result.error || "Elenco non disponibile.");
      setRegistrants([]);
      return;
    }
    setRegistrants(result.registrants ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[var(--ef-bg)] text-[var(--ef-text)]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgb(34_211_197_/_18%),transparent_36%),radial-gradient(circle_at_90%_8%,rgb(139_92_246_/_22%),transparent_42%)]" />
      <div
        className="relative mx-auto flex w-full max-w-3xl flex-col gap-6 px-5"
        style={{
          paddingTop: "calc(1rem + var(--ef-safe-top))",
          paddingBottom: "calc(1.5rem + var(--ef-safe-bottom))",
        }}
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <BrandLogo size="header" />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="md" onClick={() => void load()} disabled={busy}>
              {busy ? "Aggiorno…" : "Aggiorna"}
            </Button>
            <Link
              href="/home"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-4 text-sm font-medium text-[var(--ef-text)]"
            >
              Home
            </Link>
          </div>
        </header>

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight">Iscritte</h1>
          <p className="text-sm text-[var(--ef-text-secondary)]">
            Account con accesso alla piattaforma (tabella users). Area riservata a{" "}
            m.canalis@live.it.
          </p>
        </div>

        {unauthorized ? (
          <div className="space-y-3 rounded-2xl border border-[var(--ef-border)] bg-[rgb(21_29_53_/_82%)] p-4">
            <p className="text-sm text-[var(--ef-error)]" role="alert">
              {error || "Serve accesso admin."}
            </p>
            <Link
              href="/admin-login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[linear-gradient(135deg,#8B5CF6_0%,#22D3C5_100%)] px-4 text-sm font-semibold text-[#0B1026]"
            >
              Vai al login admin
            </Link>
          </div>
        ) : null}

        {!unauthorized && error ? (
          <p className="text-sm text-[var(--ef-error)]" role="alert">
            {error}
          </p>
        ) : null}

        {!unauthorized && !error ? (
          <p className="text-sm text-[var(--ef-text-secondary)]">
            {busy && registrants.length === 0
              ? "Carico elenco…"
              : `${registrants.length} ${registrants.length === 1 ? "persona" : "persone"}`}
          </p>
        ) : null}

        {!unauthorized && registrants.length > 0 ? (
          <ul className="space-y-2">
            {registrants.map((person) => (
              <li
                key={person.id}
                className="rounded-2xl border border-[var(--ef-border)] bg-[rgb(21_29_53_/_82%)] px-4 py-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold tracking-tight">
                    {person.name || "Senza nome"}
                  </p>
                  <p className="text-xs text-[var(--ef-text-secondary)]">
                    {formatWhen(person.createdAt)}
                  </p>
                </div>
                <p className="mt-0.5 break-all text-sm text-[var(--ef-text-secondary)]">
                  {person.email}
                </p>
                <p className="mt-2 text-xs text-[var(--ef-text-secondary)]">
                  Livello: {levelLabel(person.level)}
                  {" · "}
                  Newsletter:{" "}
                  {person.newsletterOptIn == null
                    ? "—"
                    : person.newsletterOptIn
                      ? "sì"
                      : "no"}
                </p>
              </li>
            ))}
          </ul>
        ) : null}

        {!unauthorized && !busy && !error && registrants.length === 0 ? (
          <p className="text-sm text-[var(--ef-text-secondary)]">
            Nessun account registrato al momento.
          </p>
        ) : null}
      </div>
    </div>
  );
}
