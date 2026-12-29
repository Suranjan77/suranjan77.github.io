"use client";

import { useEffect } from "react";

export default function Forward({ href, title }: { href: string; title: string }) {
  useEffect(() => {
    const target = new URL(href, location.origin);
    if (target.search) {
      for (const [key, value] of new URLSearchParams(location.search)) {
        if (key !== "subject") target.searchParams.append(key, value);
      }
    } else target.search = location.search;
    target.hash = location.hash;
    location.replace(target.href);
  }, [href]);
  return <p>Continue to <a href={href}>{title}</a></p>;
}
