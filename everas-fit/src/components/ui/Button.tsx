import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "primaryInverse" | "secondary" | "ghost" | "danger";
type Size = "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-[linear-gradient(135deg,#8B5CF6_0%,#22D3C5_100%)] text-[#0B1026] shadow-[var(--ef-shadow-glow)] hover:brightness-110 active:brightness-95",
  /** Same weight as primary — teal → violet (camminata). */
  primaryInverse:
    "bg-[linear-gradient(135deg,#22D3C5_0%,#8B5CF6_100%)] text-[#0B1026] shadow-[var(--ef-shadow-glow)] hover:brightness-110 active:brightness-95",
  secondary:
    "bg-[var(--ef-elevated)] text-[var(--ef-text)] border border-[var(--ef-border)] hover:border-[var(--ef-primary)]",
  ghost:
    "bg-transparent text-[var(--ef-text-secondary)] hover:text-[var(--ef-text)] hover:bg-[var(--ef-elevated)]",
  danger: "bg-[rgb(248_113_113_/_15%)] text-[var(--ef-error)] border border-[rgb(248_113_113_/_35%)]",
};

const sizes: Record<Size, string> = {
  md: "min-h-[44px] px-4 py-2.5 text-sm",
  lg: "min-h-[48px] px-5 py-3 text-base",
  icon: "min-h-[44px] min-w-[44px] p-2",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  type = "button",
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--ef-radius-full)] font-semibold tracking-wide transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ef-primary)] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
