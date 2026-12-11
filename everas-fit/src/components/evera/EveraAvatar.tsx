import Image from "next/image";
import { EVERA } from "@/src/content/evera";

type AvatarSize = "sm" | "md" | "lg" | "xl";

const sizes: Record<AvatarSize, { px: number; className: string }> = {
  sm: { px: 40, className: "size-10" },
  md: { px: 72, className: "size-[72px]" },
  lg: { px: 104, className: "size-[104px]" },
  xl: { px: 168, className: "size-[168px] sm:size-[184px]" },
};

export function EveraAvatar({
  size = "md",
  priority = false,
  className = "",
  src = EVERA.images.avatar,
}: {
  size?: AvatarSize;
  priority?: boolean;
  className?: string;
  /** Defaults to circular face crop; pass portrait/half-body for larger frames. */
  src?: string;
}) {
  const config = sizes[size];

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border border-[rgb(34_211_197_/_35%)] bg-[var(--ef-elevated)] shadow-[var(--ef-shadow-glow)] ${config.className} ${className}`}
    >
      <Image
        src={src}
        alt={`${EVERA.name}, personal trainer digitale EverasFit`}
        width={config.px}
        height={config.px}
        className="h-full w-full object-cover object-top"
        priority={priority}
      />
    </div>
  );
}
