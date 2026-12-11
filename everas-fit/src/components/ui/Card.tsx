import type { HTMLAttributes, ReactNode } from "react";

type Props = HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  as?: "div" | "section" | "article";
  elevated?: boolean;
};

export function Card({
  children,
  as: Tag = "div",
  elevated = false,
  className = "",
  ...props
}: Props) {
  return (
    <Tag
      className={`rounded-[var(--ef-radius-xl)] border border-[var(--ef-border)] ${
        elevated
          ? "bg-[var(--ef-elevated)] shadow-[var(--ef-shadow-card)]"
          : "bg-[var(--ef-card)]"
      } ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
