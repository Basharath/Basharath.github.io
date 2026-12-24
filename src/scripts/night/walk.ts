/** The walk itself: scrolling moves the camera from one light to the next. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { small, type Thing } from './kit';
import { createLand, uniforms } from './land';
import { createBookmarks, createCarousel, createJar, createPage, createPiece, createSheets } from './things';

const { lerp, smoothstep, smootherstep } = THREE.MathUtils;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where the camera stands and looks at each stop. */
const stops = [
  { z: 7.5, y: 1.75, lookY: 5.1, lookZ: -14 },
  { z: -3.9, y: 1.65, lookY: 1.95, lookZ: -9 },
  { z: -18.7, y: 1.75, lookY: 1.95, lookZ: -24.5 },
  { z: -34.1, y: 1.9, lookY: 1.95, lookZ: -40 },
  { z: -49.8, y: 1.75, lookY: 1.95, lookZ: -55.5 },
  { z: -66.2, y: 1.5, lookY: 1.75, lookZ: -71 },
  { z: -78, y: 2.1, lookY: 9, lookZ: -112 },
];
const LAST = stops.length - 1;

interface Spot {
  at: [number, number, number];
  scale: number;
  smallScale: number;
  /** Sideways position and scale in the opening view, where the first four can be seen far away. */
  far?: { x: number; smallX: number; scale: number };
  light: { x: number; y: number; z: number; color: string; strength: number };
}

const spots: Spot[] = [
  { at: [1.75, 0, -9], scale: 0.88, smallScale: 0.64, far: { x: 1.5, smallX: -1.35, scale: 0.8 }, light: { x: 2.4, y: 1.7, z: -8, color: '#e6ece2', strength: 3.4 } },
  { at: [-1.8, -0.1, -24.5], scale: 0.92, smallScale: 0.78, far: { x: 12, smallX: 3.7, scale: 1.25 }, light: { x: -1.6, y: 1.9, z: -23.2, color: '#ffb060', strength: 3.6 } },
  { at: [1.8, 0, -40], scale: 0.84, smallScale: 0.8, far: { x: 28.5, smallX: 11.2, scale: 1.7 }, light: { x: 1.8, y: 1.3, z: -38.4, color: '#c4ea3e', strength: 3.4 } },
  { at: [-1.72, 0, -56], scale: 0.98, smallScale: 0.64, far: { x: 29.5, smallX: 9.8, scale: 1.7 }, light: { x: -1.9, y: 1.7, z: -54.2, color: '#ffc987', strength: 4.4 } },
  { at: [1.8, 0.12, -71], scale: 2.75, smallScale: 2.36, light: { x: 1.95, y: 1, z: -71, color: '#ff9d33', strength: 4.2 } },
  { at: [0, 0, -91], scale: 1, smallScale: 0.8, light: { x: 0, y: 1, z: -90.4, color: '#ff9d33', strength: 4.4 } },
];

export async function startWalk(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  await Promise.all([document.fonts.load("600 40px 'Geist Variable'"), document.fonts.load("700 40px 'Geist Variable'")]);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 400);
  const environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  const moonlight = new THREE.DirectionalLight('#dfe9df', 1.6);
  moonlight.position.set(4, 6, 5);
  scene.add(moonlight);

  const jarX = small ? 0.25 : spots[4].at[0];
  const land = createLand(scene, new THREE.Vector3(jarX, 0, spots[4].at[2]));
  const things: Thing[] = await Promise.all([createSheets(), createPage(), createBookmarks(environment), createCarousel(), createJar(), createPiece(environment)]);
  scene.add(...things.map(({ group }) => group));
  spots.forEach(({ light }, i) => uniforms.lightColors.value[i].set(light.color).multiplyScalar(0.55));

  const sections = [...document.querySelectorAll<HTMLElement>('[data-stop]')];
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-go]')];
  const distance = () => document.documentElement.scrollHeight - innerHeight;
  for (const button of buttons) {
    button.addEventListener('click', () => scrollTo({ top: (Number(button.dataset.go) / LAST) * distance(), behavior: calm ? 'auto' : 'smooth' }));
  }

  const resize = () => {
    const portrait = innerWidth < innerHeight;
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = portrait ? 62 : 46;
    camera.updateProjectionMatrix();
    land.flies.pixel.value = (renderer.getPixelRatio() * innerHeight) / 900;
  };
  addEventListener('resize', resize);
  resize();

  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
  addEventListener('pointermove', (event) => {
    pointer.x = (event.clientX / innerWidth) * 2 - 1;
    pointer.y = 1 - (event.clientY / innerHeight) * 2;
  });
  const ray = new THREE.Raycaster();
  const grassTop = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3);
  const hit = new THREE.Vector3();

  let progress = (scrollY / distance()) * LAST;
  let current = -1;

  /** Text for the stop you are at; the rest can't be focused or read out. */
  function showText() {
    sections.forEach((section, i) => {
      const away = progress - i;
      section.style.opacity = String(Math.min(1, Math.max(0, 1.15 - Math.abs(away) * (i ? 2.7 : 3.2)) * 1.4));
      section.style.transform = calm ? '' : `translateY(${-away * 110}px)`;
    });
    const nearest = Math.round(progress);
    if (nearest === current) return;
    current = nearest;
    sections.forEach((section, i) => (section.inert = i !== nearest));
    for (const button of buttons) {
      if (Number(button.dataset.go) !== nearest) {
        button.removeAttribute('aria-current');
        continue;
      }
      button.setAttribute('aria-current', 'step');
      // On phones the list is wider than the screen: keep the current name in view.
      button.parentElement!.scrollTo({ left: button.offsetLeft - innerWidth / 3, behavior: calm ? 'auto' : 'smooth' });
    }
  }

  function moveCamera() {
    const from = Math.min(LAST - 1, Math.floor(progress));
    const k = smootherstep(progress - from, 0.14, 0.86);
    const at = (key: keyof (typeof stops)[number]) => lerp(stops[from][key], stops[from + 1][key], k);
    // On phones the text is above the object, so the camera steps back and looks higher.
    const lift = small && progress > 0.5 && progress < 5.5 ? 1.25 : 0;
    camera.position.set(pointer.smoothX * 0.28, at('y') + pointer.smoothY * 0.1, at('z') + (small ? 2.2 : 0));
    camera.lookAt(pointer.smoothX * 0.2, at('lookY') + lift, at('lookZ'));
  }

  function placeThings(time: number) {
    const opening = 1 - smootherstep(progress, 0.12, 0.62);
    things.forEach(({ group, update }, i) => {
      const { at, scale, smallScale, far, light } = spots[i];
      const stop = i + 1;
      const near = i ? smootherstep(progress, stop - 0.85, stop - 0.3) : 1;
      const past = 1 - smoothstep(progress, stop + 0.55, stop + 0.95);
      const shown = far ? Math.max(opening, near) : near;
      const isFar = far && i > 0 && opening > near;
      const restX = small ? 0.25 * Math.sign(at[0]) : at[0];
      const farX = far ? (small ? far.smallX : far.x) : restX;
      const x = isFar ? farX : i ? restX : lerp(restX, farX, opening);
      const size = small ? smallScale : scale;
      group.visible = shown > 0.002 && past > 0;
      group.position.set(x, at[1] - (1 - shown) * 4.6, at[2]);
      group.scale.setScalar(far && (isFar || !i) ? lerp(size, far.scale * (small ? 0.62 : 1), isFar ? 1 : opening) : size);
      uniforms.lights.value[i].set(isFar || small ? x : light.x, light.y, light.z, light.strength * shown * past * (1 + 0.04 * Math.sin(time * 2 + i)));
      if (group.visible) update({ time, progress, pointerX: pointer.smoothX });
    });
  }

  function render(time: number) {
    uniforms.time.value = time;
    uniforms.moon.value = 0.41 + 0.2 * smoothstep(progress, 0, 1) + 0.25 * smoothstep(progress, 5, 6);
    land.flies.jar.value = smoothstep(progress, 4.5, 4.95);
    moveCamera();
    land.update(camera, progress / LAST);
    placeThings(time);
    ray.setFromCamera(new THREE.Vector2(pointer.x, Math.min(pointer.y, -0.05)), camera);
    if (ray.ray.intersectPlane(grassTop, hit) && hit.distanceTo(camera.position) < 26) uniforms.pointer.value.lerp(hit, 0.2);
    showText();
    renderer.render(scene, camera);
  }

  if (calm) {
    // Nothing moves by itself: the picture changes only when you scroll or resize.
    const still = () => {
      progress = (scrollY / distance()) * LAST;
      render(6);
    };
    let queued = false;
    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        still();
      });
    };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    THREE.DefaultLoadingManager.onLoad = queue;
    still();
    return;
  }

  const start = performance.now();
  let last = start;
  const frame = (now: number) => {
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    progress += ((scrollY / distance()) * LAST - progress) * (1 - Math.exp(-delta * 5));
    pointer.smoothX += (pointer.x - pointer.smoothX) * 0.04;
    pointer.smoothY += (pointer.y - pointer.smoothY) * 0.04;
    render((now - start) / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
