"use client";

import { useT } from "@/hooks/useT";
import { CATEGORY_BY_ID } from "@/lib/categories";
import type { QuestCategoryId } from "@/lib/types";

interface StampArtProps {
  category: QuestCategoryId;
  dateText: string;
  size?: number;
}

/** Rubber-stamp artwork (SVG). Tinted with the category color. */
export function StampArt({ category, dateText, size = 150 }: StampArtProps) {
  const { t } = useT();
  const color = `color-mix(in srgb, ${CATEGORY_BY_ID[category].to} 45%, #5b4038)`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      role="img"
      aria-label={`${t("report.stampLabel")} ${dateText}`}
      style={{ color }}
    >
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx="80" cy="80" r="74" strokeWidth="5" opacity="0.92" />
        <circle cx="80" cy="80" r="64" strokeWidth="1.8" strokeDasharray="3 5" opacity="0.8" />
        <circle cx="80" cy="80" r="46" strokeWidth="2.5" opacity="0.9" />
      </g>
      <text
        x="80"
        y="38"
        textAnchor="middle"
        fontSize="10"
        fontWeight="800"
        letterSpacing="2.2"
        fill="currentColor"
      >
        {t("app.name").toUpperCase()}
      </text>
      <text x="80" y="88" textAnchor="middle" fontSize="23" fontWeight="900" letterSpacing="1.5" fill="currentColor">
        {t("report.stampLabel")}
      </text>
      <path d="M80 98l3 6.2 6.8 1-4.9 4.8 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-4.9-4.8 6.8-1z" fill="currentColor" opacity="0.9" />
      <text x="80" y="140" textAnchor="middle" fontSize="10" fontWeight="800" letterSpacing="1.4" fill="currentColor">
        {dateText}
      </text>
    </svg>
  );
}
