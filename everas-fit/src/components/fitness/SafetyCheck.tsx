"use client";

import { useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Checkbox } from "@/src/components/ui/Checkbox";
import {
  SAFETY_INTRO,
  SAFETY_STOP_MESSAGE,
  SAFETY_SYMPTOMS,
} from "@/src/fitness/safety";

export function SafetyCheck({
  onClear,
}: {
  onClear: () => void;
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [blocked, setBlocked] = useState(false);

  const anySymptom = SAFETY_SYMPTOMS.some((item) => checked[item.id]);

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <div>
        <h2 className="text-base font-extrabold text-[var(--ef-text)]">
          Controllo di idoneità
        </h2>
        <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">{SAFETY_INTRO}</p>
      </div>

      <div className="space-y-2">
        {SAFETY_SYMPTOMS.map((item) => (
          <Checkbox
            key={item.id}
            label={item.label}
            checked={Boolean(checked[item.id])}
            onChange={(event) =>
              setChecked((prev) => ({ ...prev, [item.id]: event.target.checked }))
            }
          />
        ))}
      </div>

      {blocked || anySymptom ? (
        <p className="text-sm text-[var(--ef-error)]">{SAFETY_STOP_MESSAGE}</p>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          disabled={anySymptom}
          onClick={() => {
            if (anySymptom) {
              setBlocked(true);
              return;
            }
            onClear();
          }}
        >
          Nessun sintomo, posso continuare
        </Button>
        <Button
          variant="danger"
          onClick={() => setBlocked(true)}
        >
          Ho uno di questi sintomi
        </Button>
      </div>
      <p className="text-xs text-[var(--ef-text-secondary)]">
        EverasFit non è riabilitazione né trattamento medico.
      </p>
    </Card>
  );
}
