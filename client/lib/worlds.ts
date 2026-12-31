/**
 * The printed world each book belongs to.
 *
 * Inks come from the covers; settings come from imagery counted in the texts
 * (see docs/ART_DIRECTION.md). Everything shown is a setting or an opening
 * situation, so nothing here gives a plot away.
 */

export type SceneKind =
  | "alps"
  | "moor"
  | "park"
  | "bay"
  | "street"
  | "sails"
  | "common"
  | "range";

export type Inks = {
  skyTop: string;
  skyLow: string;
  far: string;
  mid: string;
  near: string;
  /** The brightest ink: snow, gorse, lamplight. */
  light: string;
  /** One spot of a second colour. */
  accent: string;
  /** Type set directly on the sky. Checked at 4.5:1 against skyTop and skyLow. */
  text: string;
};

export type World = { kind: SceneKind; inks: Inks; setting: string };

export const WORLDS: Record<string, World> = {
  frankenstein: {
    kind: "alps",
    setting: "Ice, high peaks and a low moon",
    inks: {
      skyTop: "#0F2B27",
      skyLow: "#2C5C50",
      far: "#9CC3A6",
      mid: "#3C7060",
      near: "#081A17",
      light: "#E8EFD2",
      accent: "#EDE9C4",
      text: "#EEF2DE",
    },
  },
  "the-thirty-nine-steps": {
    kind: "moor",
    setting: "Open moor and a great deal of sky",
    inks: {
      skyTop: "#7DBDB6",
      skyLow: "#D3E3C6",
      far: "#4B9096",
      mid: "#1D5468",
      near: "#0B2436",
      light: "#EDBE3A",
      accent: "#EDBE3A",
      text: "#0B2436",
    },
  },
  "pride-and-prejudice": {
    kind: "park",
    setting: "Parkland, and a house with its lamps lit",
    inks: {
      skyTop: "#B50D29",
      skyLow: "#C21A32",
      far: "#8F0B23",
      mid: "#64081A",
      near: "#2E040D",
      light: "#F7D417",
      accent: "#F7D417",
      text: "#FFF4C9",
    },
  },
  "the-great-gatsby": {
    kind: "bay",
    setting: "A dark bay and one light across it",
    inks: {
      skyTop: "#070F1C",
      skyLow: "#16303F",
      far: "#1F4250",
      mid: "#10242F",
      near: "#03070D",
      light: "#DDB84E",
      accent: "#58DC93",
      text: "#F5E7BB",
    },
  },
  metamorphosis: {
    kind: "street",
    setting: "A street of regular windows, in the rain",
    inks: {
      skyTop: "#F2D40F",
      skyLow: "#F8E45C",
      far: "#D2AF05",
      mid: "#4A4110",
      near: "#15140B",
      light: "#FBEE9A",
      accent: "#FFF6BF",
      text: "#15140B",
    },
  },
  "narrative-of-frederick-douglass": {
    kind: "sails",
    setting: "White sails on the Chesapeake at first light",
    inks: {
      skyTop: "#DCE6E6",
      skyLow: "#F6DCC0",
      far: "#9FB6BF",
      mid: "#55788C",
      near: "#1B3141",
      light: "#FFFFFF",
      accent: "#D9472B",
      text: "#1B3141",
    },
  },
  "the-war-of-the-worlds": {
    kind: "common",
    setting: "A pine common, and something falling",
    inks: {
      skyTop: "#121016",
      skyLow: "#4A1440",
      far: "#8B2360",
      mid: "#3D1233",
      near: "#08070A",
      light: "#E9E540",
      accent: "#E9E540",
      text: "#F6F4C4",
    },
  },
};

/** For books Semantica has no world for: open hills in the house's own inks. */
export const HOUSE_WORLD: World = {
  kind: "moor",
  setting: "Open country",
  inks: {
    skyTop: "#BFD0C3",
    skyLow: "#E9EDE3",
    far: "#9BB5A5",
    mid: "#55776A",
    near: "#10231F",
    light: "#F3F6EE",
    accent: "#E3B23C",
    text: "#10231F",
  },
};

export const worldFor = (slug: string): World => WORLDS[slug] ?? HOUSE_WORLD;

const isDark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 110;
};

/**
 * A world's inks as CSS variables: type on its sky, its buttons, and the dark
 * band controls sit on when the scene behind is too busy.
 */
export function inkVars(inks: Inks): Record<`--${string}`, string> {
  const daylight = isDark(inks.text);
  return {
    "--on-sky": inks.text,
    "--btn-ink": inks.text,
    "--btn-paper": daylight ? inks.skyLow : inks.near,
    "--band": inks.near,
    "--on-band": daylight ? inks.skyLow : inks.text,
  };
}

/** The landing page, in order. Each chapter borrows one book's world. */
export const CHAPTERS = [
  { id: "enter", numeral: "I", title: "Enter the Story", book: "frankenstein", kind: "alps" },
  { id: "between", numeral: "II", title: "Between the Lines", book: "the-thirty-nine-steps", kind: "moor" },
  { id: "journey", numeral: "III", title: "The Emotional Journey", book: "pride-and-prejudice", kind: "range" },
  { id: "sound", numeral: "IV", title: "The Sound of a Story", book: "the-great-gatsby", kind: "bay" },
  { id: "voices", numeral: "V", title: "Beyond the Page", book: "metamorphosis", kind: "street" },
  { id: "next", numeral: "VI", title: "Your Next Chapter", book: "narrative-of-frederick-douglass", kind: "sails" },
] as const satisfies readonly {
  id: string;
  numeral: string;
  title: string;
  book: string;
  kind: SceneKind;
}[];

/**
 * The passage the moor is made of, from The Thirty-Nine Steps (public domain).
 * Words in asterisks are the ones that carry feeling; they light up on scroll.
 */
export const MOOR_TEXT =
  "It was a *gorgeous* spring evening, with every hill showing as *clear* as a cut amethyst. The air had the *queer,* rooty smell of bogs, but it was as *fresh* as mid-ocean, and it had the *strangest* effect on my *spirits.* I actually felt *light-hearted.* I swung along that road *whistling.* There was no plan of campaign in my head, only just to go on and on in this *blessed,* honest-smelling hill country, for every mile put me in *better* *humour* with myself.";
