"use client";

import { useLayoutEffect, useRef, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface FitTextProps {
  children: ReactNode;
  /** Preferred font size in px. */
  max: number;
  /** Smallest font size in px before the text is cut with an ellipsis. */
  min: number;
  className?: string;
  /** Extra lines allowed when even the smallest single-line size is too wide (default: single line only). */
  maxLines?: number;
  /** Element to render (use "h1" for a screen heading). */
  as?: ElementType;
  "data-testid"?: string;
}

/**
 * Single-line text that shrinks (down to `min`) until it fits its container, so a card title is shown in full
 * whenever any reasonable size can hold it. Only if even `min` is too wide does it end with an ellipsis.
 */
export function FitText({ children, max, min, className, maxLines = 1, as: Tag = "p", "data-testid": testId }: FitTextProps) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const fit = () => {
      element.style.whiteSpace = "";
      element.style.overflow = "";
      element.style.textOverflow = "";
      let size = max;
      element.style.fontSize = `${size}px`;
      while (size > min && element.scrollWidth > element.clientWidth + 0.5) {
        size -= 0.5;
        element.style.fontSize = `${size}px`;
      }
      if (maxLines <= 1 || element.scrollWidth <= element.clientWidth + 0.5) return;
      // Still too wide on one line at the smallest size: wrap onto up to `maxLines` lines at the largest size that fits.
      element.style.whiteSpace = "normal";
      element.style.overflow = "visible";
      element.style.textOverflow = "clip";
      size = max;
      element.style.fontSize = `${size}px`;
      const lines = () => {
        const lineHeight = parseFloat(getComputedStyle(element).lineHeight) || size * 1.25;
        return Math.round(element.getBoundingClientRect().height / lineHeight);
      };
      while (size > min && (lines() > maxLines || element.scrollWidth > element.clientWidth + 0.5)) {
        size -= 0.5;
        element.style.fontSize = `${size}px`;
      }
    };    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    void document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [children, max, min, maxLines]);

  return (
    <Tag ref={ref} data-testid={testId} className={cn("block truncate whitespace-nowrap", className)} style={{ fontSize: max }}>
      {children}
    </Tag>
  );
}
