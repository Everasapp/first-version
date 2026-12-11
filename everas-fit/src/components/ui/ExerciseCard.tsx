import { Card } from "./Card";
import { Badge } from "./Badge";

export function ExerciseCard({
  name,
  sets,
  reps,
  equipment,
}: {
  name: string;
  sets: number;
  reps: string;
  equipment: string;
}) {
  return (
    <Card className="flex items-center justify-between gap-3 p-4">
      <div>
        <h4 className="font-medium text-[var(--ef-text)]">{name}</h4>
        <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">
          {sets} serie · {reps}
        </p>
      </div>
      <Badge tone="primary">{equipment}</Badge>
    </Card>
  );
}
