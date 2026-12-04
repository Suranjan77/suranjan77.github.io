"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function NavLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative inline-flex min-h-9 items-center px-2.5 text-sm transition-colors aria-[current=page]:text-ink ${
        active ? "" : "text-ink-muted hover:text-ink"
      } ${className}`}
    >
      {children}
      <span
        aria-hidden="true"
        className={`absolute inset-x-2.5 -bottom-px h-px bg-accent transition-opacity ${active ? "opacity-100" : "opacity-0"}`}
      />
    </Link>
  );
}
