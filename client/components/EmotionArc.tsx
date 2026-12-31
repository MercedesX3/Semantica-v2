"use client";

import { useEffect, useRef, useState } from "react";

/*
 * A section-by-section emotional arc, printed on paper: ink lines,
 * a key that doubles as the switches, and exact values on hover. Pages pair it
 * with a table of the same numbers.
 */

export interface ArcSeries {
  name: string;
  color: string;
  values: number[];
}

interface EmotionArcProps {
  series: ArcSeries[];
  /** One label per point, shown in the hover tooltip. */
  labels?: string[];
  xLabel?: string;
  /** Marks a point on the arc, e.g. the story's turn. */
  marker?: { index: number; label: string } | null;
  /**
   * `fixed` plots 0–100%. `auto` fits the tallest visible line, for real
   * scores that sit well below the top of the chart.
   */
  scale?: "fixed" | "auto";
  /** Let the reader show and hide lines from the legend. */
  toggleable?: boolean;
  initiallyHidden?: string[];
  /**
   * Make the chart a picker: clicking anywhere on it reports the nearest point.
   * The marked point stays lit so it reads as the current selection.
   */
  onSelect?: (index: number) => void;
  selected?: number | null;
}

// The chart draws in real pixels at whatever width it's given, so labels stay a
// readable size on a phone instead of shrinking with a fixed 560-unit drawing.
const DEFAULT_W = 560;
const MIN_W = 240;
const MIN_TICK_GAP = 28;

/** Wide and low like a landscape; taller in proportion on a phone. */
const heightFor = (width: number) =>
  Math.round(width >= 640 ? Math.min(420, Math.max(280, width * 0.36)) : Math.max(220, width * 0.72));
const PAD = { top: 20, right: 16, bottom: 34, left: 12 };
const AXIS_GUTTER = 28;

/**
 * Smooth line through the points (Catmull-Rom, drawn as cubic Béziers).
 * Control points are held within each segment's own vertical range, so a sharp
 * jump never swings the curve past a real value — above a peak or below zero.
 */
function smoothPath(pts: (readonly [number, number])[]) {
  if (pts.length === 0) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const lo = Math.min(p1[1], p2[1]);
    const hi = Math.max(p1[1], p2[1]);
    const hold = (v: number) => Math.min(hi, Math.max(lo, v));
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, hold(p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, hold(p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

const percent = (v: number) => `${Math.round(v * 100)}%`;

export default function EmotionArc({
  series,
  labels,
  xLabel = "Chapter",
  marker = null,
  scale = "fixed",
  toggleable = false,
  initiallyHidden = [],
  onSelect,
  selected = null,
}: EmotionArcProps) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [hidden, setHidden] = useState(() => new Set(initiallyHidden));
  const [hover, setHover] = useState<number | null>(null);
  const [W, setW] = useState(DEFAULT_W);
  const H = heightFor(W);

  // Match the drawing to the rendered width. ResizeObserver fires once on
  // observe, so this also sets the first measurement.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.max(MIN_W, Math.round(entry.contentRect.width));
      setW((prev) => (prev === next ? prev : next));
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const count = Math.max(0, ...series.map((s) => s.values.length));
  const visible = series.filter((s) => !hidden.has(s.name));

  const peak = Math.max(0, ...visible.flatMap((s) => s.values));
  const yMax =
    scale === "fixed"
      ? 1
      : Math.min(1, Math.max(0.05, Math.ceil((peak * 1.1) / 0.05) * 0.05));

  const left = PAD.left + (scale === "auto" ? AXIS_GUTTER : 0);
  const x = (i: number) =>
    count <= 1 ? (left + W - PAD.right) / 2 : left + (i / (count - 1)) * (W - left - PAD.right);
  const y = (v: number) =>
    PAD.top + (1 - Math.min(v, yMax) / yMax) * (H - PAD.top - PAD.bottom);

  const maxTicks = Math.max(2, Math.floor((W - left - PAD.right) / MIN_TICK_GAP) + 1);
  const tickEvery = Math.ceil(count / maxTicks);

  // Draw the lines the first time the chart scrolls into view.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDrawn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toggle = (name: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  /** The point nearest a pointer position, or null when there's nothing to hit. */
  const indexAt = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || count === 0) return null;
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * W;
    const i =
      count <= 1
        ? 0
        : Math.round(((vx - left) / (W - left - PAD.right)) * (count - 1));
    return Math.max(0, Math.min(count - 1, i));
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const i = indexAt(event.clientX);
    if (i !== null) setHover(i);
  };

  const onClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (!onSelect) return;
    const i = indexAt(event.clientX);
    if (i !== null) onSelect(i);
  };

  return (
    <div ref={ref}>
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className={`block h-auto w-full touch-pan-y${onSelect ? " cursor-pointer" : ""}`}
          role="img"
          aria-label={`Line chart of ${series.map((s) => s.name.toLowerCase()).join(", ")} across ${count} ${xLabel.toLowerCase()}s.`}
          onClick={onClick}
          onPointerMove={onPointerMove}
          onPointerDown={onPointerMove}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
        >
          {[0.25, 0.5, 0.75].map((f) => (
            <g key={f}>
              <line
                x1={left}
                x2={W - PAD.right}
                y1={y(f * yMax)}
                y2={y(f * yMax)}
                stroke="var(--rule)"
              />
              {scale === "auto" && (
                <text
                  x={left - 8}
                  y={y(f * yMax) + 3.5}
                  fontSize="12"
                  textAnchor="end"
                  fill="var(--ink-soft)"
                >
                  {percent(f * yMax)}
                </text>
              )}
            </g>
          ))}

          {marker && marker.index < count && (
            <g
              className="transition-opacity delay-[1400ms] duration-700"
              style={{ opacity: drawn ? 1 : 0 }}
            >
              <line
                x1={x(marker.index)}
                x2={x(marker.index)}
                y1={PAD.top - 6}
                y2={H - PAD.bottom}
                stroke="var(--ink-soft)"
                strokeDasharray="2 4"
              />
              <text x={x(marker.index) + 6} y={PAD.top + 4} fontSize="12.5" fill="var(--ink-soft)">
                {marker.label}
              </text>
            </g>
          )}

          {selected !== null && selected < count && (
            <g className="transition-[transform] duration-300">
              <line
                x1={x(selected)}
                x2={x(selected)}
                y1={PAD.top - 6}
                y2={H - PAD.bottom}
                stroke="var(--ink)"
                strokeWidth={1.5}
              />
              <circle cx={x(selected)} cy={H - PAD.bottom} r={3.5} fill="var(--ink)" />
              {visible.map((s) => (
                <circle
                  key={`sel-${s.name}`}
                  cx={x(selected)}
                  cy={y(s.values[selected] ?? 0)}
                  r={4.5}
                  fill="var(--paper)"
                  stroke={s.color}
                  strokeWidth={2.5}
                />
              ))}
            </g>
          )}

          {hover !== null && (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={PAD.top - 6}
              y2={H - PAD.bottom}
              stroke="var(--ink-soft)"
              strokeWidth={1}
            />
          )}

          {series.map((s, i) => {
            const pts = s.values.map((v, j) => [x(j), y(v)] as const);
            const isHidden = hidden.has(s.name);
            return (
              <g
                key={s.name}
                style={{ opacity: isHidden ? 0 : 1, transition: "opacity 300ms ease-out" }}
              >
                <path
                  d={smoothPath(pts)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray="1"
                  style={{
                    strokeDashoffset: drawn ? 0 : 1,
                    transition: `stroke-dashoffset 1.6s cubic-bezier(0.65, 0, 0.35, 1) ${i * 0.12}s`,
                  }}
                />
                {(count === 1 || hover !== null) &&
                  !isHidden &&
                  pts
                    .filter((_, j) => count === 1 || j === hover)
                    .map(([px, py]) => (
                      <circle
                        key={px}
                        cx={px}
                        cy={py}
                        r={4}
                        fill="var(--paper)"
                        stroke={s.color}
                        strokeWidth={2}
                      />
                    ))}
              </g>
            );
          })}

          {Array.from({ length: count }, (_, i) =>
            i % tickEvery === 0 || i === count - 1 ? (
              <text
                key={i}
                x={x(i)}
                y={H - 10}
                fontSize="12.5"
                textAnchor="middle"
                fontWeight={selected === i ? 700 : 400}
                fill={selected === i || hover === i ? "var(--ink)" : "var(--ink-soft)"}
              >
                {i + 1}
              </text>
            ) : null,
          )}
        </svg>

        {hover !== null && visible.length > 0 && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-36 bg-ink px-3.5 py-2.5 text-sm text-paper"
            style={
              x(hover) > W / 2
                ? { right: `${100 - (x(hover) / W) * 100 + 2}%` }
                : { left: `${(x(hover) / W) * 100 + 2}%` }
            }
          >
            <div className="mb-1 font-medium">
              {labels?.[hover] ?? `${xLabel} ${hover + 1}`}
            </div>
            {[...visible]
              .sort((a, b) => (b.values[hover] ?? 0) - (a.values[hover] ?? 0))
              .map((s) => (
                <div key={s.name} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    <span className="h-[3px] w-3.5" style={{ background: s.color }} />
                    {s.name}
                  </span>
                  <span className="tabular-nums">
                    {percent(s.values[hover] ?? 0)}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-0.5">
          {series.map((s) => {
            const swatch = (
              <span
                className="inline-block h-[3px] w-5"
                style={{ background: s.color }}
                aria-hidden="true"
              />
            );
            return (
              <li key={s.name}>
                {toggleable ? (
                  <button
                    type="button"
                    onClick={() => toggle(s.name)}
                    aria-pressed={!hidden.has(s.name)}
                    className={`flex min-h-9 items-center gap-2 text-[0.95rem] hover:underline ${
                      hidden.has(s.name) ? "text-ink-soft line-through decoration-1" : "text-ink"
                    }`}
                  >
                    {swatch}
                    {s.name}
                  </button>
                ) : (
                  <span className="flex items-center gap-2 text-sm">
                    {swatch}
                    {s.name}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <span className="text-sm text-ink-soft">{xLabel}</span>
      </div>
    </div>
  );
}
