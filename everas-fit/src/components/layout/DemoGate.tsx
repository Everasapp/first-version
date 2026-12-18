"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDemoSession } from "@/src/hooks/useDemoSession";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { it } from "@/src/i18n/it";
import { fetchAuthMe } from "@/src/lib/auth/client";
import {
  hasCompletedProfile,
  needsOnboardingResume,
} from "@/src/profile/onboardingDraft";

/**
 * App shell routes require a completed local profile.
 * Incomplete onboarding (e.g. OTP done, wizard unfinished) → /onboarding.
 * Explicit demo session without profile remains allowed for “Prova demo”.
 */
export function DemoGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { ready: demoReady, isDemo, enterDemo, exitDemo } = useDemoSession();
  const { ready: profileReady, hasProfile } = useUserProfile();
  const [authChecked, setAuthChecked] = useState(false);
  const [authNeedsOnboarding, setAuthNeedsOnboarding] = useState(false);

  const ready = demoReady && profileReady;
  const complete = hasProfile && hasCompletedProfile();
  const resume = needsOnboardingResume() || authNeedsOnboarding;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void (async () => {
      try {
        const auth = await fetchAuthMe();
        if (cancelled) return;
        setAuthNeedsOnboarding(
          Boolean(auth.authenticated && !hasCompletedProfile()),
        );
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, hasProfile]);

  useEffect(() => {
    if (!ready || !authChecked) return;

    if (complete) {
      if (!isDemo) enterDemo();
      return;
    }

    // Authenticated / mid-wizard without finished profile must not stay on home.
    if (resume) {
      if (isDemo) exitDemo();
      router.replace("/onboarding");
      return;
    }

    if (!isDemo) {
      router.replace("/");
    }
  }, [
    ready,
    authChecked,
    complete,
    resume,
    isDemo,
    enterDemo,
    exitDemo,
    router,
  ]);

  if (!ready || !authChecked) {
    return <LoadingState label={it.common.loading} />;
  }

  if (!complete && !isDemo) {
    return <LoadingState label={it.common.loading} />;
  }

  if (!complete && isDemo && resume) {
    return <LoadingState label={it.common.loading} />;
  }

  return children;
}
