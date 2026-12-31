import type { SoundArchetype } from "@/lib/bookMetadata";

export interface ShelfBook {
  /** The URL segment: /explore/[slug]. */
  slug: string;
  title: string;
  author: string;
  cover?: string;
  /**
   * The id this book's analysis is saved under in the API. It is the title
   * slugified — see createBookId — so an upload of this title lands on exactly
   * this record and replaces it rather than adding a copy.
   */
  bookId: string;
  summary: string;
  /**
   * Overrides the archetype the lookup works out for itself.
   *
   * resolveSoundArchetype reads a book's era before its genre, which is right
   * for Kafka — libraries file him under "Fantasy fiction" and a sci-fi score
   * would be wrong — but it sweeps every pre-1960 book into `historical`. A
   * Wells invasion novel and a Buchan chase thriller deserve their own sound,
   * and that is a judgement about the book, not something a publication date
   * can be asked to make. Set it here when the derived answer is wrong.
   */
  soundArchetype?: SoundArchetype;
}

export const BOOKS: ShelfBook[] = [
  {
    slug: "frankenstein",
    title: "Frankenstein",
    author: "Mary Shelley",
    cover: "/covers/Frankenstein.jpg",
    bookId: "frankenstein",
    summary:
      "An ambitious young student leaves Geneva determined to discover the secret of life. His story reaches us through letters sent home by an explorer, trapped in the ice on his way to the North Pole.",
  },
  {
    slug: "metamorphosis",
    title: "Metamorphosis",
    author: "Franz Kafka",
    cover: "/covers/Metamorphosis.jpg",
    bookId: "metamorphosis",
    summary:
      "Gregor Samsa, a travelling salesman, wakes one rainy morning to find he has been changed into a monstrous insect. He is mostly worried about missing his train.",
  },
  {
    slug: "narrative-of-frederick-douglass",
    title: "Narrative of the Life of Frederick Douglass",
    author: "Frederick Douglass",
    cover: "/covers/NarrativeOfFrederickDouglass.jpeg",
    bookId: "narrative-of-frederick-douglass",
    summary:
      "Frederick Douglass's own account of his early life in slavery in Maryland, of learning to read, and of what reading made possible. Published in 1845, when he was in his twenties.",
  },
  {
    slug: "pride-and-prejudice",
    title: "Pride and Prejudice",
    author: "Jane Austen",
    cover: "/covers/PrideAndPrejudice.jpeg",
    bookId: "pride-and-prejudice",
    summary:
      "A wealthy bachelor takes the great house nearby, and every family with daughters takes notice. Elizabeth Bennet has opinions about all of it, and about his friend Mr. Darcy in particular.",
  },
  {
    slug: "the-great-gatsby",
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    cover: "/covers/TheGreatGatsby.jpg",
    bookId: "the-great-gatsby",
    summary:
      "Nick Carraway rents a small house on Long Island beside a mansion that is lit up every weekend for strangers. Its owner, across the lawn, keeps looking at something on the other side of the bay.",
    soundArchetype: "contemporary",
  },
  {
    slug: "the-thirty-nine-steps",
    title: "The Thirty-Nine Steps",
    author: "John Buchan",
    cover: "/covers/TheThirtyNineSteps.jpg",
    bookId: "the-thirty-nine-steps",
    summary:
      "Richard Hannay is back in London and bored to death with it, until a stranger on the stairs asks for his help. Soon he is on the run through the Scottish hills.",
    soundArchetype: "thriller",
  },
  {
    slug: "the-war-of-the-worlds",
    title: "The War of the Worlds",
    author: "H. G. Wells",
    // The file is named TheWorldOfTheWorlds; the book is The War of the Worlds.
    cover: "/covers/TheWorldOfTheWorlds.jpeg",
    bookId: "the-war-of-the-worlds",
    soundArchetype: "scifi",
    summary:
      "Astronomers notice flashes on the surface of Mars. Then something comes down on a quiet common in Surrey, and people walk out from Woking to have a look at it.",
  },
];

export const findBook = (slug: string) => BOOKS.find((b) => b.slug === slug);
