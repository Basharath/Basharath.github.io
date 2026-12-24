export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const observer = new IntersectionObserver(
  (entries) => entries.forEach(({ target, isIntersecting }) => target.classList.toggle('live', isIntersecting)),
  { threshold: 0.15 },
);

/** Finds a product's scene and keeps its `live` class in step with whether it can be seen. */
export function stage(id: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-stage="${id}"]`)!;
  observer.observe(element);
  return element;
}

/** Repeats `play` for as long as the scene is on screen. Never runs when reduced motion is asked for. */
export async function loop(element: HTMLElement, play: () => Promise<void>) {
  if (calm) return;
  for (;;) {
    while (!element.classList.contains('live') || document.hidden) await wait(300);
    await play();
  }
}

/** Draws on every frame while the canvas is on screen; once when reduced motion is asked for. */
export function animate(canvas: HTMLCanvasElement, draw: (seconds: number) => void) {
  if (calm) {
    draw(9);
    return;
  }
  let visible = false;
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas);
  const start = performance.now();
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (visible) draw((now - start) / 1000);
  };
  requestAnimationFrame(frame);
}
