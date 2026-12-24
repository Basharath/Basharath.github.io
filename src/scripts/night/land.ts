/** Sky, ground, grass, trees and fireflies. */
import * as THREE from 'three';
import { small } from './kit';

const LIGHTS = 6;

export const uniforms = {
  time: { value: 0 },
  zenith: { value: new THREE.Color() },
  middle: { value: new THREE.Color() },
  horizon: { value: new THREE.Color() },
  tip: { value: new THREE.Color() },
  root: { value: new THREE.Color() },
  moon: { value: 0.41 },
  pointer: { value: new THREE.Vector3(0, 0, -999) },
  lights: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector4()) },
  lightColors: { value: Array.from({ length: LIGHTS }, () => new THREE.Color(0, 0, 0)) },
};

const noise = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }`;

const glow = `
uniform vec4 lights[${LIGHTS}];
uniform vec3 lightColors[${LIGHTS}];
vec3 glow(vec3 at) { vec3 c = vec3(0.); for (int i = 0; i < ${LIGHTS}; i++) { vec3 v = lights[i].xyz - at; c += lightColors[i] * lights[i].w / (1. + dot(v, v) * 1.1); } return c; }`;

function createSky() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec3 direction; void main() { direction = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
varying vec3 direction;
uniform vec3 zenith, middle, horizon;
uniform float time, moon;
${noise}
float star(vec2 grid, float size, float spread) { vec2 id = floor(grid); vec2 at = fract(grid) - .5 - (vec2(hash(id + 3.), hash(id + 9.)) - .5) * spread; return smoothstep(size, 0., length(at)); }
void main() {
  vec3 n = normalize(direction);
  float y = max(n.y, 0.);
  vec3 c = mix(horizon, middle, smoothstep(0., .17, y));
  c = mix(c, zenith, smoothstep(.1, .56, y));
  float turn = atan(n.x, -n.z);

  float cloud = fbm(vec2(turn * 2.2, y * 14.4) + vec2(time * .006, 0.));
  float band = smoothstep(.02, .12, y) * (1. - smoothstep(.2, .5, y));
  c = mix(c, mix(horizon, zenith, .35), smoothstep(.5, .78, cloud) * band * .62);

  vec2 big = vec2(turn, n.y) * 90.;
  float r = hash(floor(big));
  c += vec3(1., .96, .86) * star(big, .09 * fract(r * 17.) + .03, .7) * step(.86, r) * (.65 + .35 * sin(time * (1. + r * 3.) + r * 40.)) * smoothstep(.04, .25, y);

  // The Milky Way: a soft, dusty band with finer stars in it.
  vec3 axis = normalize(vec3(.55, .62, .35));
  float way = exp(-pow(dot(n, axis) * 5.2, 2.));
  float dust = fbm(n.xy * 7. + n.z * 4.);
  c += vec3(.62, .72, .66) * way * smoothstep(.2, .95, dust) * .13 * smoothstep(.03, .3, y);
  vec2 fine = vec2(turn, n.y) * 210.;
  c += vec3(.9, .95, .88) * star(fine, .2, .6) * step(.965 - way * .14 * dust, hash(floor(fine) + 5.)) * (.18 + way * .5) * smoothstep(.04, .3, y);

  vec3 at = normalize(vec3(.56, moon, -1.));
  float away = acos(clamp(dot(n, at), -1., 1.));
  float bite = acos(clamp(dot(n, normalize(at + vec3(-.021, .012, 0.))), -1., 1.));
  c += vec3(.9, .95, .86) * exp(-away * 9.) * .17;
  c = mix(c, vec3(1., .97, .87), smoothstep(.0335, .0318, away) * smoothstep(.029, .034, bite));
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 64, 48), material);
  sky.renderOrder = -2;
  return sky;
}

const createGround = () =>
  new THREE.Mesh(
    new THREE.PlaneGeometry(400, 260).rotateX(-Math.PI / 2).translate(0, 0, -80),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 world; void main() { world = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: `
varying vec3 world;
uniform vec3 root, horizon, tip;
${glow}
void main() {
  float far = smoothstep(8., 75., distance(world, cameraPosition));
  gl_FragColor = vec4(mix(root * .8 + glow(world) * .25, mix(tip * .55, horizon, .35), far), 1.);
  #include <colorspace_fragment>
}`,
    }),
  );

/** One blade, drawn many thousand times. Blades wrap round the camera, so the field never ends. */
function createGrass() {
  const count = small ? 48_000 : 135_000;
  const blade = new THREE.InstancedBufferGeometry();
  const corners: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= 4; i++) {
    const y = i / 4;
    const width = (1 - y * y) * 0.5;
    corners.push(-width, y, 0, width, y, 0);
    if (i < 4) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const places = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) places.set([(Math.random() + Math.random() - 1) * 30, 9 - Math.random() * 64, Math.random(), Math.random()], i * 4);
  blade.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  blade.setAttribute('place', new THREE.InstancedBufferAttribute(places, 4));
  blade.setIndex(faces);
  blade.instanceCount = count;

  const grass = new THREE.Mesh(
    blade,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms,
      vertexShader: `
attribute vec4 place;
uniform float time;
uniform vec3 pointer;
varying float up;
varying float shade;
varying vec3 world;
${noise}
void main() {
  up = position.y;
  shade = place.w;
  float bend = up * up;
  vec2 at = vec2(place.x, cameraPosition.z + 1.5 - mod(cameraPosition.z + 1.5 - place.y, 64.));
  float far = distance(at, cameraPosition.xz);
  float tall = mix(.28, .98, place.z * place.z) * mix(.55, 1.25, noise(at * .35));
  float turn = place.w * 6.283;
  vec3 p = vec3(at.x, 0., at.y) + vec3(cos(turn), 0., sin(turn)) * position.x * mix(.018, .05, smoothstep(4., 45., far));
  p.y = up * tall;
  float gust = noise(at * .16 + vec2(-time * .55, time * .2));
  float wind = (gust - .28) * .85 + sin(time * 2.1 + place.x * 1.7 + place.w * 6.) * .05;
  p.x += wind * bend * tall * .8 + (place.w - .5) * bend * .34;
  p.z += (place.z - .5) * bend * .3;
  vec2 from = at - pointer.xz;
  p.xz += normalize(from + .0001) * smoothstep(1.7, 0., length(from)) * bend * .75;
  p.y *= 1. - smoothstep(1.5, 0., length(from)) * .42;
  if (far < 1.1) p.y *= .15;
  world = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`,
      fragmentShader: `
varying float up;
varying float shade;
varying vec3 world;
uniform vec3 tip, root, horizon;
${glow}
void main() {
  vec3 c = mix(root, tip * (.62 + .6 * shade), up * up) + glow(world) * (.25 + up);
  gl_FragColor = vec4(mix(c, mix(tip * .55, horizon, .35), smoothstep(8., 62., distance(world, cameraPosition))), 1.);
  #include <colorspace_fragment>
}`,
    }),
  );
  grass.frustumCulled = false;
  return grass;
}

function createTrees() {
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = 512;
  const context = canvas.getContext('2d')!;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const leaf = (x: number, y: number, width: number, height: number) => {
    context.beginPath();
    context.ellipse(x, y, width, height, 0, 0, 7);
    context.fill();
  };
  context.fillStyle = context.strokeStyle = '#fff';
  context.lineCap = 'round';
  for (let i = 0; i < 700; i++) leaf(random() * 4096, 508, 10 + random() * 46, 6 + random() * 24);
  for (const [x, size] of [[330, 1.05], [760, 0.5], [1180, 0.72], [1530, 0.4], [2580, 0.5], [2960, 1.15], [3240, 0.55], [3730, 0.85]]) {
    const base = 506;
    const tall = 270 * size;
    const branch = (fromX: number, fromY: number, toX: number, toY: number, width: number) => {
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(fromX, fromY);
      context.quadraticCurveTo((fromX + toX) / 2 + 6 * size, (fromY + toY) / 2 + 18 * size, toX, toY);
      context.stroke();
    };
    branch(x, base, x + 10 * size, base - tall * 0.55, 13 * size);
    for (let k = 0; k < 7; k++) branch(x + 8 * size, base - tall * (0.4 + 0.02 * k), x + (k - 3) * 30 * size, base - tall * 0.84, 4.5 * size);
    for (let k = 0; k < 150; k++) {
      const a = random() + random() - 1;
      leaf(x + a * 120 * size, base - tall * (0.92 - 0.22 * a * a) + (random() - 0.5) * 150 * (1.05 - a * a) * size, (10 + random() * 20) * size, (9 + random() * 16) * size);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 8;
  const trees = new THREE.Mesh(new THREE.PlaneGeometry(190, 21), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  trees.position.set(0, 9.6, -112);
  trees.renderOrder = -1;
  return trees;
}

/** Most fly free; the first few live in the jar, `s` above 1 marks those. */
function createFireflies(jar: THREE.Vector3) {
  const count = 420;
  const caught = 90;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const spread = (size: number) => (Math.random() - 0.5) * size;
  for (let i = 0; i < count; i++) {
    const inside = i < caught;
    positions.set(inside ? [jar.x + spread(1.4), 0.45 + Math.random() * 1.5, jar.z + spread(1.3)] : [spread(26), 0.4 + Math.random() * 2.4, 6 - Math.random() * 96], i * 3);
    seeds[i] = Math.random() + (inside ? 1 : 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: uniforms.time, pixel: { value: 1 }, jar: { value: 0 } },
    vertexShader: `
attribute float seed;
uniform float time, pixel, jar;
varying float alpha;
void main() {
  float inside = step(1., seed);
  vec3 p = position + vec3(sin(time * .5 + seed * 50.), sin(time * .8 + seed * 90.) * .5, cos(time * .4 + seed * 70.)) * .7 * mix(1., .18, inside);
  alpha = pow(.5 + .5 * sin(time * (1. + fract(seed * 7.)) + seed * 100.), 2.) * mix(1., jar, inside);
  vec4 view = viewMatrix * vec4(p, 1.);
  gl_PointSize = min(pixel * 110. / -view.z, pixel * 34.) * mix(1.25, 2.3, inside);
  gl_Position = projectionMatrix * view;
}`,
    fragmentShader: `
varying float alpha;
void main() {
  float d = length(gl_PointCoord - .5);
  float c = (smoothstep(.09, .03, d) + smoothstep(.5, 0., d) * .3) * alpha;
  gl_FragColor = vec4(vec3(1., .78, .33) * c, c);
}`,
  });
  const flies = new THREE.Points(geometry, material);
  flies.frustumCulled = false;
  flies.renderOrder = 6;
  return flies;
}

const night = { zenith: '#04090a', middle: '#0a1516', horizon: '#1f3a36', tip: '#2c443a', root: '#030605' };
const late = { zenith: '#050808', middle: '#0d1514', horizon: '#2c3a33', tip: '#33443a', root: '#040605' };

export function createLand(scene: THREE.Scene, jar: THREE.Vector3) {
  const sky = createSky();
  const trees = createTrees();
  const flies = createFireflies(jar);
  scene.add(sky, createGround(), createGrass(), trees, flies);
  const to = new THREE.Color();

  return {
    flies: flies.material.uniforms,
    update(camera: THREE.Camera, along: number) {
      for (const key of Object.keys(night) as (keyof typeof night)[]) uniforms[key].value.set(night[key]).lerp(to.set(late[key]), along);
      trees.material.color.copy(uniforms.root.value).lerp(uniforms.horizon.value, 0.16);
      sky.position.copy(camera.position);
      trees.position.z = -112 + Math.min(0, camera.position.z) * 0.92;
    },
  };
}
