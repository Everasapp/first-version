"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Share } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { PRODUCT } from "@/src/content/product";
import {
  dismissInstallForDays,
  isStandaloneDisplay,
  markPwaInstalled,
  resolveInstallMode,
  shouldSuppressInstallBanner,
  wasInstallDismissedRecently,
  wasPwaMarkedInstalled,
  type BeforeInstallPromptEvent,
  type PwaInstallMode,
} from "@/src/lib/pwa/install";

const SHOW_AFTER_MS = 12_000;

type Props = {
  /** Force open from Impostazioni — ignores dismiss timer. */
  forceOpen?: boolean;
  onClose?: () => void;
};

export function PWAInstallBanner({ forceOpen = false, onClose }: Props) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<PwaInstallMode>(null);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);

  const close = useCallback(
    (persistDismiss: boolean) => {
      if (persistDismiss) dismissInstallForDays();
      setVisible(false);
      onClose?.();
    },
    [onClose],
  );

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      markPwaInstalled();
      setDeferredPrompt(null);
      setVisible(false);
      onClose?.();
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [onClose]);

  useEffect(() => {
    if (isStandaloneDisplay() || wasPwaMarkedInstalled()) {
      setVisible(false);
      return;
    }
    if (shouldSuppressInstallBanner(pathname)) {
      setVisible(false);
      return;
    }
    if (!forceOpen && wasInstallDismissedRecently()) {
      setVisible(false);
      return;
    }

    const nextMode = resolveInstallMode(deferredPrompt != null);
    if (!nextMode) {
      setVisible(false);
      return;
    }

    if (forceOpen) {
      setMode(nextMode);
      setVisible(true);
      return;
    }

    // Wait for deferred prompt on Chromium; show iOS/manual after delay.
    const delay = nextMode === "prompt" && !deferredPrompt ? SHOW_AFTER_MS + 4000 : SHOW_AFTER_MS;
    const timer = window.setTimeout(() => {
      if (isStandaloneDisplay() || shouldSuppressInstallBanner(pathname)) return;
      if (!forceOpen && wasInstallDismissedRecently()) return;
      const resolved = resolveInstallMode(deferredPrompt != null);
      // Don't show a fake "Installa" without prompt on Android/desktop Chromium —
      // fall back to manual instructions instead.
      setMode(resolved);
      if (resolved) setVisible(true);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [pathname, deferredPrompt, forceOpen]);

  async function handleInstall() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === "accepted") {
        markPwaInstalled();
      } else {
        dismissInstallForDays();
      }
      setVisible(false);
      onClose?.();
    } catch {
      // ignore
    } finally {
      setInstalling(false);
    }
  }

  if (!visible || !mode) return null;

  const showNativeInstall = mode === "prompt" && deferredPrompt != null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[90] flex justify-center p-3 sm:bottom-4 sm:p-4"
      style={{ paddingBottom: "calc(0.75rem + var(--ef-safe-bottom) + var(--ef-nav-height))" }}
      role="dialog"
      aria-modal="false"
      aria-labelledby="ef-pwa-install-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-[1.25rem] border border-[var(--ef-border)] bg-[var(--ef-card)] shadow-[0_16px_48px_rgb(0_0_0_/_45%)] ring-1 ring-[rgb(34_211_197_/_20%)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgb(139_92_246_/_18%),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgb(34_211_197_/_14%),transparent_45%)]" />
        <div className="relative flex gap-3 p-4">
          <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[var(--ef-elevated)] ring-1 ring-[var(--ef-border)]">
            <Image
              src="/brand/everasfit-logo.webp"
              alt=""
              width={56}
              height={56}
              className="size-12 object-contain"
              unoptimized
              priority
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="ef-pwa-install-title"
              className="text-base font-extrabold tracking-tight text-[var(--ef-text)]"
            >
              Installa {PRODUCT.name}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ef-text-secondary)]">
              Aggiungi {PRODUCT.name} alla schermata Home o al desktop per accedere
              rapidamente ai tuoi allenamenti, alle camminate e ai tuoi progressi.
            </p>
          </div>
        </div>

        {mode === "ios" ? (
          <ol className="relative mx-4 mb-3 space-y-2 rounded-xl bg-[var(--ef-elevated)]/80 px-3 py-3 text-xs text-[var(--ef-text-secondary)]">
            <li className="flex gap-2">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--ef-primary)] text-[10px] font-bold text-[#0B1026]">
                1
              </span>
              <span>
                Tocca <strong className="text-[var(--ef-text)]">Condividi</strong>{" "}
                <Share className="mx-0.5 inline size-3.5 text-[var(--ef-primary)]" aria-hidden />{" "}
                nella barra di Safari.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--ef-secondary)] text-[10px] font-bold text-white">
                2
              </span>
              <span>
                Seleziona{" "}
                <strong className="text-[var(--ef-text)]">
                  Aggiungi alla schermata Home
                </strong>
                .
              </span>
            </li>
            <li className="flex gap-2">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--ef-primary)] text-[10px] font-bold text-[#0B1026]">
                3
              </span>
              <span>
                Conferma con <strong className="text-[var(--ef-text)]">Aggiungi</strong>.
              </span>
            </li>
          </ol>
        ) : null}

        {mode === "android" ? (
          <ol className="relative mx-4 mb-3 space-y-2 rounded-xl bg-[var(--ef-elevated)]/80 px-3 py-3 text-xs text-[var(--ef-text-secondary)]">
            <li className="flex gap-2">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--ef-primary)] text-[10px] font-bold text-[#0B1026]">
                1
              </span>
              <span>
                Apri{" "}
                <strong className="text-[var(--ef-text)]">fit.everas.it</strong> in{" "}
                <strong className="text-[var(--ef-text)]">Chrome</strong> (non da
                WhatsApp, Instagram o Facebook).
              </span>
            </li>
            <li className="flex gap-2">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--ef-secondary)] text-[10px] font-bold text-white">
                2
              </span>
              <span>
                Tocca i tre puntini{" "}
                <strong className="text-[var(--ef-text)]">⋮</strong> in alto a
                destra.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--ef-primary)] text-[10px] font-bold text-[#0B1026]">
                3
              </span>
              <span>
                Scegli{" "}
                <strong className="text-[var(--ef-text)]">Installa app</strong> o{" "}
                <strong className="text-[var(--ef-text)]">
                  Aggiungi a schermata Home
                </strong>
                , poi conferma.
              </span>
            </li>
          </ol>
        ) : null}

        {mode === "manual" ? (
          <p className="relative mx-4 mb-3 rounded-xl bg-[var(--ef-elevated)]/80 px-3 py-3 text-xs leading-relaxed text-[var(--ef-text-secondary)]">
            Dal menu del browser scegli{" "}
            <strong className="text-[var(--ef-text)]">Installa app</strong> /{" "}
            <strong className="text-[var(--ef-text)]">Aggiungi a Home</strong> /
            <strong className="text-[var(--ef-text)]"> Aggiungi al Dock</strong>, se
            disponibile. I tuoi dati restano su questo dispositivo.
          </p>
        ) : null}

        <div className="relative flex flex-col gap-2 border-t border-[var(--ef-border)] p-3 sm:flex-row">
          {showNativeInstall ? (
            <Button
              className="flex-1"
              disabled={installing}
              onClick={() => void handleInstall()}
            >
              {installing ? "Installazione…" : "Installa app"}
            </Button>
          ) : mode === "ios" || mode === "android" || mode === "manual" ? (
            <Button className="flex-1" onClick={() => close(true)}>
              Ho capito
            </Button>
          ) : null}
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => close(true)}
          >
            Non ora
          </Button>
        </div>
      </div>
    </div>
  );
}
