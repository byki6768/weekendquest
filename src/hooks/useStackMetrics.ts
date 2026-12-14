"use client";

import { useEffect, useState, type RefObject } from "react";

/** The lobby stack always shows this many cards in full strips (the rest are reachable by scrolling). */
export const VISIBLE_STACK_CARDS = 6;

/** Card height as a multiple of the visible strip of each stacked card. */
const HEIGHT_PER_STRIP = 1.3;
/** Smallest card that still fits emblem, number and name. */
const MIN_CARD_HEIGHT = 80;
const MIN_STRIP = 46;
const MAX_STRIP = 100;
/** How much of the 7th card peeks out below the 6th (in strips): a gentle "there is more" hint. */
const PEEK = 0.15;
/** List padding above the first card. */
const TOP_PADDING = 6;

export interface StackMetrics {
  /** Full height of one card. */
  cardHeight: number;
  /** Negative margin that makes each card overlap the previous one. */
  overlap: number;
  /** Visible height of each stacked card (what is left after the next card overlaps it). */
  strip: number;
}

/** Six visible strips plus a small peek of the next card fill the available height. */
export function metricsForHeight(areaHeight: number): StackMetrics {
  const usable = areaHeight - TOP_PADDING;
  const strip = Math.round(Math.min(MAX_STRIP, Math.max(MIN_STRIP, usable / (VISIBLE_STACK_CARDS + PEEK))));
  const cardHeight = Math.max(MIN_CARD_HEIGHT, Math.round(strip * HEIGHT_PER_STRIP));
  return { cardHeight, overlap: -(cardHeight - strip), strip };
}
const DEFAULT_METRICS = metricsForHeight(440);

/**
 * Sizes the lobby card stack from the space that is really available, so six cards are visible in any
 * window (phone, short desktop window, tall desktop window) instead of a fixed pixel height.
 * `fixedAreaHeight` skips measuring (used when the whole page scrolls and the area has no height of its own).
 */
export function useStackMetrics(areaRef: RefObject<HTMLElement | null>, fixedAreaHeight?: number): StackMetrics {
  const [measured, setMeasured] = useState<StackMetrics>(DEFAULT_METRICS);

  useEffect(() => {
    if (fixedAreaHeight !== undefined) return;
    const element = areaRef.current;
    if (!element) return;
    const update = () => {
      const next = metricsForHeight(element.clientHeight);
      setMeasured((previous) =>
        previous.cardHeight === next.cardHeight && previous.overlap === next.overlap && previous.strip === next.strip ? previous : next,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [areaRef, fixedAreaHeight]);

  return fixedAreaHeight !== undefined ? metricsForHeight(fixedAreaHeight) : measured;
}
