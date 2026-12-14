"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface FitTextProps {
  children: ReactNode;
  /** Preferred font size in px. */
  max: number;
  /** Smallest font size in px before the text is cut with an ellipsis. */
  min: number;
  className?: string;
}

/**
 * Single-line text that shrinks (down to `min`) until it fits its container, so a card title is shown in full
 * whenever any reasonable size can hold it. Only if even `min` is too wide does it end with an ellipsis.
 */
export function FitText({ children, max, min, className }: FitTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const fit = () => {
      let size = max;
      element.style.fontSize = `${size}px`;
      while (size > min && element.scrollWidth > element.clientWidth + 0.5) {
        size -= 0.5;
        element.style.fontSize = `${size}px`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    void document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [children, max, min]);

  return (
    <p ref={ref} className={cn("block truncate whitespace-nowrap", className)} style={{ fontSize: max }}>
      {children}
    </p>
  );
}
