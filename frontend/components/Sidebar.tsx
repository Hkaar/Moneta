"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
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

  return (
    <aside className="sidebar" data-open={open ? "true" : "false"}>
      <div className="mobile-bar">
        <button
          type="button"
          className="icon-btn"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((value) => !value)}
        >
          <span aria-hidden="true">{open ? "×" : "≡"}</span>
        </button>
        <Link href="/" className="logo-link" aria-label="Moneta home">
          <Logo />
        </Link>
        <span className="crumb">{crumbFor(pathname)}</span>
      </div>

      <div className="sidebar-body" id="site-nav">
        <div className="brand-block">
          <Link href="/" className="logo-link" aria-label="Moneta home">
            <Logo />
          </Link>
          <p className="brand-tag">/ learn the market by searching</p>
        </div>

        <Link href="/" className="btn btn-outline new-search">
          + New search
        </Link>

        <nav aria-label="Primary">
          <p className="label nav-group">/ navigate</p>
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

        <div className="sidebar-foot">
          <p className="disclaimer">
            <span className="badge-glyph" aria-hidden="true">
              !
            </span>
            <span>{FOOTER_NOTE}</span>
          </p>
          <p className="version">v0.1 | ir course project</p>
        </div>
      </div>
    </aside>
  );
}
