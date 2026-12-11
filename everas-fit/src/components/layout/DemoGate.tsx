"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDemoSession } from "@/src/hooks/useDemoSession";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { it } from "@/src/i18n/it";

/**
 * Allows app shell routes when a local profile exists (Phase 2A)
 * or legacy demo session flag is set.
 */
export function DemoGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { ready: demoReady, isDemo, enterDemo } = useDemoSession();
  const { ready: profileReady, hasProfile } = useUserProfile();

  const ready = demoReady && profileReady;
  const allowed = hasProfile || isDemo;

  useEffect(() => {
    if (!ready) return;
    if (hasProfile && !isDemo) {
      enterDemo();
      return;
    }
    if (!allowed) {
      router.replace("/");
    }
  }, [ready, hasProfile, isDemo, allowed, enterDemo, router]);

  if (!ready || !allowed) {
    return <LoadingState label={it.common.loading} />;
  }

  return children;
}
