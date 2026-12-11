import { AppShell } from "@/src/components/layout/AppShell";
import { DemoGate } from "@/src/components/layout/DemoGate";
import { HomeDashboard } from "@/src/components/dashboard/HomeDashboard";

export default function HomePage() {
  return (
    <DemoGate>
      <AppShell>
        <HomeDashboard />
      </AppShell>
    </DemoGate>
  );
}
