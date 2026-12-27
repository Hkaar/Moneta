"use client";

import { AnimateIcon } from "@animate-ui/react/icons";
import { ChartColumn } from "./animate-ui/icons/chart-column";
import { CircleQuestionMark } from "./animate-ui/icons/circle-question-mark";
import { Compass } from "./animate-ui/icons/compass";
import { LibraryBig } from "./animate-ui/icons/library-big";
import { Menu } from "./animate-ui/icons/menu";
import { Plus } from "./animate-ui/icons/plus";
import { Search } from "./animate-ui/icons/search";
import { X } from "./animate-ui/icons/x";
import { ThemeSwitcher } from "./ThemeSwitcher";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
import { useOnboarding } from "./OnboardingProvider";
import { Button } from "./ui/button";
import { ICON, LABEL } from "./ui/styles";
import { SheetClose, SheetContent, SheetTitle, SheetTrigger, Sheet } from "./ui/sheet";
import { FOOTER_NOTE, NAV_ITEMS, crumbFor } from "@/lib/static";

const NAV_ICONS = {
  "/": Search,
  "/#how-it-works": CircleQuestionMark,
  "/about": LibraryBig,
  "/evaluation": ChartColumn,
} satisfies Record<(typeof NAV_ITEMS)[number]["href"], unknown>;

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
        <p className={LABEL}>Learn the market by searching</p>
      </div>

      <Button asChild variant="secondary" className="w-full">
        <Link href="/" onClick={onNavigate}>
          <Plus {...ICON} />
          New search
        </Link>
      </Button>

      <nav aria-label="Primary">
        <ul className="flex flex-col gap-2">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = NAV_ICONS[item.href];
            return (
              <li key={item.href}>
                <AnimateIcon animateOnHover asChild>
                  <Link
                    href={item.href}
                    className="flex h-10 items-center gap-3 rounded-lg border border-transparent px-3 text-sm text-muted no-underline squircle transition-[background-color,border-color,color,transform] duration-[260ms] hover:translate-x-0.5 hover:text-ink aria-[current=page]:border-line aria-[current=page]:bg-field aria-[current=page]:font-medium aria-[current=page]:text-ink aria-[current=page]:hover:translate-x-0"
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                  >
                    <Icon {...ICON} />
                    {item.label}
                  </Link>
                </AnimateIcon>
              </li>
            );
          })}
        </ul>
      </nav>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-tour="tour-trigger"
        className="w-full justify-start"
        onClick={(event) => {
          const trigger = event.currentTarget;
          onNavigate();
          tour.open(trigger);
        }}
      >
        <Compass {...ICON} />
        Take the tour
      </Button>

      <div className="mt-auto flex flex-col gap-4">
        <ThemeSwitcher />
        <p className={LABEL}>{FOOTER_NOTE}</p>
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
            <AnimateIcon animateOnHover asChild>
              <SheetTrigger asChild>
                <button type="button" className={`${ICON_BTN} border-line`} aria-label="Open navigation">
                  <Menu {...ICON} />
                </button>
              </SheetTrigger>
            </AnimateIcon>
            <SheetContent side="left" className="overflow-y-auto">
              <div className="flex min-h-full flex-1 flex-col gap-6 bg-surface p-4">
                <div className="flex justify-end">
                  <SheetTitle className="sr-only">Navigation</SheetTitle>
                  <AnimateIcon animateOnHover asChild>
                    <SheetClose asChild>
                      <button type="button" className={`${ICON_BTN} border-muted`} aria-label="Close navigation">
                        <X {...ICON} />
                      </button>
                    </SheetClose>
                  </AnimateIcon>
                </div>
                <SidebarNav onNavigate={() => setOpen(false)} className="flex-1" />
              </div>
            </SheetContent>
          </Sheet>
          <Link href="/" className="inline-flex no-underline" aria-label="Moneta home">
            <Logo />
          </Link>
        </div>
        <span className="truncate font-mono text-xs text-muted">{crumbFor(pathname)}</span>
      </div>
    </>
  );
}
