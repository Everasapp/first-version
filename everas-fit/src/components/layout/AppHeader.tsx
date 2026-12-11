"use client";

import { Bell, Menu } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { Button } from "@/src/components/ui/Button";

export function AppHeader({
  onMenuClick,
}: {
  onMenuClick?: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--ef-border)] bg-[rgb(11_16_38_/_92%)] backdrop-blur-md">
      <div
        className="relative mx-auto flex h-[var(--ef-header-height)] max-w-6xl items-center px-3 lg:px-6"
        style={{
          paddingTop: "var(--ef-safe-top)",
          paddingLeft: "calc(0.75rem + var(--ef-safe-left))",
          paddingRight: "calc(0.75rem + var(--ef-safe-right))",
        }}
      >
        <Button
          variant="ghost"
          size="icon"
          className="relative z-10 lg:hidden"
          aria-label="Apri menu"
          onClick={onMenuClick}
        >
          <Menu className="size-5" />
        </Button>

        <div className="pointer-events-none absolute inset-x-0 flex justify-center lg:pointer-events-auto lg:static lg:ml-0 lg:justify-start">
          <div className="pointer-events-auto">
            <BrandLogo href="/home" size="header" priority />
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="relative z-10 ml-auto"
          aria-label="Notifiche (in arrivo)"
        >
          <Bell className="size-5" />
        </Button>
      </div>
    </header>
  );
}
