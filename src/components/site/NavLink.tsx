"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = usePathname();
  // "/atlas" is the List of Plates itself; the Parts under it have their own menu.
  const active = href === "/" || href === "/atlas" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className="bk-nav-link">
      {children}
    </Link>
  );
}
