"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Dumbbell, Home, UserRound } from "lucide-react";
import { it } from "@/src/i18n/it";

const items = [
  { href: "/home", label: it.nav.home, icon: Home },
  { href: "/allenamento", label: it.nav.workouts, icon: Dumbbell },
  { href: "/progressi", label: it.nav.progress, icon: Activity },
  { href: "/profilo", label: it.nav.profile, icon: UserRound },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--ef-border)] bg-[rgb(11_16_38_/_94%)] backdrop-blur-md lg:hidden"
      aria-label="Navigazione principale"
      style={{ paddingBottom: "var(--ef-safe-bottom)" }}
    >
      <ul className="mx-auto grid h-[var(--ef-nav-height)] max-w-lg grid-cols-4 gap-1 px-2">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex items-center">
              <Link
                href={href}
                className={`flex min-h-[44px] w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold tracking-wide transition ${
                  active
                    ? "bg-[rgb(34_211_197_/_14%)] text-[var(--ef-primary)]"
                    : "text-[var(--ef-text-secondary)] hover:text-[var(--ef-text)]"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <Icon
                  className={`size-5 ${active ? "text-[var(--ef-primary)]" : ""}`}
                  aria-hidden
                />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
