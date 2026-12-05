"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/track";

// Fires page_view on every route, with an entrance flag on the visitor's
// first view of the session (how they arrived at the site).
export default function Analytics() {
  const pathname = usePathname();
  useEffect(() => {
    const key = "shipsite-entrance";
    let entrance = false;
    try {
      entrance = !window.sessionStorage.getItem(key);
      if (entrance) window.sessionStorage.setItem(key, "1");
    } catch {
      entrance = true;
    }
    track("page_view", { entrance });
  }, [pathname]);
  return null;
}
