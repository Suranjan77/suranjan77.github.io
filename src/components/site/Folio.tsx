"use client";

import { usePathname } from "next/navigation";

/** The folio at the right of the running head: which page of the book this is. */
export default function Folio({ folios }: { folios: Record<string, string> }) {
  const pathname = (usePathname() ?? "/").replace(/\/+$/, "") || "/";
  const folio = folios[pathname];
  return folio ? <span className="bk-folio" aria-hidden="true">{folio}</span> : null;
}
