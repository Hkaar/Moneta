"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
import { useOnboarding } from "./OnboardingProvider";
import { FOOTER_NOTE, NAV_ITEMS, crumbFor } from "@/lib/static";

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname.startsWith("/search");
  if (href === "/#how-it-works") return false;
  return pathname.startsWith(href);
}

/** Left navigation; on mobile it collapses behind a hamburger bar. */
export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const tour = useOnboarding();

  return (
    <aside className="sidebar" data-open={open ? "true" : "false"}>
      <div className="mobile-bar">
        <div className="mobile-bar-left">
          <button
            type="button"
            className="icon-btn"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen((value) => !value)}
          >
            <svg
              width="16"
              height="12"
              viewBox="0 0 16 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M1 1h14M1 6h14M1 11h14"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <Link href="/" className="logo-link" aria-label="Moneta home">
            <Logo />
          </Link>
        </div>
        <span className="crumb">
          {crumbFor(pathname).replace("/ moneta ", "")}
        </span>
      </div>

      <div className="sidebar-body" id="site-nav">
        <div className="brand-block">
          <Link href="/" className="logo-link" aria-label="Moneta home">
            <Logo />
          </Link>
          <p className="brand-tag">/ learn the market by searching</p>
        </div>

        <Link
          href="/"
          className="btn btn-outline new-search"
          onClick={() => setOpen(false)}
        >
          + New search
        </Link>

        <nav className="nav-group" aria-label="Primary">
          <p className="nav-label">/ navigate</p>
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="nav-item"
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    <span className="nav-index">{item.index}</span>
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <button
          type="button"
          className="tour-trigger"
          onClick={(event) => {
            setOpen(false);
            tour.open(event.currentTarget);
          }}
        >
          <span className="nav-index" aria-hidden="true">
            ?
          </span>
          Take the tour
        </button>

        <div className="sidebar-foot">
          <p className="disclaimer">
            <span className="badge-glyph" aria-hidden="true">
              !
            </span>
            <span>{FOOTER_NOTE}</span>
          </p>
          <p className="version">{"v0.1  |  ir course project"}</p>
        </div>
      </div>
    </aside>
  );
}
