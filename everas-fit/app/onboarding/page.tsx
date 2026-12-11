"use client";

import { OnboardingWizard } from "@/src/components/onboarding/OnboardingWizard";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { it } from "@/src/i18n/it";

export default function OnboardingPage() {
  const { ready } = useUserProfile();

  if (!ready) {
    return <LoadingState label={it.common.loading} />;
  }

  // Keep the wizard mounted through save+redirect (parent must not swap to
  // LoadingState when hasProfile flips true mid-submit).
  return <OnboardingWizard />;
}
