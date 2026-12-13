"use client";

import { useEffect, useState, type RefObject } from "react";

/** The lobby always shows this many stacked cards (the rest are reachable by scrolling). */
export const VISIBLE_STACK_CARDS = 5;

/** Card height as a multiple of the visible strip of each stacked card. */
const HEIGHT_PER_STRIP = 1.3;
/** Smallest card that still fits emblem, number and name. */
const MIN_CARD_HEIGHT = 94;
const MIN_STRIP = 60;
const MAX_STRIP = 100;
/** How much of the 6th card peeks out below the 5th (in strips): a gentle "there is more" hint. */
const PEEK = 0.15;

export interface StackMetrics {
  /** Full height of one card. */
  cardHeight: number;
  /** Negative margin that makes each card overlap the previous one. */
  overlap: number;
}

/** Five visible strips plus a small peek of the next card fill the available height. */
export function metricsForHeight(areaHeight: number): StackMetrics {
  const strip = Math.round(Math.min(MAX_STRIP, Math.max(MIN_STRIP, areaHeight / (VISIBLE_STACK_CARDS + PEEK))));
  const cardHeight = Math.max(MIN_CARD_HEIGHT, Math.round(strip * HEIGHT_PER_STRIP));
  return { cardHeight, overlap: -(cardHeight - strip) };
}
const DEFAULT_METRICS = metricsForHeight(440);

/**
 * Sizes the lobby card stack from the space that is really available, so five cards are visible in any
 * window (phone, short desktop window, tall desktop window) instead of a fixed pixel height.
 */
export function useStackMetrics(areaRef: RefObject<HTMLElement | null>): StackMetrics {
  const [metrics, setMetrics] = useState<StackMetrics>(DEFAULT_METRICS);

  useEffect(() => {
    const element = areaRef.current;
    if (!element) return;
    const update = () => {
      const next = metricsForHeight(element.clientHeight);
      setMetrics((previous) => (previous.cardHeight === next.cardHeight && previous.overlap === next.overlap ? previous : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [areaRef]);

  return metrics;
}
