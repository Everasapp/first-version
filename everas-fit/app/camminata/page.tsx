"use client";

import { AppShell } from "@/src/components/layout/AppShell";
import { DemoGate } from "@/src/components/layout/DemoGate";
import { WalkSessionScreen } from "@/src/components/walk/WalkSessionScreen";

export default function CamminataPage() {
  return (
    <DemoGate>
      <AppShell>
        <WalkSessionScreen />
      </AppShell>
    </DemoGate>
  );
}
