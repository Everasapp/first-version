"use client";

import { AppShell } from "@/src/components/layout/AppShell";
import { DemoGate } from "@/src/components/layout/DemoGate";
import { ProgressDashboard } from "@/src/components/progress/ProgressDashboard";
import { useFitnessData } from "@/src/hooks/useFitnessData";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { useWalkHistory } from "@/src/hooks/useWalkHistory";
import { it } from "@/src/i18n/it";

export default function ProgressiPage() {
  const { history } = useFitnessData();
  const walks = useWalkHistory();
  const { profile } = useUserProfile();
  const schedule = profile?.schedule ?? [];

  return (
    <DemoGate>
      <AppShell>
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 lg:max-w-5xl">
          <div>
            <h1 className="text-2xl font-semibold text-[var(--ef-text)]">{it.progress.title}</h1>
            <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">
              Calendario delle attività, camminate e allenamenti — solo dati reali.
            </p>
          </div>

          <ProgressDashboard history={history} walks={walks} schedule={schedule} />
        </div>
      </AppShell>
    </DemoGate>
  );
}
