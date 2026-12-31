import { useId } from "react";
import type { SceneKind, World } from "@/lib/worlds";

/*
 * The same world as a flat SVG print.
 *
 * It is what the server sends, so there is a picture before any WebGL loads,
 * and it is all that shows on devices that can't run the 3D version.
 */

const W = 1600;
const H = 900;

const wave = (x: number, seed: number) =>
  Math.sin(x * 0.0041 + seed) * 0.5 + Math.sin(x * 0.0093 + seed * 2.3) * 0.3 + Math.sin(x * 0.021 + seed * 4.1) * 0.2;
const jag = (x: number, seed: number) => {
  const saw = (v: number) => 1 - Math.abs(2 * (v - Math.floor(v)) - 1);
  return saw(x * 0.0021 + seed) * 0.62 + saw(x * 0.0067 + seed * 1.7) * 0.26 + saw(x * 0.019 + seed * 3.1) * 0.12;
};

function ridge(base: number, amp: number, seed: number, rough: number, trees = 0) {
  let d = `M0 ${H}`;
  const step = trees ? 14 : 20;
  for (let x = 0; x <= W; x += step) {
    const h = rough ? jag(x, seed) : wave(x, seed) * 0.5 + 0.5;
    let y = base - amp * h;
    if (trees && (x / step) % 2 === 1) y -= trees * (0.45 + 0.55 * Math.abs(Math.sin(x * 1.37 + seed)));
    d += `L${x} ${Math.round(y)}`;
  }
  return `${d}L${W} ${H}Z`;
}

type Layer = { d: string; fill: "far" | "mid" | "near" };

const LAYERS: Record<SceneKind, Layer[]> = {
  alps: [
    { d: ridge(620, 430, 0.35, 1), fill: "far" },
    { d: ridge(690, 260, 1.62, 1), fill: "mid" },
    { d: ridge(760, 90, 2.1, 0, 60), fill: "mid" },
    { d: ridge(850, 60, 4.4, 0, 90), fill: "near" },
  ],
  moor: [
    { d: ridge(560, 190, 0.6, 0), fill: "far" },
    { d: ridge(700, 190, 2.4, 0), fill: "mid" },
    { d: ridge(840, 150, 4.9, 0), fill: "near" },
  ],
  // Drawn by the page itself, from the book's scores (see StillRange).
  range: [],
  park: [
    { d: ridge(560, 80, 1.1, 0, 46), fill: "far" },
    { d: ridge(700, 90, 3.2, 0), fill: "mid" },
    { d: ridge(830, 80, 5.2, 0), fill: "near" },
  ],
  common: [
    { d: ridge(580, 80, 0.4, 0, 90), fill: "far" },
    { d: ridge(710, 70, 2.8, 0, 130), fill: "mid" },
    { d: ridge(850, 60, 5.6, 0, 150), fill: "near" },
  ],
  bay: [{ d: ridge(500, 60, 1.4, 0), fill: "mid" }],
  sails: [{ d: ridge(500, 60, 2.7, 0), fill: "far" }],
  street: [],
};

export default function StillScene({ world, kind = world.kind, className }: { world: World; kind?: SceneKind; className?: string }) {
  const id = useId();
  const { inks } = world;
  const hatch = `h${id}`;
  const lines = `l${id}`;
  const sky = `s${id}`;
  const water = kind === "bay" || kind === "sails";

  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={inks.skyTop} />
          <stop offset="0.7" stopColor={inks.skyLow} />
        </linearGradient>
        <pattern id={hatch} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
          <rect width="9" height="3" fill={inks.near} opacity="0.5" />
        </pattern>
        <pattern id={lines} width="60" height="13" patternUnits="userSpaceOnUse">
          <path d="M0 5Q15 1 30 5T60 5" fill="none" stroke={kind === "bay" ? inks.light : inks.mid} strokeWidth="2.2" opacity="0.6" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill={`url(#${sky})`} />
      {kind === "alps" && <circle cx="1140" cy="220" r="104" fill={inks.accent} />}
      {kind === "park" && <circle cx="1290" cy="400" r="70" fill={inks.accent} />}
      {kind === "sails" && <circle cx="1250" cy="410" r="68" fill={inks.accent} />}
      {LAYERS[kind].map((layer, i) => (
        <g key={i}>
          <path d={layer.d} fill={inks[layer.fill]} />
          <path d={layer.d} fill={`url(#${hatch})`} />
        </g>
      ))}
      {water && (
        <g>
          <rect y="500" width={W} height="400" fill={kind === "bay" ? inks.near : inks.far} />
          <rect y="500" width={W} height="400" fill={`url(#${lines})`} />
        </g>
      )}
      {kind === "bay" && (
        <g fill={inks.accent}>
          <circle cx="1180" cy="462" r="7" />
          <circle cx="1180" cy="462" r="20" fill="none" stroke={inks.accent} strokeWidth="2" />
          {[520, 552, 590, 640, 700].map((y, i) => (
            <rect key={y} x={1180 - 12 - i * 5} y={y} width={24 + i * 10} height="4" opacity="0.8" />
          ))}
        </g>
      )}
      {kind === "sails" &&
        [[1020, 560, 1.5], [420, 520, 0.8], [1330, 520, 0.9]].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M0 -14L-52 -12Q-50 -62 -32 -104L0 -118ZM8 -112Q34 -58 58 -14L8 -12Z" fill={inks.light} />
            <path d="M-56 -8L64 -12L40 4L-44 4Z" fill={inks.near} />
          </g>
        ))}
      {kind === "street" && (
        <g>
          <rect x="820" y="150" width="800" height="750" fill={inks.mid} />
          <rect x="820" y="150" width="800" height="750" fill={`url(#${hatch})`} />
          {Array.from({ length: 21 }, (_, i) => (
            <rect key={i} x={860 + (i % 7) * 106} y={200 + Math.floor(i / 7) * 210} width="58" height="124" fill={i % 5 === 1 ? inks.accent : inks.near} />
          ))}
        </g>
      )}
    </svg>
  );
}
