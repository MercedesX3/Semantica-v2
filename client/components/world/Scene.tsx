"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CircleGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute,
  PlaneGeometry, RingGeometry, Vector2, Vector4, type Group, type ShaderMaterial,
} from "three";
import type { Inks, SceneKind, World } from "@/lib/worlds";
import Print, { useSpan, type InkKey, type PrintContext } from "./Print";
import { hull, landing, manor, manorWindows, sails, walker, wing } from "./shapes";
import {
  butterflyFragment, butterflyVertex, facadeFragment, ridgeFragment, skyFragment, skyVertex, waterFragment,
  wordFragment,
} from "./shaders";
import type { SignalsRef } from "./signals";
import { rangeLayout, RIDGE_COUNT } from "./rangeRows";
import { usePassageTexture, useTitleTexture } from "./textures";

/** Half the view's height at one unit of distance, for the resting camera. */
export const FOV = 42;
const TAN = Math.tan((FOV * Math.PI) / 360);
export const EYE = 1.2;

type RidgeProps = {
  ctx: PrintContext;
  /** Distance from the resting camera. */
  d: number;
  base: number;
  amp: number;
  freq: number;
  rough?: number;
  seed: number;
  hatch?: number;
  fog?: number;
  snow?: number;
  /** `line` prints the trees in the line ink rather than the body ink. */
  trees?: { f: number; h: number; round?: boolean; line?: boolean };
  body: InkKey;
  line: InkKey;
  light?: InkKey;
  /** 0 full contrast .. 1 flat ink; for ground that type sits on. */
  quiet?: number;
};

function Ridge({ quiet = 0, ctx, d, base, amp, freq, rough = 0, seed, hatch = 3, fog, snow = 0, trees, body, line, light }: RidgeProps) {
  // Wide enough for a page header four times as wide as it is tall.
  const half = d * 1.75 + 6;
  const geometry = useSpan(-half, half, -d * 0.75 - 4, base + amp * 1.05 + (trees?.h ?? 0) * 1.25);
  return (
    <Print
      ctx={ctx}
      geometry={geometry}
      fragment={ridgeFragment}
      inks={{ body, line, light }}
      seed={seed}
      hatch={hatch}
      fog={fog}
      position={[0, 0, -d]}
      uniforms={{
        uBase: { value: base }, uAmp: { value: amp }, uFreq: { value: freq }, uRough: { value: rough },
        uSnow: { value: snow }, uTreeF: { value: trees?.f ?? 1 }, uTreeH: { value: trees?.h ?? 0 },
        uRound: { value: trees?.round ? 1 : 0 }, uQuiet: { value: quiet }, uTreeLine: { value: trees?.line ? 1 : 0 },
      }}
    />
  );
}

function Water({ ctx, y = -2.4, lampX = 0, glint = 1, calm = 1, body, line }: {
  ctx: PrintContext; y?: number; lampX?: number; glint?: number; calm?: number; body: InkKey; line: InkKey;
}) {
  const geometry = useSpan(-130, 130, -6, 74);
  return (
    <Print
      ctx={ctx}
      geometry={geometry}
      fragment={waterFragment}
      inks={{ body, line }}
      seed={3}
      hatch={1.5}
      walkThrough={false}
      position={[0, y, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      uniforms={{
        uLevels: { value: new Vector4(0.2, 0, 0.1, 0) }, uLampX: { value: lampX }, uGlint: { value: glint },
        uCalm: { value: calm },
      }}
      update={(u, _t, dt) => {
        const target = ctx.signals.current.levels;
        const v = u.uLevels.value as Vector4;
        const k = Math.min(1, dt * 4);
        v.set(
          v.x + (target[0] - v.x) * k, v.y + (target[1] - v.y) * k,
          v.z + (target[2] - v.z) * k, v.w + (target[3] - v.w) * k,
        );
      }}
    />
  );
}

function Title({ ctx }: { ctx: PrintContext }) {
  const texture = useTitleTexture();
  const aspect = useThree((s) => s.size.width / s.size.height);
  const fov = useThree((s) => ("fov" in s.camera ? (s.camera.fov as number) : FOV));
  const D = 50;
  const view = 2 * Math.tan((fov * Math.PI) / 360) * D;
  const width = Math.min(view * aspect * 0.94, 58);
  const geometry = useMemo(() => new PlaneGeometry(1, 560 / 2048), []);
  if (!texture) return null;
  return (
    <Print
      ctx={ctx}
      geometry={geometry}
      fragment={wordFragment}
      inks={{ body: "light", line: "near" }}
      seed={11}
      position={[0, aspect < 1 ? 8.6 : 8.2, -D]}
      scale={width}
      uniforms={{ uText: { value: texture } }}
    />
  );
}

function Alps({ ctx, title }: { ctx: PrintContext; title?: boolean }) {
  const figure = useMemo(() => walker(), []);
  return (
    <>
      <Ridge ctx={ctx} d={62} base={3} amp={17} freq={0.055} rough={1} seed={4.3} hatch={1.5} snow={9} quiet={0.35} fog={0.16} body="mid" line="near" light="light" />
      {title && <Title ctx={ctx} />}
      <Ridge ctx={ctx} d={42} base={-2.5} amp={9.5} freq={0.085} rough={1} seed={21.7} hatch={2} snow={3.4} quiet={0.3} fog={0.05} body="mid" line="near" light="far" />
      <Ridge ctx={ctx} d={29} base={-3.4} amp={4.2} freq={0.12} rough={0.35} seed={8.1} hatch={2.6} quiet={0.45} trees={{ f: 1.1, h: 2.4, line: true }} body="mid" line="near" />
      <Ridge ctx={ctx} d={18} base={-1.9} amp={1.6} freq={0.16} rough={0.2} seed={14.9} hatch={3.4} quiet={0.55} trees={{ f: 0.8, h: 3 }} body="near" line="mid" />
      <Ridge ctx={ctx} d={9} base={-1.6} amp={0.7} freq={0.22} rough={0.5} seed={2.2} hatch={5} quiet={0.82} body="near" line="mid" />
      <Print ctx={ctx} geometry={figure} inks={{ body: "near", line: "near" }} position={[8.6, 1.2, -41.9]} scale={1.3} />
    </>
  );
}

function TextHill({ ctx, d, base, amp, freq, seed, rows, body, line, light }: {
  ctx: PrintContext; d: number; base: number; amp: number; freq: number; seed: number; rows: number;
  body: InkKey; line: InkKey; light: InkKey;
}) {
  const texture = usePassageTexture();
  const half = d * 1.75 + 6;
  const geometry = useSpan(-half, half, -d * 0.75 - 4, base + amp * 1.05);
  if (!texture) return null;
  return (
    <Print
      ctx={ctx}
      geometry={geometry}
      fragment={ridgeFragment}
      defines={{ USE_TEXT: "1" }}
      inks={{ body, line, light, accent: "accent" }}
      seed={seed}
      hatch={3}
      position={[0, 0, -d]}
      uniforms={{
        uBase: { value: base }, uAmp: { value: amp }, uFreq: { value: freq }, uRough: { value: 0.06 }, uSnow: { value: 0 },
        uTreeF: { value: 1 }, uTreeH: { value: 0 }, uRound: { value: 0 }, uQuiet: { value: 0 }, uTreeLine: { value: 0 }, uText: { value: texture },
        uGlow: { value: 0 }, uRows: { value: rows }, uRowScale: { value: rows / 16 },
      }}
      update={(u) => { u.uGlow.value = ctx.signals.current.glow; }}
    />
  );
}

function Moor({ ctx, text }: { ctx: PrintContext; text?: boolean }) {
  const figure = useMemo(() => walker(), []);
  return (
    <>
      <Ridge ctx={ctx} d={64} base={-2.5} amp={6.5} freq={0.045} rough={0.35} seed={3.3} hatch={1.3} fog={0.25} body="far" line="mid" />
      <Ridge ctx={ctx} quiet={0.35} d={46} base={-4.6} amp={5.4} freq={0.06} rough={0.2} seed={17.1} hatch={1.8} fog={0.06} body="far" line="mid" />
      {text ? (
        <>
          <TextHill ctx={ctx} d={30} base={-5.6} amp={5.4} freq={0.075} seed={9.4} rows={0.95} body="mid" line="near" light="skyLow" />
          <TextHill ctx={ctx} d={17} base={-4.6} amp={3.6} freq={0.12} seed={31.2} rows={1.35} body="near" line="mid" light="skyLow" />
        </>
      ) : (
        <>
          <Ridge ctx={ctx} d={30} base={-4.4} amp={6.2} freq={0.075} seed={9.4} hatch={2.4} body="mid" line="near" />
          <Ridge ctx={ctx} d={17} base={-4.6} amp={3.6} freq={0.12} seed={31.2} hatch={3.2} body="near" line="mid" />
        </>
      )}
      <Print ctx={ctx} geometry={figure} inks={{ body: "near", line: "near" }} position={[7.5, -2.2, -29.9]} scale={0.95} />
    </>
  );
}

function Park({ ctx }: { ctx: PrintContext }) {
  const house = useMemo(() => manor(), []);
  const panes = useMemo(() => manorWindows(), []);
  return (
    <>
      <Ridge ctx={ctx} d={60} base={0} amp={5} freq={0.05} seed={6.1} hatch={1.4} fog={0.1} trees={{ f: 0.32, h: 4, round: true, line: true }} body="far" line="mid" />
      <Print ctx={ctx} geometry={house} inks={{ body: "mid", line: "near" }} hatch={2.4} position={[7, -0.8, -40]} scale={1.15} />
      <Print ctx={ctx} geometry={panes} inks={{ body: "light", line: "light" }} position={[7, -0.8, -39.9]} scale={1.15} />
      <Ridge ctx={ctx} d={34} base={-3.4} amp={3} freq={0.06} seed={12.4} hatch={2.2} body="mid" line="near" />
      <Ridge ctx={ctx} d={21} base={-4} amp={2.4} freq={0.09} seed={4.6} hatch={2.8} trees={{ f: 0.17, h: 4.6, round: true }} body="near" line="mid" />
      <Ridge ctx={ctx} d={10} base={-3.1} amp={0.9} freq={0.16} seed={7.9} hatch={4} body="near" line="mid" />
    </>
  );
}

function Common({ ctx }: { ctx: PrintContext }) {
  return (
    <>
      <Ridge ctx={ctx} d={58} base={-1} amp={4.5} freq={0.06} rough={0.2} seed={2.9} hatch={1.4} fog={0.1} trees={{ f: 0.55, h: 4 }} body="far" line="mid" />
      <Ridge ctx={ctx} d={36} base={-3} amp={3} freq={0.07} seed={19.3} hatch={2.2} trees={{ f: 0.42, h: 5.4 }} body="mid" line="near" light="far" />
      <Ridge ctx={ctx} d={19} base={-3.8} amp={1.8} freq={0.1} seed={5.8} hatch={3} trees={{ f: 0.3, h: 5 }} body="near" line="mid" />
      <Ridge ctx={ctx} d={9} base={-2.9} amp={0.8} freq={0.2} rough={0.4} seed={1.2} hatch={5} body="near" line="mid" />
    </>
  );
}

function Bay({ ctx }: { ctx: PrintContext }) {
  const dock = useMemo(() => landing(), []);
  const lamp = useMemo(() => new CircleGeometry(0.42, 24), []);
  const rings = useMemo(() => [0.95, 1.6, 2.4].map((r, i) => new RingGeometry(r, r + 0.13 - i * 0.03, 48)), []);
  const portrait = useThree((s) => s.size.width < s.size.height);
  const x = portrait ? 5 : 17;
  return (
    <>
      <Ridge ctx={ctx} d={72} base={-0.7} amp={3.4} freq={0.07} rough={0.15} seed={9.9} hatch={1.4} trees={{ f: 0.4, h: 1.8, round: true, line: true }} body="mid" line="near" />
      <Print ctx={ctx} geometry={lamp} inks={{ body: "accent", line: "accent" }} position={[x, 1.5, -68]} />
      {rings.map((g, i) => (
        <Print key={i} ctx={ctx} geometry={g} inks={{ body: "accent", line: "far" }} position={[x, 1.5, -68]} />
      ))}
      <Water ctx={ctx} lampX={x * 0.95} body="near" line="light" />
      <Print ctx={ctx} geometry={dock} inks={{ body: "near", line: "near" }} position={[portrait ? -4.2 : -10.5, -1.95, -25]} scale={1.15} />
    </>
  );
}

function Boat({ ctx, x, d, size, phase, flip }: { ctx: PrintContext; x: number; d: number; size: number; phase: number; flip?: boolean }) {
  const group = useRef<Group>(null);
  const body = useMemo(() => hull(), []);
  const cloth = useMemo(() => sails(), []);
  useFrame(({ clock }) => {
    if (!group.current || ctx.signals.current.still) return;
    const t = clock.elapsedTime * 0.6 + phase;
    group.current.rotation.z = Math.sin(t) * 0.035;
    group.current.position.y = -2.3 + Math.sin(t * 1.3) * 0.06 * size;
  });
  return (
    <group ref={group} position={[x, -2.3, -d]} scale={[flip ? -size : size, size, 1]}>
      <Print ctx={ctx} geometry={cloth} inks={{ body: "light", line: "far" }} hatch={2.4} seed={phase} />
      <Print ctx={ctx} geometry={body} inks={{ body: "near", line: "mid" }} position={[0, 0, 0.02]} />
    </group>
  );
}

function Sails({ ctx }: { ctx: PrintContext }) {
  return (
    <>
      <Ridge ctx={ctx} d={72} base={-1.6} amp={3.2} freq={0.06} seed={27} hatch={1.4} fog={0.2} body="far" line="mid" />
      <Boat ctx={ctx} x={-21} d={56} size={1.7} phase={2.1} />
      <Boat ctx={ctx} x={-9} d={48} size={1.7} phase={4.4} flip />
      <Boat ctx={ctx} x={17} d={36} size={2.1} phase={0.4} />
      <Boat ctx={ctx} x={6.2} d={21} size={1.75} phase={1.3} />
      <Water ctx={ctx} lampX={-6} glint={0.75} calm={0.8} body="far" line="mid" />
    </>
  );
}

function Street({ ctx }: { ctx: PrintContext }) {
  const portrait = useThree((s) => s.size.width < s.size.height);
  const D = 26;
  // Beside the text on a wide screen, below it on a tall one.
  const left = portrait ? -4.95 : 0.6;
  const top = portrait ? 2.4 : 6.4;
  const geometry = useSpan(left, 60, -16, top + 1);
  return (
    <>
      <Print
        key={portrait ? "tall" : "wide"}
        ctx={ctx}
        geometry={geometry}
        fragment={facadeFragment}
        inks={{ body: "mid", line: "near", accent: "accent" }}
        seed={8}
        position={[0, 0, -D]}
        uniforms={{
          uActive: { value: -1 }, uTop: { value: top }, uSpeak: { value: 0 }, uLeft: { value: left },
        }}
        update={(u, _t, dt) => {
          const s = ctx.signals.current.speaker;
          u.uActive.value = s;
          const want = s >= 0 ? 1 : 0;
          u.uSpeak.value += (want - u.uSpeak.value) * Math.min(1, dt * 5);
        }}
      />
      <Ridge ctx={ctx} d={15} base={-5.2} amp={0.25} freq={0.3} seed={3} hatch={5} body="near" line="mid" />
    </>
  );
}

function DataRidge({ ctx, index }: { ctx: PrintContext; index: number }) {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const fov = useThree((s) => ("fov" in s.camera ? (s.camera.fov as number) : FOV));
  const d = 46 - index * 6;
  const tan = Math.tan((fov * Math.PI) / 360);
  const width = 2 * tan * d * aspect * 0.8;
  const layout = rangeLayout(aspect);
  const base = EYE + tan * d * layout.rows[index];
  const amp = tan * d * layout.amp;
  const half = tan * d * aspect * 1.5 + 4;
  const geometry = useSpan(-half, half, -d * 0.9, base + amp * 1.15);
  return (
    <Print
      ctx={ctx}
      geometry={geometry}
      fragment={ridgeFragment}
      defines={{ USE_DATA: "1" }}
      inks={{ body: index % 2 ? "far" : "mid", line: "near", accent: "accent" }}
      seed={index * 7.7}
      hatch={2}
      position={[0, 0, -d]}
      uniforms={{
        uBase: { value: base }, uAmp: { value: amp }, uFreq: { value: 0.5 }, uRough: { value: 0 }, uSnow: { value: 0 },
        uTreeF: { value: 1 }, uTreeH: { value: 0 }, uRound: { value: 0 }, uQuiet: { value: 0 }, uTreeLine: { value: 0 },
        uData: { value: new Array(12).fill(0) }, uCount: { value: 10 }, uWidth: { value: width }, uFocus: { value: -10 },
      }}
      update={(u, _t, dt) => {
        const row = ctx.signals.current.range[index];
        u.uWidth.value = width;
        u.uBase.value = base;
        u.uAmp.value = amp;
        const k = Math.min(1, dt * 2.6);
        const f = ctx.signals.current.focus;
        u.uFocus.value = u.uFocus.value < 0 ? f : u.uFocus.value + (f - u.uFocus.value) * Math.min(1, dt * 9);
        if (!row) return;
        u.uCount.value = row.length;
        const data = u.uData.value as number[];
        for (let i = 0; i < 12; i += 1) data[i] += ((row[i] ?? row[row.length - 1]) - data[i]) * k;
      }}
    />
  );
}

function Range({ ctx }: { ctx: PrintContext }) {
  return Array.from({ length: RIDGE_COUNT }, (_, i) => <DataRidge key={i} ctx={ctx} index={i} />);
}

export function PrintScene({ kind, featured, ...ctx }: PrintContext & {
  kind: SceneKind;
  /** The landing page's version: the title in the peaks, words in the moor. */
  featured?: boolean;
}) {
  switch (kind) {
    case "alps": return <Alps ctx={ctx} title={featured} />;
    case "moor": return <Moor ctx={ctx} text={featured} />;
    case "park": return <Park ctx={ctx} />;
    case "common": return <Common ctx={ctx} />;
    case "bay": return <Bay ctx={ctx} />;
    case "street": return <Street ctx={ctx} />;
    case "sails": return <Sails ctx={ctx} />;
    case "range": return <Range ctx={ctx} />;
  }
}

/* ── Sky ─────────────────────────────────────────────────────────────── */

const SKY: Record<SceneKind, { disc: [number, number, number, number]; stars: number; clouds: number; rain: number; fall: number; horizon: number }> = {
  alps: { disc: [0.27, 0.25, 0.115, 1], stars: 1, clouds: 0, rain: 0, fall: 0, horizon: 0.3 },
  moor: { disc: [0, 0, 0, 0], stars: 0, clouds: 0.55, rain: 0, fall: 0, horizon: 0.42 },
  range: { disc: [0, 0, 0, 0], stars: 0, clouds: 0, rain: 0, fall: 0, horizon: 0.4 },
  park: { disc: [-0.22, 0.24, 0.08, 0], stars: 0, clouds: 0, rain: 0, fall: 0, horizon: 0.42 },
  bay: { disc: [0, 0, 0, 0], stars: 1.3, clouds: 0, rain: 0, fall: 0, horizon: 0.46 },
  street: { disc: [0, 0, 0, 0], stars: 0, clouds: 0, rain: 1, fall: 0, horizon: 0.2 },
  sails: { disc: [-0.13, 0.005, 0.066, 0], stars: 0, clouds: 0.25, rain: 0, fall: 0, horizon: 0.46 },
  common: { disc: [0, 0, 0, 0], stars: 1.4, clouds: 0, rain: 0, fall: 1, horizon: 0.42 },
};

export type SkySpec = {
  kind: SceneKind;
  inks: Inks;
  /** Moves the moon or sun: [x, y, radius] in fractions of the view. */
  disc?: [number, number, number];
};

const skyUniform = (w: SkySpec) => {
  const s = SKY[w.kind];
  return {
    top: new Color(w.inks.skyTop), low: new Color(w.inks.skyLow), light: new Color(w.inks.light), accent: new Color(w.inks.accent),
    disc: w.disc ? new Vector4(...w.disc, s.disc[3]) : new Vector4(...s.disc), stars: s.stars, clouds: s.clouds, rain: s.rain, fall: s.fall, horizon: s.horizon,
  };
};

export type SkyState = { a: SkySpec; b: SkySpec; mix: number };

export function Sky({ state, signals }: { state: RefObject<SkyState>; signals: SignalsRef }) {
  const material = useRef<ShaderMaterial>(null);
  const shown = useRef<{ a?: SkySpec; b?: SkySpec }>({});
  const uniforms = useMemo(() => {
    const blank: SkySpec = { kind: "range", inks: { skyTop: "#000", skyLow: "#000", far: "#000", mid: "#000", near: "#000", light: "#000", accent: "#000", text: "#000" } };
    return {
      uA: { value: skyUniform(blank) }, uB: { value: skyUniform(blank) }, uMix: { value: 0 }, uTime: { value: 0 },
      uAspect: { value: 1 }, uShift: { value: new Vector2() },
    };
  }, []);
  useFrame(({ clock, size }) => {
    const m = material.current;
    if (!m) return;
    const { a, b, mix } = state.current;
    if (shown.current.a !== a) { m.uniforms.uA.value = skyUniform(a); shown.current.a = a; }
    if (shown.current.b !== b) { m.uniforms.uB.value = skyUniform(b); shown.current.b = b; }
    m.uniforms.uMix.value = mix;
    m.uniforms.uAspect.value = size.width / size.height;
    const { pointer, still } = signals.current;
    if (!still) m.uniforms.uTime.value = clock.elapsedTime;
    m.uniforms.uShift.value.set(pointer.x * 0.25, pointer.y * 0.15);
  });
  return (
    <mesh frustumCulled={false} renderOrder={100}>
      <planeGeometry args={[2, 2]} />
      {/* Drawn last, at the far plane, so only sky that shows is shaded. */}
      <shaderMaterial ref={material} vertexShader={skyVertex} fragmentShader={skyFragment} uniforms={uniforms} depthWrite={false} />
    </mesh>
  );
}

/* ── Paper butterflies ───────────────────────────────────────────────── */

export function Butterflies({ count, signals, travel, burst, paper, ink }: {
  count: number; signals: SignalsRef; travel?: RefObject<number>; burst?: RefObject<number>; paper: string; ink: string;
}) {
  const material = useRef<ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const half = wing();
    const g = new InstancedBufferGeometry();
    const src = half.getAttribute("position");
    const index = half.getIndex()!;
    const n = src.count;
    const position = new Float32Array(n * 6);
    const side = new Float32Array(n * 2);
    for (let i = 0; i < n; i += 1) {
      position.set([src.getX(i), src.getY(i), 0], i * 3);
      position.set([-src.getX(i), src.getY(i), 0], (n + i) * 3);
      side[i] = 1;
      side[n + i] = -1;
    }
    g.setAttribute("position", new Float32BufferAttribute(position, 3));
    g.setAttribute("aSide", new Float32BufferAttribute(side, 1));
    const faces = Array.from(index.array);
    g.setIndex([...faces, ...faces.map((i) => i + n)]);
    // Golden-ratio sequences: scattered, and the same on every visit.
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      seeds.set([(i * 0.618034 + 0.13) % 1, (i * 0.754877 + 0.41) % 1, (i * 0.56984 + 0.77) % 1, (i * 0.41421 + 0.05) % 1], i * 4);
    }
    g.setAttribute("aSeed", new InstancedBufferAttribute(seeds, 4));
    g.instanceCount = count;
    half.dispose();
    return g;
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 2 }, uTravel: { value: 0 }, uBurst: { value: 0 }, uRange: { value: 26 },
      uPaper: { value: new Color("#F4F1E4") }, uInk: { value: new Color("#15231F") },
    }),
    [],
  );
  const target = useMemo(() => ({ paper: new Color(paper), ink: new Color(ink) }), [paper, ink]);

  useFrame(({ clock }, dt) => {
    const m = material.current;
    if (!m) return;
    if (!signals.current.still) m.uniforms.uTime.value = clock.elapsedTime + 2;
    m.uniforms.uTravel.value = travel?.current ?? 0;
    m.uniforms.uBurst.value = burst?.current ?? 0;
    const k = 1 - Math.exp(-dt * 3);
    m.uniforms.uPaper.value.lerp(target.paper, k);
    m.uniforms.uInk.value.lerp(target.ink, k);
  });
  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial ref={material} vertexShader={butterflyVertex} fragmentShader={butterflyFragment} uniforms={uniforms} side={DoubleSide} />
    </mesh>
  );
}

export type { World };
export { TAN };
