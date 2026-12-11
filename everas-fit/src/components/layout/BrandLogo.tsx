import Image from "next/image";
import Link from "next/link";

type Size = "header" | "welcome" | "sidebar";

const sizes: Record<Size, { className: string; width: number; height: number }> = {
  header: {
    className: "h-[32px] w-[176px] max-w-[176px] object-contain object-center",
    width: 176,
    height: 59,
  },
  welcome: {
    className: "h-[36px] w-[180px] max-w-[180px] object-contain object-center",
    width: 180,
    height: 60,
  },
  sidebar: {
    className: "h-[32px] w-[168px] max-w-[168px] object-contain object-left",
    width: 168,
    height: 56,
  },
};

export function BrandLogo({
  href = "/",
  priority = false,
  size = "header",
  className = "",
}: {
  href?: string;
  priority?: boolean;
  size?: Size;
  className?: string;
}) {
  const config = sizes[size];

  return (
    <Link
      href={href}
      className={`inline-flex min-h-[44px] items-center justify-center ${className}`}
      aria-label="EverasFit"
    >
      <Image
        src="/brand/everasfit-logo.webp"
        alt="EverasFit"
        width={config.width}
        height={config.height}
        priority={priority}
        className={config.className}
        style={{ width: config.width, height: "auto", maxWidth: config.width }}
      />
    </Link>
  );
}
