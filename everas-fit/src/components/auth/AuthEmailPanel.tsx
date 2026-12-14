"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { isValidEmail, normalizeEmail } from "@/src/lib/email";
import { requestOtp, verifyOtp, type AuthUser } from "@/src/lib/auth/client";
import {
  attachSessionAfterOtp,
  bootstrapAfterLogin,
} from "@/src/lib/sync/engine";

type Props = {
  mode: "login" | "link_local";
  initialEmail?: string;
  /** When set, email field is hidden and this address is used. */
  lockedEmail?: string;
  /** Auto-request OTP once on mount (onboarding). */
  autoSend?: boolean;
  /**
   * full — migrate/pull sync (Welcome / Account).
   * session — bind cookie identity only (mid-onboarding).
   */
  bootstrap?: "full" | "session";
  title: string;
  subtitle: string;
  onSuccess: (user: AuthUser) => void;
  onCancel?: () => void;
};

export function AuthEmailPanel({
  mode,
  initialEmail = "",
  lockedEmail,
  autoSend = false,
  bootstrap = "full",
  title,
  subtitle,
  onSuccess,
  onCancel,
}: Props) {
  const fixed = lockedEmail ? normalizeEmail(lockedEmail) : "";
  const [email, setEmail] = useState(fixed || initialEmail);
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">(fixed ? "code" : "email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const autoSent = useRef(false);

  const sendCode = async (targetEmail?: string) => {
    setError(null);
    setInfo(null);
    const normalized = normalizeEmail(targetEmail ?? email);
    if (!isValidEmail(normalized)) {
      setError("Inserisci un’email valida.");
      return;
    }
    setBusy(true);
    const result = await requestOtp(normalized, mode);
    setBusy(false);
    if (!result.ok) {
      setError(
        result.needsResendKey
          ? "Invio email non ancora configurato sul server (serve RESEND_API_KEY)."
          : result.error || "Invio non riuscito.",
      );
      return;
    }
    setEmail(normalized);
    setStep("code");
    setInfo("Ti abbiamo inviato un codice a 6 cifre. Controlla la casella di posta.");
  };

  useEffect(() => {
    if (!autoSend || autoSent.current) return;
    const target = fixed || normalizeEmail(initialEmail);
    if (!isValidEmail(target)) return;
    autoSent.current = true;
    void sendCode(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot on mount
  }, [autoSend, fixed, initialEmail]);

  const confirmCode = async () => {
    setError(null);
    setBusy(true);
    const verified = await verifyOtp(normalizeEmail(email), code.trim());
    if (!verified.ok || !verified.user) {
      setBusy(false);
      setError(verified.error || "Codice non valido.");
      return;
    }

    if (bootstrap === "session") {
      attachSessionAfterOtp(verified.user);
      setBusy(false);
      onSuccess(verified.user);
      return;
    }

    const boot = await bootstrapAfterLogin(verified.user);
    setBusy(false);
    if (!boot.ok) {
      setError(boot.error || "Accesso ok, ma sincronizzazione non riuscita.");
      return;
    }
    onSuccess(verified.user);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--ef-border)] bg-[rgb(21_29_53_/_90%)] p-4">
      <div>
        <h2 className="text-lg font-extrabold text-[var(--ef-text)]">{title}</h2>
        <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">{subtitle}</p>
      </div>

      {step === "email" && !fixed ? (
        <>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <Button className="w-full" disabled={busy} onClick={() => void sendCode()}>
            Invia codice
          </Button>
        </>
      ) : (
        <>
          <p className="text-xs text-[var(--ef-text-secondary)]">
            Codice inviato a <strong className="text-[var(--ef-text)]">{email}</strong>
          </p>
          <Input
            label="Codice a 6 cifre"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          />
          <Button
            className="w-full"
            disabled={busy || code.length !== 6}
            onClick={() => void confirmCode()}
          >
            Verifica e continua
          </Button>
          <Button variant="ghost" className="w-full" disabled={busy} onClick={() => void sendCode()}>
            Reinvia codice
          </Button>
        </>
      )}

      {info ? <p className="text-xs text-[var(--ef-primary)]">{info}</p> : null}
      {error ? <p className="text-xs text-[var(--ef-error)]">{error}</p> : null}

      {onCancel ? (
        <Button variant="secondary" className="w-full" disabled={busy} onClick={onCancel}>
          Annulla
        </Button>
      ) : null}
    </div>
  );
}
