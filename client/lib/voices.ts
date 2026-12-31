/**
 * Lines the characters speak, all from the opening pages of public-domain
 * texts. Frederick Douglass is left out on purpose: his Narrative is a real
 * man's testimony, not a part to be cast.
 */
export type Voice = {
  id: string;
  slug: string;
  speaker: string;
  /** Who they are and when they say it, without giving anything away. */
  moment: string;
  line: string;
  /** Hints for the device's speech engine. */
  pitch: number;
  rate: number;
  accent: "en-GB" | "en-US";
  register: "low" | "high";
};

export const VOICES: Voice[] = [
  {
    id: "mrs-bennet", slug: "pride-and-prejudice", speaker: "Mrs. Bennet", moment: "with news for her husband",
    line: "My dear Mr. Bennet, have you heard that Netherfield Park is let at last?",
    pitch: 1.3, rate: 1.08, accent: "en-GB", register: "high",
  },
  {
    id: "mr-bennet", slug: "pride-and-prejudice", speaker: "Mr. Bennet", moment: "in reply",
    line: "You want to tell me, and I have no objection to hearing it.",
    pitch: 0.8, rate: 0.86, accent: "en-GB", register: "low",
  },
  {
    id: "walton", slug: "frankenstein", speaker: "Robert Walton", moment: "writing to his sister from St. Petersburgh",
    line: "You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings.",
    pitch: 0.95, rate: 0.9, accent: "en-GB", register: "low",
  },
  {
    id: "hannay", slug: "the-thirty-nine-steps", speaker: "Richard Hannay", moment: "home from the City",
    line: "I returned from the City about three o’clock on that May afternoon pretty well disgusted with life.",
    pitch: 0.9, rate: 1.05, accent: "en-GB", register: "low",
  },
  {
    id: "carraway", slug: "the-great-gatsby", speaker: "Nick Carraway", moment: "beginning to remember",
    line: "In my younger and more vulnerable years my father gave me some advice that I’ve been turning over in my mind ever since.",
    pitch: 1, rate: 0.92, accent: "en-US", register: "low",
  },
  {
    id: "samsa", slug: "metamorphosis", speaker: "Gregor Samsa", moment: "on waking",
    line: "What has happened to me?",
    pitch: 1.05, rate: 0.78, accent: "en-GB", register: "low",
  },
];

/** The War of the Worlds has a narrator rather than a window on the street. */
const NARRATOR: Voice = {
  id: "wells", slug: "the-war-of-the-worlds", speaker: "The narrator", moment: "looking back",
  line: "No one would have believed in the last years of the nineteenth century that this world was being watched keenly and closely by intelligences greater than man’s.",
  pitch: 0.75, rate: 0.88, accent: "en-GB", register: "low",
};

export const voicesFor = (slug: string) => [...VOICES, NARRATOR].filter((v) => v.slug === slug);
