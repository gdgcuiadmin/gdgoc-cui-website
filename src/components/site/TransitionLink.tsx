"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";

export const NAVIGATE_EVENT = "gdg:navigate";

export interface NavigateDetail {
  href: string;
}

const isPlainClick = (event: MouseEvent<HTMLAnchorElement>) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

// Hands internal navigation to the page-wipe transition in SiteMotion.
export default function TransitionLink({
  href,
  onClick,
  ...rest
}: ComponentProps<typeof Link> & { href: string }) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || !isPlainClick(event) || rest.target === "_blank") return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent<NavigateDetail>(NAVIGATE_EVENT, { detail: { href } }));
  };
  return <Link href={href} onClick={handleClick} {...rest} />;
}
