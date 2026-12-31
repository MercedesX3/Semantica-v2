/**
 * Where each emotion's ridge meets the screen, -1 bottom .. 1 top, and how far a
 * full score rises. Shared by the 3D range and the HTML labels beside it; kept
 * apart from the scene so the page can read it without loading three.
 *
 * On a tall screen the words take the top half, so the range packs in below.
 */
const WIDE = { rows: [-0.04, -0.17, -0.29, -0.4, -0.5, -0.6], amp: 0.46 };
const TALL = { rows: [-0.17, -0.22, -0.27, -0.32, -0.37, -0.42], amp: 0.19 };
export const RIDGE_COUNT = 6;
export const rangeLayout = (aspect: number) => (aspect < 1 ? TALL : WIDE);
