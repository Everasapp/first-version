"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/src/components/layout/BrandLogo";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { adminLogin } from "@/src/lib/auth/client";
import { isValidEmail, normalizeEmail } from "@/src/lib/email";
import {
  attachSessionAfterOtp,
  bootstrapAfterLogin,
} from "@/src/lib/sync/engine";
import { hasCompletedProfile } from "@/src/profile/onboardingDraft";

/**
 * Operator test login — not linked from the main product UI.
 * Requires ADMIN_LOGIN_* secrets on the Worker / .dev.vars.
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("m.canalis@live.it");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const normalized = normalizeEmail(email);
    if (!isValidEmail(normalized) || !password) {
      setError("Inserisci email e password.");
      return;
    }
    setBusy(true);
    const result = await adminLogin(normalized, password);
    if (!result.ok || !result.user) {
      setBusy(false);
      setError(result.error || "Accesso non riuscito.");
      return;
    }
    attachSessionAfterOtp(result.user);
    const boot = await bootstrapAfterLogin(result.user);
    setBusy(false);
    if (!boot.ok) {
      setError(boot.error || "Accesso ok, ma sincronizzazione non riuscita.");
      return;
    }
    // Operator lands on the registrants console; onboarding only if profile missing.
    router.replace(hasCompletedProfile() ? "/admin" : "/onboarding");
  };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[var(--ef-bg)] text-[var(--ef-text)]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgb(34_211_197_/_22%),transparent_36%),radial-gradient(circle_at_90%_8%,rgb(139_92_246_/_28%),transparent_42%)]" />
      <div
        className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-5"
        style={{
          paddingTop: "calc(1rem + var(--ef-safe-top))",
          paddingBottom: "calc(1rem + var(--ef-safe-bottom))",
        }}
      >
        <BrandLogo priority size="welcome" className="self-center" />
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">Login test</h1>
          <p className="text-sm text-[var(--ef-text-secondary)]">
            Accesso operatore per prove. Gli utenti normali usano il codice email.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="space-y-3 rounded-2xl border border-[var(--ef-border)] bg-[rgb(21_29_53_/_82%)] p-4"
        >
          <Input
            label="Email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="m.canalis@live.it"
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
          />
          {error ? (
            <p className="text-sm text-[var(--ef-error)]" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Accesso…" : "Entra"}
          </Button>
        </form>
      </div>
    </div>
  );
}
