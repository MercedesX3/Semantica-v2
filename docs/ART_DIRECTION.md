# Semantica: art direction

**Stories aren't just read. They're experienced.**

## The idea: a printed world

Almost every cover on the shelf is a relief print: two or three inks, hard edges,
engraved line. So Semantica's world is *printed, not rendered*. Every hill, tree,
window and wave is cut from flat layers of ink, shaded with engraved hatching and
staged in real depth like a paper theatre. The camera walks into it.

- **The inks belong to the book.** There is no single brand colour wash. Open
  *Pride and Prejudice* and the page is crimson and yellow; open *The Thirty-Nine
  Steps* and it is teal, navy and gorse.
- **Scenes print in.** Line first, then ink, spreading through paper grain.
- **Paper butterflies** (the old site's butterflies, now folded from pages) lead
  the reader from chapter to chapter.
- **Product pages sit on paper**: lichen-grey stock, near-black green ink, no cards.

## What the books gave us

The uploaded PDFs never leave the reader's device, so these findings come from the
matching Project Gutenberg texts. Numbers are word counts in the full text.

| Book | Evidence | World | Inks |
|---|---|---|---|
| Frankenstein | ice 43, mountains 56, moon 21, lake 27 | Alpine peaks under a low moon | bottle green, verdigris, bone |
| The Thirty-Nine Steps | hills 47, moor 20, glen 20, heather 16 | Open moor, big sky | teal, navy, gorse yellow |
| Pride and Prejudice | house 110, park 23, ball 37, lawn 6 | Parkland and a great house | crimson, oxblood, yellow |
| The Great Gatsby | night 73, lawn 23, green 17, "single green light" | A dark bay, one light across it | midnight, brass, green |
| Metamorphosis | room 131, window 19; "austere and regular line of windows" | A façade in the rain | yellow, black |
| Narrative of Frederick Douglass | ship 18, bay 14; sails "robed in purest white" | White sails at first light | dawn paper, slate, vermilion |
| The War of the Worlds | black 122, pit 83, common 61, pine 30, star | A pine common, something falling | black, magenta, acid yellow |

**No spoilers.** Every image comes from a setting or an opening situation. Nothing
depicts a death, a reveal or an ending. The table above is the full list.

**A line we hold.** Douglass's *Narrative* is the testimony of a real man. It gets a
landscape, and an arc, but no synthetic "character voice".

## Storyboard (landing page)

| | Chapter | World | What happens |
|---|---|---|---|
| I | Enter the Story | Alps | The word *Semantica* stands among the peaks; ridges pass in front of it |
| II | Between the Lines | Moor | The hills are made of sentences. Scrolling brings up the words that carry feeling |
| III | The Emotional Journey | A range built from data | Six ridges, one per emotion, raised by the real scores. Switch book, walk the sections |
| IV | The Sound of a Story | The bay | Press play: the water moves with the four musical voices |
| V | Beyond the Page | The street | Windows light as characters speak |
| VI | Your Next Chapter | Sails at dawn | Explore, upload, or return to the library |

## Type

- **IM Fell Double Pica**: display. Cut from 17th-century letterpress; the edges are
  still rough with ink. One weight, large, sentence case.
- **Literata**: text and interface. Designed for reading books on screens.

## Emotion colours

joy `#BF7E00`, sadness `#2A6FB0`, anger `#C2272D`, fear `#7048A8`, surprise `#D0608F`,
disgust `#4E8A2E`, neutral `#7C877F`. Checked for colour-vision separation on the
paper stock. Joy is below 3:1, so every chart also has labels and a table.

## References, and what was taken

- **Lettra** (lettra.dev): type standing *in* the world; drifting matter as the cut.
- **PortalGL** (portalgl.com): line drawing first, substance second, tied to scroll.
- **Codevember** (clicktorelease.com): noise fields, instancing, shader economy.

## Engineering notes

- `three`, `@react-three/fiber`, `gsap` (ScrollTrigger) and `lenis`. Drei is not used:
  nothing here needs it. Lettra and PortalGL need three's WebGPU build, so neither is.
- No models or textures are downloaded. Everything is a few quads and a shader.
- Layers draw front to back with alpha-to-coverage, so hidden ink is never shaded.
- Resolution drops when frames run long. Without WebGL2, with Save-Data, or if frames
  stay slow, an SVG print of the same scene stands in.
- `prefers-reduced-motion`, or the "Pause motion" button: no camera travel, no drift.

## Product-page framing

- Words sit in the sky. `WorldBackdrop` tilts the camera up (`tilt`) until the land is below them; tall scenes add their own (`EXTRA_TILT`).
- Suns and moons keep off the words: between title and controls on the shelf, out to the right (`aside`) on book, library and analysis pages.
- On phones, controls that would land on busy scenery sit on a solid `band` in the book's darkest ink.
- Without WebGL, the emotional range is still drawn from the book's real scores (`StillRange`), at the same heights as the 3D one.
