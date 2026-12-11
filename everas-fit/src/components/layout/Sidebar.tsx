"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Dumbbell, Home, UserRound } from "lucide-react";
import { it } from "@/src/i18n/it";
import { BrandLogo } from "./BrandLogo";
import { PRODUCT } from "@/src/content/product";

const items = [
  { href: "/home", label: it.nav.home, icon: Home },
  { href: "/allenamento", label: it.nav.workouts, icon: Dumbbell },
  { href: "/progressi", label: it.nav.progress, icon: Activity },
  { href: "/profilo", label: it.nav.profile, icon: UserRound },
] as const;

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-[var(--ef-sidebar-width)] shrink-0 border-r border-[var(--ef-border)] bg-[var(--ef-card)] lg:flex lg:flex-col">
      <div className="border-b border-[var(--ef-border)] px-4 py-4">
        <BrandLogo href="/home" size="sidebar" />
        <p className="mt-2 text-xs text-[var(--ef-text-secondary)]">{PRODUCT.taglineIt}</p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Navigazione desktop">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-[44px] items-center gap-3 rounded-[var(--ef-radius-md)] px-3 text-sm font-medium transition ${
                active
                  ? "bg-[rgb(34_211_197_/_12%)] text-[var(--ef-primary)]"
                  : "text-[var(--ef-text-secondary)] hover:bg-[var(--ef-elevated)] hover:text-[var(--ef-text)]"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
