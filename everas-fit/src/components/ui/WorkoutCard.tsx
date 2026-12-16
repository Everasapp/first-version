import Image from "next/image";
import { Clock, Play } from "lucide-react";
import { Card } from "./Card";
import { Badge } from "./Badge";

export function WorkoutCard({
  title,
  scheduledTime,
  plannedDurationMin,
  muscleGroups,
  level,
  onStart,
}: {
  title: string;
  scheduledTime: string;
  plannedDurationMin: number;
  muscleGroups: string[];
  level: string;
  onStart?: () => void;
}) {
  return (
    <Card
      elevated
      className="relative overflow-hidden p-0 shadow-[0_0_0_1px_rgb(34_211_197_/_35%),0_12px_40px_rgb(0_0_0_/_35%)] ring-2 ring-[rgb(34_211_197_/_40%)]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgb(34_211_197_/_14%),transparent_55%)]" />
      <div className="grid grid-cols-[1fr_112px] gap-0 sm:grid-cols-[1fr_140px]">
        <div className="relative z-10 flex flex-col justify-between gap-3 p-4 pr-2 sm:p-5">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[var(--ef-primary)]">
              Allenamento di oggi
            </p>
            <h3 className="mt-2 text-[1.5rem] font-extrabold leading-tight tracking-tight text-[var(--ef-text)] sm:text-[1.75rem]">
              {title}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ef-text-secondary)]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="size-4 text-[var(--ef-primary)]" aria-hidden />
                {scheduledTime}
              </span>
              <span className="font-medium">{plannedDurationMin} min</span>
              <Badge tone="violet">{level}</Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {muscleGroups.map((group) => (
                <Badge key={group} tone="primary">
                  {group}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="relative min-h-[132px]">
          <Image
            src="/placeholders/workout-equipment.svg"
            alt="Placeholder: manubri e tappetino, asset fotografico da sostituire"
            fill
            className="object-cover"
            sizes="140px"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(21_29_53)_0%,rgb(21_29_53_/_35%)_45%,transparent_100%)]" />
          <button
            type="button"
            onClick={onStart}
            aria-label="Inizia riscaldamento"
            className="absolute bottom-3 right-3 flex size-14 items-center justify-center rounded-full bg-[var(--ef-primary)] text-[#0B1026] shadow-[0_0_0_6px_rgb(34_211_197_/_22%),var(--ef-shadow-glow)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ef-primary)]"
          >
            <Play className="size-6 fill-current" aria-hidden />
          </button>
        </div>
      </div>
    </Card>
  );
}
