"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import { CHAPTERS, WORLDS, type Inks } from "@/lib/worlds";
import Governor from "./Governor";
import { Butterflies, EYE, FOV, PrintScene, Sky, type SkySpec, type SkyState } from "./Scene";
import type { SignalsRef } from "./signals";

/** Walking distance between one chapter's world and the next. */
const STRIDE = 44;
const LAST = CHAPTERS.length - 1;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Where the camera stands and looks at each chapter: [x, y, lookY]. */
const SHOTS: [number, number, number][] = [
  [0, EYE, 3.2], [0, EYE + 0.6, 0.6], [0, EYE, EYE], [0, EYE + 0.2, 0.7], [0, EYE, 1.5], [0, EYE + 0.4, 1.7],
];

function Rig({ progress, signals, sky, reveals, travel, burst, specs }: {
  progress: RefObject<number>;
  signals: SignalsRef;
  sky: RefObject<SkyState>;
  reveals: RefObject<number>[];
  travel: RefObject<number>;
  burst: RefObject<number>;
  specs: SkySpec[];
}) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const eased = useRef<number | null>(null);
  const lean = useRef({ x: 0, y: 0 });

  // Runs before every layer's own frame, so they all read this frame's values.
  useFrame((_, dt) => {
    const { still, pointer } = signals.current;
    const want = still ? Math.round(progress.current) : progress.current;
    if (eased.current === null || still) eased.current = want;
    else eased.current += (want - eased.current) * (1 - Math.exp(-dt * 9));
    const p = eased.current;
    const i = Math.min(LAST, Math.floor(p));
    const t = p - i;

    reveals.forEach((reveal, k) => {
      const at = p - k;
      reveal.current = smooth(-0.44, -0.06, at) * (k === LAST ? 1 : 1 - smooth(0.56, 0.86, at));
    });
    const next = Math.min(LAST, i + 1);
    sky.current = { a: specs[i], b: specs[next], mix: smooth(0.5, 0.84, t) };
    travel.current = p * 14;
    burst.current = smooth(0.35, 0.62, t) * (1 - smooth(0.72, 0.98, t));

    const a = SHOTS[i];
    const b = SHOTS[next];
    const m = smooth(0.4, 1, t);
    const mix = (n: 0 | 1 | 2) => a[n] + (b[n] - a[n]) * m;
    const k = still ? 0 : 1 - Math.exp(-dt * 2.4);
    lean.current.x += (pointer.x - lean.current.x) * k;
    lean.current.y += (pointer.y - lean.current.y) * k;
    const lift = Math.sin(m * Math.PI) * 2.2;
    camera.position.set(mix(0) + lean.current.x * 0.7, mix(1) + lift + lean.current.y * 0.25, -p * STRIDE);
    camera.lookAt(mix(0) + lean.current.x * 0.3, mix(2) + lift * 0.7, -p * STRIDE - 50);
    camera.rotation.z += lean.current.x * -0.004;

    const fov = size.width < size.height ? 54 : FOV;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

/** Redraws a still world when something it depends on changes. */
function Redraw({ ticket }: { ticket: RefObject<(() => void) | null> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    ticket.current = () => invalidate(3);
    // Textures arrive a moment after the first frame.
    const timers = [100, 500, 1500].map((ms) => setTimeout(() => invalidate(3), ms));
    return () => {
      ticket.current = null;
      timers.forEach(clearTimeout);
    };
  }, [invalidate, ticket]);
  return null;
}

/** All six chapters as one walk through one space. */
export default function Journey({ progress, signals, rangeInks, still, redraw, onReady }: {
  /** 0 at the first chapter, 5 at the last. */
  progress: RefObject<number>;
  signals: SignalsRef;
  /** The data range takes the inks of whichever book is being read. */
  rangeInks: Inks;
  still: boolean;
  redraw: RefObject<(() => void) | null>;
  onReady: () => void;
}) {
  const specs = useMemo<SkySpec[]>(
    () => CHAPTERS.map((c) => ({ kind: c.kind, inks: c.kind === "range" ? rangeInks : WORLDS[c.book].inks })),
    [rangeInks],
  );
  // One stable ref per chapter, readable by every layer in it.
  const reveals = useMemo<RefObject<number>[]>(() => CHAPTERS.map((_, i) => ({ current: i === 0 ? 1 : 0 })), []);
  const sky = useRef<SkyState>({ a: specs[0], b: specs[1], mix: 0 });
  const travel = useRef(0);
  const burst = useRef(0);
  const small = typeof window !== "undefined" && window.innerWidth < 760;
  const dpr = Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, small ? 1.4 : 1.6);

  return (
    <Canvas
      frameloop={still ? "demand" : "always"}
      dpr={dpr}
      flat
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: FOV, near: 0.5, far: 220, position: [0, EYE, 0] }}
      onCreated={onReady}
      aria-hidden="true"
    >
      <Rig progress={progress} signals={signals} sky={sky} reveals={reveals} travel={travel} burst={burst} specs={specs} />
      <Sky state={sky} signals={signals} />
      {CHAPTERS.map((c, i) => (
        <group key={c.id} position={[0, 0, -i * STRIDE]}>
          <PrintScene kind={c.kind} featured inks={specs[i].inks} reveal={reveals[i]} signals={signals} />
        </group>
      ))}
      <Butterflies count={small ? 26 : 60} signals={signals} travel={travel} burst={burst} paper="#F4F1E4" ink="#15231F" />
      <Redraw ticket={redraw} />
      {!still && <Governor max={dpr} />}
    </Canvas>
  );
}
