/**
 * Stand-in layout for the elements the script measures. jsdom has no layout, so the harness
 * supplies boxes that follow the page's CSS closely enough to land in each regime the script
 * branches on (PRD "Page oracle"). Both pages get identical boxes, so exactness to a real
 * browser doesn't matter; consistency within a regime does.
 */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Layout {
  width: number;
  height: number;
  boxes: Record<string, Box>;
}

/**
 * The four regimes: `innerWidth > 860` moves the hero square to the right column; element
 * widths `< 700` switch the route line and every demo to their narrow drawing; `< 520`
 * shortens the route labels.
 */
export const REGIMES = {
  desktop: 1280, // >860, every element >=700
  mid: 820, // <=860 viewport, #prof >=700
  tablet: 640, // #prof in 520..699
  phone: 390, // #prof <520
} as const;
export type Regime = keyof typeof REGIMES;

export function layout(width: number, height = 900): Layout {
  // --m: max(16px, 4vw, (100vw - 1440px) / 2)
  const m = Math.max(16, width * 0.04, (width - 1440) / 2);
  const inner = width - 2 * m;
  const boxes: Record<string, Box> = {};
  let heroH: number;
  if (width > 860) {
    heroH = Math.min(height, 1000);
    const s = Math.max(300, Math.min(width * 0.45, height * 0.62, 640));
    boxes.sq = { left: width - m - s, top: (heroH - s) / 2, width: s, height: s };
    boxes.prof = { left: m, top: heroH - 180, width: inner, height: 150 };
  } else {
    // width: 100%; max-width: min(560px, 56svh); min-width: 300px (min-width wins).
    const s = Math.max(300, Math.min(inner, 560, height * 0.56));
    boxes.sq = { left: (width - s) / 2, top: 140, width: s, height: s };
    boxes.prof = { left: m, top: 160 + s, width: inner, height: 140 };
    heroH = 160 + s + 140 + 360;
  }
  boxes.hero = { left: 0, top: 0, width, height: heroH };
  // Every demo spans the section's content box.
  for (const id of ["bars", "sTra", "sNet", "sLin", "sPhy"])
    boxes[id] = { left: m, top: 0, width: inner, height: 0 };
  return { width, height, boxes };
}
