"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * Moving between pages: the new page rises into place, and going Back it settles down instead, so the two
 * directions feel different. The first page of a visit is left alone, and so is reduced motion.
 */
export default function PageMotion() {
  const pathname = usePathname();
  const last = useRef(pathname);
  const back = useRef(false);

  useEffect(() => {
    const onPop = () => (back.current = true);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useLayoutEffect(() => {
    if (last.current === pathname) {
      back.current = false;
      return;
    }
    last.current = pathname;
    // Going to a section: fade only, or the browser would measure where the section is while the page is moving.
    const from = window.location.hash ? 0 : back.current ? -18 : 36;
    back.current = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.getElementById("main")?.animate(
      [{ opacity: 0, translate: `0 ${from}px` }, { opacity: 1, translate: "0 0" }],
      { duration: 480, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
  }, [pathname]);
  return null;
}
