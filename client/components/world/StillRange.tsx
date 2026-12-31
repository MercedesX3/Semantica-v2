import type { Inks } from "@/lib/worlds";
import { rangeLayout } from "./rangeRows";

/** Straight runs would look like a chart; these ease between the same points. */
function crest(values: number[], base: number, amp: number) {
  const y = (v: number) => (1 - base - amp * v) * 50;
  const x = (i: number) => (i / Math.max(1, values.length - 1)) * 100;
  let d = `M0 ${y(values[0])}`;
  for (let i = 1; i < values.length; i += 1) {
    const mid = (x(i - 1) + x(i)) / 2;
    d += `C${mid} ${y(values[i - 1])} ${mid} ${y(values[i])} ${x(i)} ${y(values[i])}`;
  }
  return d;
}

/** The emotional range as a flat print, at the same heights as the 3D one. */
export default function StillRange({ rows, focus, inks, tall }: { rows: number[][]; focus: number; inks: Inks; tall: boolean }) {
  const { rows: bases, amp } = rangeLayout(tall ? 0.5 : 1.6);
  const at = (focus / Math.max(1, (rows[0]?.length ?? 1) - 1)) * 100;
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {rows.map((values, i) => {
        const d = crest(values, bases[i], amp);
        return (
          <g key={i}>
            <path d={`${d}V100H0Z`} fill={i % 2 ? inks.near : inks.mid} />
            <path d={d} fill="none" stroke={inks.light} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          </g>
        );
      })}
      <line x1={at} x2={at} y1="45" y2="100" stroke={inks.light} strokeWidth="3" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
