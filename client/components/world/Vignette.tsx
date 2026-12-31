"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import type { SceneKind, World } from "@/lib/worlds";
import Governor from "./Governor";
import { Butterflies, EYE, FOV, PrintScene, Sky, type SkySpec, type SkyState } from "./Scene";
import type { SignalsRef } from "./signals";

/**
 * Product pages put their words in the sky, so the camera tilts up until the
 * land is below them. Tall scenes need a little more.
 */
const EXTRA_TILT: Partial<Record<SceneKind, number>> = { alps: 3.4, street: 3.2, moor: 1 };

/**
 * Moons and suns, kept off the words: in the gap between title and controls on
 * the shelf, and out to the right (`aside`) where a title has the page to itself.
 */
function placeDisc(kind: SceneKind, tall: boolean, aside: boolean): SkySpec["disc"] {
  if (aside && !tall) {
    if (kind === "alps") return [0.33, 0.08, 0.075];
    if (kind === "park") return [0.34, 0.09, 0.06];
    if (kind === "sails") return [0.34, 0, 0.06];
  }
  if (kind === "alps") return tall ? [0.24, -0.1, 0.045] : [-0.035, 0.18, 0.06];
  if (kind === "park") return tall ? [0.26, 0.0, 0.05] : [-0.025, 0.09, 0.052];
  if (kind === "sails") return tall ? [0.2, -0.16, 0.05] : [0.03, -0.12, 0.065];
  return undefined;
}

type Plate = { key: number; world: World; reveal: RefObject<number> };

const plate = (key: number, world: World): Plate => ({ key, world, reveal: { current: 0 } });

function Press({ plates, sky, signals, tilt, aside, onSettled }: {
  tilt: number; aside: boolean;
  plates: Plate[]; sky: RefObject<SkyState>; signals: SignalsRef; onSettled: () => void;
}) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const lean = useRef({ x: 0, y: 0 });
  const look = useRef<number | null>(null);
  const tall = size.width < size.height;
  // Sky compares specs by identity, so keep one per plate.
  const specs = useMemo(
    () => new Map(plates.map((p) => [p.key, { ...p.world, disc: placeDisc(p.world.kind, tall, aside) } as SkySpec])),
    [plates, tall, aside],
  );
  useFrame((_, rawDt) => {
    const { still, pointer } = signals.current;
    const dt = Math.min(rawDt, 0.05);
    const top = plates[plates.length - 1];
    top.reveal.current = still ? 1 : Math.min(1, top.reveal.current + dt * 0.85);
    const below = plates.length > 1 ? plates[0] : null;
    if (below) {
      below.reveal.current = still ? 0 : Math.max(0, below.reveal.current - dt * 1.7);
      if (top.reveal.current >= 1 && below.reveal.current <= 0) onSettled();
    }
    sky.current = {
      a: specs.get((below ?? top).key)!, b: specs.get(top.key)!,
      mix: below ? Math.min(1, top.reveal.current * 1.5) : 1,
    };
    const k = still ? 0 : 1 - Math.exp(-dt * 2.4);
    lean.current.x += (pointer.x - lean.current.x) * k;
    lean.current.y += (pointer.y - lean.current.y) * k;
    camera.position.set(lean.current.x * 0.9, EYE + 0.3 + lean.current.y * 0.3, 0);
    const aim = 1.6 + (tilt + (EXTRA_TILT[top.world.kind] ?? 0) + (aside && top.world.kind === "alps" ? 2.6 : 0)) * (tall ? 1.5 : 1);
    look.current = look.current === null || still ? aim : look.current + (aim - look.current) * (1 - Math.exp(-dt * 2.2));
    camera.lookAt(lean.current.x * 0.3, look.current, -50);
    const fov = tall ? 54 : FOV;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

function Wake({ on }: { on: unknown }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(4), [invalidate, on]);
  return null;
}

/** One book's world. Give it another and the new plate prints over the old. */
export default function Vignette({ world, signals, still, tilt, aside, onReady }: {
  world: World; tilt: number; aside: boolean; signals: SignalsRef; still: boolean; onReady: () => void;
}) {
  const [plates, setPlates] = useState<Plate[]>(() => [plate(0, world)]);
  const top = plates[plates.length - 1];
  if (top.world !== world) setPlates([top, plate(top.key + 1, world)]);

  const sky = useRef<SkyState>({ a: world, b: world, mix: 1 });
  const settle = useMemo(() => () => setPlates((all) => (all.length > 1 ? all.slice(-1) : all)), []);
  const small = typeof window !== "undefined" && window.innerWidth < 760;
  const dpr = Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, small ? 1.3 : 1.5);

  return (
    <Canvas
      frameloop={still ? "demand" : "always"}
      dpr={dpr}
      flat
      gl={{ antialias: true, stencil: false }}
      camera={{ fov: FOV, near: 0.5, far: 220, position: [0, EYE, 0] }}
      onCreated={onReady}
      aria-hidden="true"
    >
      <Press tilt={tilt} aside={aside} plates={plates} sky={sky} signals={signals} onSettled={settle} />
      <Sky state={sky} signals={signals} />
      {plates.map((p) => (
        <PrintScene key={p.key} kind={p.world.kind} inks={p.world.inks} reveal={p.reveal} signals={signals} />
      ))}
      <Butterflies count={small ? 8 : 16} signals={signals} paper={world.inks.light} ink={world.inks.near} />
      <Wake on={plates} />
      {!still && <Governor max={dpr} />}
    </Canvas>
  );
}
