"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Dumbbell, Footprints } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import {
  finishPendingWalk,
  finishPendingWorkout,
  readPendingActivities,
  type PendingActivity,
} from "@/src/lib/persist/interruptedSessions";
import {
  ensureWalkStorageHydrated,
  subscribeWalkStorage,
} from "@/src/walk/storage";
import {
  ensureWorkoutHistoryHydrated,
  subscribeFitnessStorage,
} from "@/src/fitness/storage";
import { ensureWorkoutLiveHydrated } from "@/src/fitness/session/livePersistence";
import { requestPersistentStorage } from "@/src/lib/persist/idb";

export function PendingSessionCard() {
  const router = useRouter();
  const [pending, setPending] = useState<PendingActivity[]>([]);

  const refresh = useCallback(() => {
    ensureWalkStorageHydrated();
    ensureWorkoutHistoryHydrated();
    ensureWorkoutLiveHydrated();
    setPending(readPendingActivities());
  }, []);

  useEffect(() => {
    void requestPersistentStorage();
    refresh();
    const unsubWalk = subscribeWalkStorage(refresh);
    const unsubFit = subscribeFitnessStorage(refresh);
    const onVis = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      unsubWalk();
      unsubFit();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  if (pending.length === 0) return null;

  return (
    <div className="space-y-2">
      {pending.map((item) => (
        <Card
          key={`${item.kind}-${item.id}`}
          className="space-y-3 p-4 ring-1 ring-[rgb(251_191_36_/_35%)]"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-full bg-[rgb(251_191_36_/_15%)] p-2">
              {item.kind === "walk" ? (
                <Footprints className="size-5 text-[#fbbf24]" aria-hidden />
              ) : (
                <Dumbbell className="size-5 text-[#fbbf24]" aria-hidden />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#fbbf24]">
                Hai una sessione in sospeso
              </p>
              <h3 className="mt-1 text-base font-extrabold text-[var(--ef-text)]">
                {item.title}
              </h3>
              <p className="mt-0.5 text-sm text-[var(--ef-text-secondary)]">
                {item.detail}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                if (item.kind === "walk") router.push("/camminata?resume=1");
                else router.push("/allenamento?resume=1");
              }}
            >
              Riprendi attività
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                if (item.kind === "walk") finishPendingWalk();
                else finishPendingWorkout();
                refresh();
              }}
            >
              Termina e salva
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
