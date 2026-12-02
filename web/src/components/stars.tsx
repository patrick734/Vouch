"use client";

import { useId } from "react";

const PATH = "M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z";

/** Five stars filled to `value` (0 to 5) in half steps; with `onPick` they're buttons for choosing a rating. */
export function Stars({ value, size = 14, onPick }: { value: number; size?: number; onPick?: (n: number) => void }) {
  const uid = useId().replace(/:/g, "");
  const halves = Math.round(value * 2) / 2;
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const frac = Math.max(0, Math.min(1, halves - (n - 1)));
        const id = `s${uid}${n}`;
        const star = (
          <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <clipPath id={id}>
                <rect x="0" y="0" width={24 * frac} height="24" />
              </clipPath>
            </defs>
            <path d={PATH} fill="none" stroke={frac > 0 ? "#FFC857" : "#4e5a65"} strokeWidth="1.6" strokeLinejoin="round" />
            {frac > 0 && <path d={PATH} fill="#FFC857" clipPath={`url(#${id})`} />}
          </svg>
        );
        return onPick ? (
          <button key={n} type="button" onClick={() => onPick(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} className="p-0.5">
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        );
      })}
    </span>
  );
}

/** How many reviews gave each number of stars, as bars. */
export function Breakdown({ byStars, total }: { byStars: number[]; total: number }) {
  return (
    <div className="num space-y-1 text-[11.5px]">
      {[5, 4, 3, 2, 1].map((n) => {
        const c = byStars[n - 1] ?? 0;
        const w = total ? (c / total) * 100 : 0;
        return (
          <div key={n} className="grid grid-cols-[18px_1fr_28px] items-center gap-2">
            <span className="text-muted">{n}★</span>
            <span className="h-1.5 bg-line">
              <span className="block h-full bg-gold" style={{ width: `${w}%` }} />
            </span>
            <span className="text-right text-muted">{c}</span>
          </div>
        );
      })}
    </div>
  );
}
