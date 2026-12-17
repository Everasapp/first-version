"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";
import { Modal } from "@/src/components/ui/Modal";
import { SyncBootstrap } from "@/src/components/auth/SyncBootstrap";
import { PWAInstallBanner } from "@/src/components/pwa/PWAInstallBanner";
import { PWA_OPEN_INSTALL_EVENT } from "@/src/lib/pwa/install";
import { it } from "@/src/i18n/it";
import { everaVoice } from "@/src/lib/evera/voice-service";

const mobileLinks = [
  { href: "/home", label: it.nav.home },
  { href: "/allenamento", label: it.nav.workouts },
  { href: "/progressi", label: it.nav.progress },
  { href: "/profilo", label: it.nav.profile },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [forceInstall, setForceInstall] = useState(false);
  const pathname = usePathname();

  // Stop Evera when leaving workout routes. Do NOT stop on entry to
  // /allenamento: GuidedWorkoutSession autoStart speakSequence (title→3-2-1→Via)
  // runs in the same commit as this pathname change, and child effects fire
  // before parent — a stop() here was aborting the open cue (only Home "." survived).
  useEffect(() => {
    if (
      pathname === "/allenamento" ||
      pathname.startsWith("/allenamento/")
    ) {
      return;
    }
    everaVoice.stop();
  }, [pathname]);

  useEffect(() => {
    const onOpen = () => setForceInstall(true);
    window.addEventListener(PWA_OPEN_INSTALL_EVENT, onOpen);
    return () => window.removeEventListener(PWA_OPEN_INSTALL_EVENT, onOpen);
  }, []);

  return (
    <div className="min-h-dvh bg-[var(--ef-bg)] text-[var(--ef-text)]">
      <div className="mx-auto flex min-h-dvh max-w-[1440px]">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader onMenuClick={() => setMenuOpen(true)} />
          <main
            className="flex-1 px-3 pt-3 pb-[calc(var(--ef-nav-height)+var(--ef-safe-bottom)+12px)] sm:px-4 lg:px-8 lg:pb-8 lg:pt-4"
            style={{
              paddingLeft: "calc(0.75rem + var(--ef-safe-left))",
              paddingRight: "calc(0.75rem + var(--ef-safe-right))",
            }}
          >
            {children}
          </main>
          <BottomNav />
        </div>
      </div>

      <SyncBootstrap />

      <PWAInstallBanner
        forceOpen={forceInstall}
        onClose={() => setForceInstall(false)}
      />

      <Modal open={menuOpen} title="Menu" onClose={() => setMenuOpen(false)}>
        <ul className="flex flex-col gap-1">
          {mobileLinks.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex min-h-[44px] items-center rounded-[var(--ef-radius-md)] px-3 text-[var(--ef-text)] hover:bg-[var(--ef-elevated)]"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
