"use client";

import { ThemeSwitcher } from "./ThemeSwitcher";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
import { useOnboarding } from "./OnboardingProvider";
import { Button } from "./ui/button";
import { LABEL } from "./ui/styles";
import { SheetClose, SheetContent, SheetTitle, SheetTrigger, Sheet } from "./ui/sheet";
import { FOOTER_NOTE, NAV_ITEMS, crumbFor } from "@/lib/static";

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname.startsWith("/search");
  if (href === "/#how-it-works") return false;
  return pathname.startsWith(href);
}

const ICON_BTN =
  "inline-flex size-10 items-center justify-center rounded-lg border bg-field squircle transition-[background-color,transform] duration-150 hover:bg-surface active:scale-94";

/** Shared nav body: desktop sidebar and mobile sheet. Brand block is hidden on mobile. */
function SidebarNav({ onNavigate, className }: { onNavigate: () => void; className: string }) {
  const pathname = usePathname();
  const tour = useOnboarding();

  return (
    <div className={`flex flex-col gap-6 desk:gap-8 ${className}`}>
      <div className="flex flex-col gap-1 max-desk:hidden">
        <Link href="/" className="self-start no-underline" aria-label="Moneta home">
          <Logo />
        </Link>
        <p className={LABEL}>/ learn the market by searching</p>
      </div>

      <Button asChild variant="outline" className="w-full">
        <Link href="/" onClick={onNavigate}>
          + New search
        </Link>
      </Button>

      <nav className="flex flex-col gap-2" aria-label="Primary">
        <p className={LABEL}>/ navigate</p>
        <ul className="flex flex-col gap-2">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="group flex h-10 items-center gap-3 rounded-lg border border-transparent px-3 text-sm text-muted no-underline squircle transition-[background-color,border-color,color,transform] duration-[260ms] hover:translate-x-0.5 hover:text-ink aria-[current=page]:border-line aria-[current=page]:bg-field aria-[current=page]:font-medium aria-[current=page]:text-ink aria-[current=page]:hover:translate-x-0"
                  aria-current={active ? "page" : undefined}
                  onClick={onNavigate}
                >
                  <span className="font-mono text-xs group-aria-[current=page]:text-accent">{item.index}</span>
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <button
        type="button"
        data-tour="tour-trigger"
        className="flex h-10 items-center gap-3 rounded-lg border border-dashed border-line bg-transparent px-3 text-left text-sm text-muted transition-[border-color,color,background-color] duration-150 hover:border-accent hover:bg-field hover:text-ink"
        onClick={(event) => {
          const trigger = event.currentTarget;
          onNavigate();
          tour.open(trigger);
        }}
      >
        <span className="font-mono text-xs font-medium text-accent" aria-hidden="true">
          ?
        </span>
        Take the tour
      </button>

      <div className="mt-auto flex flex-col gap-4">
        <ThemeSwitcher />
        <p className="flex items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1 font-mono text-xs text-muted squircle">
          <span className="font-medium text-accent" aria-hidden="true">
            !
          </span>
          <span>{FOOTER_NOTE}</span>
        </p>
      </div>
    </div>
  );
}

/** Left navigation: fixed sidebar on desktop; on mobile a sticky bar opens the same nav in a left sheet. */
export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="sticky top-0 h-screen overflow-y-auto border-r border-line bg-surface p-6 max-desk:hidden">
        <SidebarNav onNavigate={() => undefined} className="min-h-full" />
      </aside>

      <div className="sticky top-0 z-30 hidden h-[57px] items-center justify-between gap-3 border-b border-line bg-bg px-4 max-desk:flex">
        <div className="flex items-center gap-3">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button type="button" className={`${ICON_BTN} border-line`} aria-label="Open navigation">
                <svg width="16" height="12" viewBox="0 0 16 12" fill="none" aria-hidden="true">
                  <path d="M1 1h14M1 6h14M1 11h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="overflow-y-auto">
              <div className="flex min-h-full flex-1 flex-col gap-6 bg-surface p-4">
                <div className="flex justify-end">
                  <SheetTitle className="sr-only">Navigation</SheetTitle>
                  <SheetClose asChild>
                    <button type="button" className={`${ICON_BTN} border-muted`} aria-label="Close navigation">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                        <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </button>
                  </SheetClose>
                </div>
                <SidebarNav onNavigate={() => setOpen(false)} className="flex-1" />
              </div>
            </SheetContent>
          </Sheet>
          <Link href="/" className="self-start no-underline" aria-label="Moneta home">
            <Logo />
          </Link>
        </div>
        <span className="truncate font-mono text-xs text-muted">{crumbFor(pathname).replace("/ moneta ", "")}</span>
      </div>
    </>
  );
}
