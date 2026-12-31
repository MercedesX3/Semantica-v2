"use client";

import { useMemo, useRef, type ReactNode, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, PlaneGeometry, type BufferGeometry, type IUniform, type Mesh, type ShaderMaterial, Vector3 } from "three";
import { cutoutFragment, planeVertex } from "./shaders";
import type { Inks } from "@/lib/worlds";
import type { SignalsRef } from "./signals";

export type InkKey = keyof Inks;

export type PrintContext = {
  inks: Inks;
  /** 0 unprinted .. 1 fully printed, for the whole scene. */
  reveal: RefObject<number>;
  signals: SignalsRef;
};

type InkMap = { body: InkKey; line: InkKey; light?: InkKey; accent?: InkKey };

const at = new Vector3();

/**
 * One printed surface. Handles what every layer shares: its inks (eased when
 * the book changes), its reveal, and dissolving when the camera walks into it.
 */
export default function Print({
  ctx,
  geometry,
  fragment = cutoutFragment,
  defines,
  inks,
  uniforms,
  update,
  seed = 0,
  hatch = 3,
  fog = 0,
  walkThrough = true,
  position,
  rotation,
  scale,
  children,
}: {
  ctx: PrintContext;
  geometry?: BufferGeometry;
  fragment?: string;
  defines?: Record<string, string>;
  inks: InkMap;
  uniforms?: Record<string, IUniform>;
  update?: (uniforms: Record<string, IUniform>, time: number, dt: number) => void;
  seed?: number;
  hatch?: number;
  fog?: number;
  walkThrough?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  children?: ReactNode;
}) {
  const mesh = useRef<Mesh>(null);
  const material = useRef<ShaderMaterial>(null);
  const camera = useThree((s) => s.camera);

  const targets = useMemo(
    () => ({
      uBody: new Color(ctx.inks[inks.body]),
      uLine: new Color(ctx.inks[inks.line]),
      uLight: new Color(ctx.inks[inks.light ?? "light"]),
      uAccent: new Color(ctx.inks[inks.accent ?? "accent"]),
      uPaper: new Color(ctx.inks.skyLow),
    }),
    [ctx.inks, inks.body, inks.line, inks.light, inks.accent],
  );

  // Built once: later ink changes are eased towards `targets` below.
  const initial = useMemo(
    () => ({
      uBody: { value: targets.uBody.clone() },
      uLine: { value: targets.uLine.clone() },
      uLight: { value: targets.uLight.clone() },
      uAccent: { value: targets.uAccent.clone() },
      uPaper: { value: targets.uPaper.clone() },
      uReveal: { value: 0 },
      uFog: { value: fog },
      uHatch: { value: hatch },
      uSeed: { value: seed },
      uTime: { value: 0 },
      ...uniforms,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((state, dt) => {
    const m = material.current;
    const o = mesh.current;
    if (!m || !o) return;
    let reveal = ctx.reveal.current;
    if (walkThrough) {
      o.getWorldPosition(at);
      const ahead = camera.position.z - at.z;
      reveal *= Math.min(1, Math.max(0, (ahead - 1) / 6));
    }
    o.visible = reveal > 0.002;
    if (!o.visible) return;

    const still = ctx.signals.current.still;
    const u = m.uniforms;
    u.uReveal.value = reveal;
    if (!still) u.uTime.value = state.clock.elapsedTime;
    const ease = still ? 1 : 1 - Math.exp(-dt * 3.2);
    for (const key of Object.keys(targets) as (keyof typeof targets)[]) {
      (u[key].value as Color).lerp(targets[key], ease);
    }
    update?.(u, u.uTime.value, still ? 1 : dt);
  });

  return (
    <mesh ref={mesh} geometry={geometry} position={position} rotation={rotation} scale={scale} frustumCulled={false}>
      {children}
      <shaderMaterial
        ref={material}
        vertexShader={planeVertex}
        fragmentShader={fragment}
        uniforms={initial}
        defines={defines}
        alphaToCoverage
      />
    </mesh>
  );
}

/** A plane whose local coordinates are the world's, so shaders read real heights. */
export function useSpan(left: number, right: number, bottom: number, top: number) {
  return useMemo(() => {
    const g = new PlaneGeometry(right - left, top - bottom);
    g.translate((left + right) / 2, (bottom + top) / 2, 0);
    return g;
  }, [left, right, bottom, top]);
}
