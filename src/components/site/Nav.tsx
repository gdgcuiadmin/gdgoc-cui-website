"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import GdgMark from "@/components/ui/GdgMark";
import { CloseIcon } from "@/components/ui/Icons";
import { LINKS, NAV_ITEMS } from "@/lib/links";

import TransitionLink from "./TransitionLink";

const HIDE_AFTER_PX = 120;

export default function Nav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastY = useRef(0);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      setHidden(y > HIDE_AFTER_PX && y > lastY.current);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const menu = menuRef.current;
    const opener = menuButtonRef.current;
    menu?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
      if (event.key !== "Tab" || !menu) return;
      const focusable = menu.querySelectorAll<HTMLElement>("a, button");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("menu-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("menu-open");
      opener?.focus();
    };
  }, [menuOpen]);

  const isCurrent = (href: string) => (href.startsWith("/#") ? false : pathname === href);

  return (
    <header
      className="site-header"
      data-hidden={hidden && !menuOpen ? "" : undefined}
      data-scrolled={scrolled ? "" : undefined}
    >
      <div className="site-header-bar wrap">
        <TransitionLink
          href="/"
          className="site-logo"
          aria-label="GDG on Campus COMSATS Lahore, home"
        >
          <GdgMark className="site-logo-mark" />
          <span className="site-logo-text">
            <span>GDG on Campus</span>
            <span>COMSATS Lahore</span>
          </span>
        </TransitionLink>

        <nav aria-label="Main" className="site-nav">
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <TransitionLink
                  href={item.href}
                  aria-current={isCurrent(item.href) ? "page" : undefined}
                >
                  {item.label}
                </TransitionLink>
              </li>
            ))}
          </ul>
          <a className="btn site-join" href={LINKS.community} target="_blank" rel="noreferrer">
            Join
          </a>
        </nav>

        <button
          ref={menuButtonRef}
          type="button"
          className="site-menu-button"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen(true)}
        >
          Menu
        </button>
      </div>

      {menuOpen && (
        <div
          ref={menuRef}
          id="site-menu"
          className="site-menu tone-ink"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="site-header-bar wrap">
            <span className="label">Menu</span>
            <button
              type="button"
              className="site-menu-close"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
            >
              <CloseIcon />
            </button>
          </div>
          <nav aria-label="Menu" className="wrap site-menu-links">
            <TransitionLink href="/" onClick={() => setMenuOpen(false)}>
              Home
            </TransitionLink>
            {NAV_ITEMS.map((item) => (
              <TransitionLink key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
                {item.label}
              </TransitionLink>
            ))}
          </nav>
          <div className="wrap site-menu-foot">
            <a className="btn" href={LINKS.community} target="_blank" rel="noreferrer">
              Join the community
            </a>
            <a className="link-underline" href={LINKS.whatsapp} target="_blank" rel="noreferrer">
              WhatsApp group
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
