/** Small helpers for building things out of canvases and planes. */
import * as THREE from 'three';

export type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void;

export const SANS = "'Geist Variable', system-ui";
export const small = innerWidth < 800;

export const loadImage = async (url: string) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};

export const texture = (url: string) => {
  const map = new THREE.TextureLoader().load(url);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};

/** A texture painted on a canvas. `width` and `height` are in scene units, `scale` is pixels per unit. */
export function painted(width: number, height: number, scale: number, paint: Paint) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  paint(canvas.getContext('2d')!, canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export type Flat = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

export const flat = (map: THREE.Texture, width: number, height: number, options: THREE.MeshBasicMaterialParameters = {}): Flat =>
  new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, ...options }));

const soft = painted(1, 1, 256, (context, size) => {
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(0.35, 'rgb(255 255 255 / 0.32)');
  gradient.addColorStop(1, 'rgb(255 255 255 / 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
});

/** The light around something that is switched on. */
export function halo(color: string, size: number, opacity: number) {
  const mesh = flat(soft, size, size, { color, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  mesh.renderOrder = -0.5;
  return mesh;
}

export function roundedShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const x = width / 2;
  const y = height / 2;
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0);
  shape.lineTo(x, y - radius);
  shape.absarc(x - radius, y - radius, radius, 0, Math.PI / 2);
  shape.lineTo(-x + radius, y);
  shape.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI);
  shape.lineTo(-x, -y + radius);
  shape.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5);
  return shape;
}

/** Fills a rounded box on a canvas. */
export function box(context: CanvasRenderingContext2D, color: string, x: number, y: number, width: number, height: number, radius: number) {
  context.fillStyle = color;
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fill();
}

export const basic = (color: string, options: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color, ...options });

/** Where the walk is, handed to everything that moves. */
export interface Moment {
  /** Seconds since the page opened; stands still when reduced motion is asked for. */
  time: number;
  /** 0 at the start, then 1 per stop. */
  progress: number;
  /** Smoothed pointer, -1 to 1. */
  pointerX: number;
}

export interface Thing {
  group: THREE.Group;
  update(moment: Moment): void;
}
