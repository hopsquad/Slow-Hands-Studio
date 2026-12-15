"use client";

import { useEffect, useState } from "react";

// Phone-only shortcut to the booking form. It steps aside as soon as the form is on screen.
export function StickyBook({ label }: { label: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const form = document.getElementById("book");
    if (!form) return;
    const seen = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top > 0));
    seen.observe(form);
    return () => seen.disconnect();
  }, []);
  if (!show) return null;
  return (
    <a href="#book" className="sh-btn sh-btn-main lg:hidden fixed left-5 right-5 bottom-[max(16px,env(safe-area-inset-bottom))] z-30">
      {label}
    </a>
  );
}
