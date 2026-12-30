import { clamp } from "./util";
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
interface Elements {
  cv: HTMLCanvasElement;
  scrub: HTMLInputElement;
  rtt: HTMLInputElement;
  txt: HTMLInputElement;
  cut: HTMLButtonElement;
  prof: SVGSVGElement;
  sTra: SVGSVGElement;
  sNet: SVGSVGElement;
  sLin: SVGSVGElement;
  sPhy: SVGSVGElement;
  pi: SVGPathElement;
  np: SVGGElement;
}
export function $<Id extends keyof Elements>(id: Id): Elements[Id];
export function $(id: string): HTMLElement;
export function $(id: string): Element {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el;
}
export function loop(el: Element, fn: (dt: number) => void) {
  let on = false,
    last = 0;
  function frame(now: number) {
    if (!on) return;
    fn(clamp((now - last) / 1000, 0, 0.05));
    last = now;
    requestAnimationFrame(frame);
  }
  const seen = new IntersectionObserver((entries) => {
    const visible = entries.at(-1)?.isIntersecting;
    if (visible && !on) {
      on = true;
      last = performance.now();
      requestAnimationFrame(frame);
    } else if (!visible) on = false;
  });
  seen.observe(el);
}
export function sized(el: Element, fn: (width: number) => void) {
  new ResizeObserver(() => fn(el.clientWidth)).observe(el);
  fn(el.clientWidth);
}
export function box(el: SVGSVGElement, w: number, h: number) {
  el.setAttribute("viewBox", `0 0 ${w} ${h}`);
  el.style.height = `${h}px`;
}
