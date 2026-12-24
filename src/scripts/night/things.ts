/** The products, each one standing in the field as an object. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import mascotUrl from '../../assets/volt-mascot.svg?url';
import phoneUrl from '../../assets/night/phone-lock.webp?url';
import { basic, box, flat, halo, loadImage, painted, roundedShape, SANS, small, texture, type Flat, type Thing } from './kit';
import { uniforms } from './land';

const icons = import.meta.glob<string>('../../assets/icons/*.webp', { eager: true, query: '?url', import: 'default' });
const presets = import.meta.glob<string>('../../assets/presets/*.webp', { eager: true, query: '?url', import: 'default' });
const icon = (name: string) => icons[`../../assets/icons/${name}.webp`];

const { smoothstep, smootherstep } = THREE.MathUtils;

/** SinceWhen: the sheets are on the line, and the phone noticed. */
export async function createSheets(): Promise<Thing> {
  const group = new THREE.Group();

  const cloth = (first: string, second: string, stripes: number) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 2.75, 70, 60).translate(0, -1.375, 0),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { time: uniforms.time, first: { value: new THREE.Color(first) }, second: { value: new THREE.Color(second) }, stripes: { value: stripes } },
        vertexShader: `
uniform float time, stripes;
varying vec2 at;
varying vec3 view;
varying float drop;
void main() {
  at = uv;
  drop = 1. - uv.y;
  vec3 p = position;
  float t = time * 1.25 + stripes * 2.;
  float fold = sin(p.x * 9. + stripes * 4.) * .5 + sin(p.x * 17. + 1.) * .22;
  float gust = sin(t + p.x * 1.3 - drop * 2.2) + .5 * sin(t * 1.7 + p.x * 2.4 - drop * 4.);
  p.z += fold * .055 * (1. - drop * .45) + drop * drop * (.34 * gust + .3) + drop * .05 * sin(p.x * 6. - t * 2.);
  p.y += drop * drop * .13 * gust - .05 * sin(uv.x * 3.1416);
  p.x += drop * .05 * sin(t * .8 + drop * 3.);
  vec4 m = modelViewMatrix * vec4(p, 1.);
  view = m.xyz;
  gl_Position = projectionMatrix * m;
}`,
        fragmentShader: `
uniform vec3 first, second;
uniform float stripes;
varying vec2 at;
varying vec3 view;
varying float drop;
void main() {
  vec3 n = normalize(cross(dFdx(view), dFdy(view)));
  float facing = abs(dot(n, normalize(vec3(.35, .3, .9))));
  float side = dot(n, normalize(vec3(.95, .25, .2)));
  vec3 c = mix(first, second, stripes * step(.5, fract(at.x * 7.)));
  float hem = step(.965, drop) * .09 + step(.985, abs(at.x - .5) * 2.) * .05;
  c *= (.2 + .78 * pow(facing, 2.4) + side * .2) * (1. - hem);
  c += vec3(.1, .13, .12) * (1. - facing);
  gl_FragColor = vec4(c * mix(1., .72, drop * drop), 1.);
  #include <colorspace_fragment>
}`,
      }),
    );

  const ropeHeight = (x: number) => 3.98 - 0.2 * (1 - ((x - 0.1) / 4.2) ** 2);
  const rope = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(-2.2 + i * 0.62, ropeHeight(-2.2 + i * 0.62), -1.5)));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(rope, 60, 0.012, 6), basic('#8d9189')));
  for (const x of [-2.2, 4.62]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 4.3, 10), basic('#121816'));
    pole.position.set(x, 2.05, -1.5);
    group.add(pole);
  }
  for (const { x, sheet } of [
    { x: -0.72, sheet: cloth('#eef0e8', '#eef0e8', 0) },
    { x: 1.86, sheet: cloth('#e9ebe1', '#8fb0a4', 1) },
  ]) {
    sheet.position.set(x, ropeHeight(x) + 0.02, -1.5);
    group.add(sheet);
    for (const offset of [-1.02, 0, 1.02]) {
      const peg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.07), basic('#d9a765'));
      peg.position.set(x + offset, ropeHeight(x + offset) - 0.01, -1.48);
      group.add(peg);
    }
  }

  // The front is a photographic frame round a real screenshot; the body behind it gives it thickness.
  const phone = new THREE.Group();
  const width = 900 / 1840;
  const body = new THREE.ExtrudeGeometry(roundedShape(width * 0.948 - 0.008, 0.97, 0.079), { depth: 0.036, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 6, curveSegments: 32 });
  const front = flat(texture(phoneUrl), width, 1);
  front.position.z = 0.0015;
  front.renderOrder = 2;
  phone.add(new THREE.Mesh(body.translate(0, 0, -0.044), basic('#0b0c0c')), front);
  phone.scale.setScalar(3.05);
  phone.position.set(0.42, 1.5, 0);
  phone.rotation.set(-0.03, -0.26, 0.035);

  const appIcon = await loadImage(icon('sincewhen'));
  const nudge = flat(
    painted(2.6, 0.56, 620, (context, w, h) => {
      box(context, 'rgb(250 250 247 / 0.97)', 0, 0, w, h, h * 0.3);
      context.drawImage(appIcon, h * 0.18, h * 0.19, h * 0.62, h * 0.62);
      context.fillStyle = '#14181a';
      context.font = `700 ${h * 0.225}px ${SANS}`;
      context.fillText('🛏️ Fresh sheets', h * 0.98, h * 0.42);
      context.fillStyle = '#3f4644';
      context.font = `480 ${h * 0.185}px ${SANS}`;
      context.fillText('Just a heads up, this is expected today.', h * 0.98, h * 0.72);
    }),
    2.6,
    0.56,
    { depthTest: false },
  );
  nudge.renderOrder = 5;
  nudge.position.set(-0.12, 1.42, 0.55);
  nudge.rotation.set(0, -0.12, 0.02);
  group.add(phone, nudge);

  return {
    group,
    update({ time, pointerX }) {
      phone.rotation.y = -0.26 + pointerX * 0.14;
      nudge.position.set(-0.12 + pointerX * 0.05, 1.42 + Math.sin(time * 1.3) * 0.035, 0.55);
    },
  };
}

/** Copy Text Easily: sentences leave the page like sky lanterns. */
export function createPage(): Thing {
  const group = new THREE.Group();
  const sheet = flat(
    painted(1.2, 1.55, 760, (context, w, h) => {
      box(context, '#e9ebe4', 0, 0, w, h, 34);
      context.fillStyle = '#161c19';
      context.font = `700 58px ${SANS}`;
      context.fillText('How to brew better coffee', 56, 118);
      const lines = [[180, 0.88], [226, 0.8], [272, 0.5], [590, 0.86], [636, 0.88], [682, 0.62], [774, 0.84], [820, 0.88], [866, 0.8], [912, 0.4]];
      for (const [y, k] of lines) box(context, '#bcc2b8', 56, y, (w - 112) * k, 15, 8);
      box(context, '#d6dacf', 40, 342, w - 80, 190, 22);
    }),
    2.75,
    3.55,
  );
  sheet.position.y = 1.72;

  const strip = flat(
    painted(1.2, 0.3, 760, (context, w, h) => {
      box(context, '#ffb14e', 0, 0, w, h, 30);
      context.fillStyle = '#1c0f04';
      context.font = `650 54px ${SANS}`;
      context.fillText('Grind the beans right before', 44, 102);
      context.fillText('you brew, not the night before.', 44, 174);
    }),
    2.75,
    0.6875,
  );
  strip.renderOrder = 3;

  const outline = new THREE.Shape([[0, 0], [0, -1], [0.24, -0.78], [0.4, -1.13], [0.56, -1.06], [0.41, -0.72], [0.72, -0.7]].map(([x, y]) => new THREE.Vector2(x, y)));
  const cursor = new THREE.Group();
  const fill = new THREE.Mesh(new THREE.ShapeGeometry(outline), basic('#fff'));
  const edge = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.02, bevelSize: 0.055, bevelThickness: 0.02, bevelSegments: 4 }), basic('#0d1110'));
  fill.position.z = 0.005;
  edge.position.z = -0.06;
  cursor.add(edge, fill);
  cursor.scale.setScalar(0.5);
  group.add(sheet, strip, cursor);

  const sentences = ['Read it out loud before you send it.', 'The best tool is the one you forget you’re using.', 'Salt the water until it tastes like the sea.', 'Leave it better than you found it.', 'Nobody regrets a backup.', 'Start before you feel ready.', 'Measure twice, cut once.', 'Good notes are a gift to later you.', 'Water the plants in the morning.', 'The second draft is where it gets good.', 'Ask the obvious question.', 'Take the slow road once in a while.'];
  const lanterns = sentences.map((sentence, i) => {
    const card = flat(
      painted(2.5, 0.36, 400, (context, w, h) => {
        context.font = `600 ${h * 0.35}px ${SANS}`;
        const wide = Math.min(w, context.measureText(sentence).width + h * 0.8);
        box(context, ['#f3ead6', '#ffcf8a', '#f7e3bd'][i % 3], (w - wide) / 2, 0, wide, h, h * 0.26);
        context.fillStyle = '#22160a';
        context.textAlign = 'center';
        context.fillText(sentence, w / 2, h * 0.63);
      }),
      2.5,
      0.36,
      { depthWrite: false, side: THREE.DoubleSide },
    );
    const light = halo('#ffab4d', 2.1, 0);
    light.scale.y = 0.5;
    light.position.z = -0.02;
    const lantern = new THREE.Group();
    lantern.add(light, card);
    group.add(lantern);
    return { lantern, card, light };
  });

  return {
    group,
    update({ time, progress, pointerX }) {
      const lift = smootherstep(progress, 1.6, 2);
      group.rotation.y = 0.2 + pointerX * 0.1;
      strip.position.set(0.1 * lift, 2.22 + 0.1 * lift + Math.sin(time * 1.1) * 0.03 * lift, 0.02 + 0.5 * lift);
      strip.rotation.z = 0.045 * lift;
      const click = (time * 1.1) % 3.2;
      cursor.position.set(0.95 + pointerX * 0.06, 2.12 - (click < 0.3 ? 0.06 * Math.sin((click / 0.3) * Math.PI) : 0), 0.85);
      cursor.visible = lift > 0.5;
      lanterns.forEach(({ lantern, card, light }, i) => {
        const flown = (time * 0.035 + i / lanterns.length) % 1;
        const column = ((i * 5) % 7) - 3;
        lantern.position.set(-0.1 + Math.sin(flown * 5 + i * 2.1) * (0.35 + flown * 2.6) + column * flown * 1.15 + flown * 0.8, 1.6 + flown * 8.2, 0.25 - flown * flown * 17);
        lantern.rotation.set(-0.12 * flown, Math.sin(time * 0.4 + i) * 0.3 * flown, Math.sin(time * 0.7 + i * 1.7) * 0.07);
        // On phones the text sits right above, so they fade out sooner.
        const alpha = smoothstep(flown, 0.03, 0.12) * (1 - smoothstep(flown, small ? 0.3 : 0.86, small ? 0.42 : 1)) * lift;
        card.material.opacity = alpha;
        light.material.opacity = alpha * 0.24;
        lantern.visible = alpha > 0.01;
      });
    },
  };
}

function keycap(label: string, color: string, ink: string, environment: THREE.Texture) {
  const geometry = new RoundedBoxGeometry(1, 0.72, 1, 8, 0.13);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    const taper = 1 - (y + 0.36) * 0.24;
    const x = points.getX(i) * taper;
    const z = points.getZ(i) * taper - (y + 0.36) * 0.04;
    const dish = y > 0.2 ? Math.max(0, 0.07 - (x * x + z * z) * 0.32) : 0;
    points.setXYZ(i, x, y - dish, z);
  }
  geometry.computeVertexNormals();
  const cap = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, envMap: environment, envMapIntensity: 0.55 }));
  const letter = flat(
    painted(1, 1, 512, (context, size) => {
      context.fillStyle = ink;
      context.font = `600 ${size * 0.66}px system-ui`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(label, size / 2, size * 0.53);
    }),
    0.62,
    0.62,
  );
  letter.rotation.x = -Math.PI / 2;
  letter.position.set(0, 0.364, -0.03);
  const key = new THREE.Group();
  key.add(cap, letter);
  return key;
}

/** Voltmark: a sky full of lost bookmarks, and the one that was found. */
export async function createBookmarks(environment: THREE.Texture): Promise<Thing> {
  const group = new THREE.Group();
  const keys = [
    keycap('⌘', '#2a302a', '#f5f7ec', environment),
    keycap('⇧', '#2a302a', '#f5f7ec', environment),
    keycap('K', '#c9f03c', '#12170a', environment),
  ];
  keys.forEach((key, i) => {
    key.position.set((i - 1) * 1.06, 0.95, 0.55);
    key.rotation.x = 0.82;
    key.scale.setScalar(0.92);
  });

  const results = [
    ['🍌', 'The only banana bread you need', 'Recipes'],
    ['🍫', 'Banana bread, but with chocolate', 'Read later'],
    ['🥄', 'Why your banana bread is dry', 'Recipes'],
  ];
  const panel = flat(
    painted(3.15, 1.973, 420, (context, w, h) => {
      const k = h / 1.973;
      const query = 'bannana bred';
      box(context, '#fff', 0, 0, w, h, 0.13 * k);
      context.strokeStyle = '#7a8068';
      context.lineWidth = 0.022 * k;
      context.lineCap = 'round';
      context.beginPath();
      context.arc(0.21 * k, 0.235 * k, 0.068 * k, 0, 7);
      context.moveTo(0.262 * k, 0.287 * k);
      context.lineTo(0.31 * k, 0.335 * k);
      context.stroke();
      context.fillStyle = '#14190a';
      context.font = `500 ${0.2 * k}px ${SANS}`;
      context.fillText(query, 0.42 * k, 0.315 * k);
      context.fillRect(0.45 * k + context.measureText(query).width, 0.14 * k, 0.014 * k, 0.23 * k);
      context.fillStyle = '#e6e9dd';
      context.fillRect(0, 0.47 * k, w, 0.008 * k);
      box(context, '#ecfbbd', 0.06 * k, 0.53 * k, w - 0.12 * k, 0.45 * k, 0.08 * k);
      results.forEach(([emoji, title, folder], i) => {
        const y = (0.755 + i * 0.46) * k;
        context.fillStyle = '#14190a';
        context.font = `${0.21 * k}px system-ui`;
        context.fillText(emoji, 0.14 * k, y + 0.07 * k);
        context.font = `640 ${0.137 * k}px ${SANS}`;
        context.fillText(title, 0.48 * k, y - 0.01 * k);
        context.fillStyle = '#666c59';
        context.font = `500 ${0.108 * k}px ${SANS}`;
        context.fillText(folder, 0.48 * k, y + 0.135 * k);
      });
    }),
    3.15,
    1.973,
  );
  panel.position.set(0, 2.62, -0.1);

  const drawing = await loadImage(mascotUrl);
  const mascot = flat(painted(270 / 260, 1, 700, (context, w, h) => context.drawImage(drawing, 0, 0, w, h)), 1.5, 1.445);
  mascot.position.set(1, 3.98, -0.16);

  const ribbon = new THREE.Shape([[-0.5, 0.75], [0.5, 0.75], [0.5, -0.75], [0, -0.36], [-0.5, -0.75]].map(([x, y]) => new THREE.Vector2(x, y)));
  const count = small ? 120 : 230;
  const swarm = new THREE.InstancedMesh(
    new THREE.ExtrudeGeometry(ribbon, { depth: 0.05, bevelSize: 0.05, bevelThickness: 0.03, bevelSegments: 2 }),
    new THREE.MeshStandardMaterial({ roughness: 0.6, envMap: environment, envMapIntensity: 0.38 }),
    count,
  );
  swarm.frustumCulled = false;
  const colors = ['#33403a', '#46534b', '#28332f', '#5d6a5e', '#7a5a34', '#39514b'];
  const lost = Array.from({ length: count }, (_, i) => {
    swarm.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    const x = (Math.random() - 0.5) * 20;
    // The text is on the left, so bookmarks there stay high and far away.
    const left = x < -1.4;
    return {
      x,
      y: left ? 5 + Math.random() * 5 : 0.8 + Math.random() * 8,
      z: left ? -6 - Math.random() * 9 : -2.2 - Math.random() * 13,
      size: 0.16 + Math.random() * 0.26,
      phase: Math.random() * 6.3,
      speed: 0.12 + Math.random() * 0.3,
    };
  });
  const place = new THREE.Object3D();
  group.add(...keys, panel, mascot, swarm);

  return {
    group,
    update({ time, pointerX }) {
      group.rotation.y = -0.2 + pointerX * 0.12;
      keys.forEach((key, i) => {
        const press = (time * 1.1 + 3 - i * 0.13) % 3;
        key.position.y = 0.95 - (press < 0.42 ? 0.13 * Math.sin((press / 0.42) * Math.PI) : 0);
      });
      mascot.rotation.z = Math.sin(time * 1.6) * 0.05;
      mascot.position.y = 3.98 + Math.abs(Math.sin(time * 1.6)) * 0.05;
      lost.forEach(({ x, y, z, size, phase, speed }, i) => {
        const swing = time * speed + phase;
        place.position.set(x + Math.sin(swing) * 0.3, y + Math.cos(swing * 0.8) * 0.25, z);
        place.rotation.set(0.2 * Math.sin(swing), phase + swing * 0.5, 0.25 * Math.sin(phase + swing * 0.4));
        place.scale.setScalar(size * (1 + Math.max(0, -z - 5) * 0.05));
        place.updateMatrix();
        swarm.setMatrixAt(i, place.matrix);
      });
      swarm.instanceMatrix.needsUpdate = true;
    },
  };
}

/** AppScreenPro: a carousel of real presets. */
export function createCarousel(): Thing {
  const group = new THREE.Group();
  const ring = new THREE.Group();
  ring.position.z = -0.55;
  const names = ['forest-split-2', 'velocity-sport-1', 'highlighter-notes-1', 'tide-split-2', 'acid-lime-2', 'wander-route-1', 'ledger-mono-2', 'playground-pop-1', 'editorial-serif-1', 'sunbeam-sparkle-1'];
  const width = 1.02;
  const height = (width * 1864) / 860;
  const radius = 1.78;
  const face = new THREE.ShapeGeometry(roundedShape(width, height, 0.085), 10);
  const { position, uv } = face.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
  const rim = new THREE.ShapeGeometry(roundedShape(width + 0.035, height + 0.035, 0.1), 10);

  names.forEach((name, i) => {
    const slide = new THREE.Group();
    slide.rotation.y = (i / names.length) * Math.PI * 2;
    const front = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map: texture(presets[`../../assets/presets/${name}.webp`]), toneMapped: false }));
    const edge = new THREE.Mesh(rim, basic('#ffdca6', { side: THREE.DoubleSide }));
    const back = new THREE.Mesh(face, basic('#23211c', { side: THREE.BackSide }));
    [front, edge, back].forEach((mesh, layer) => mesh.position.set(0, height / 2 + 0.42, radius - layer * 0.007));
    slide.add(edge, front, back);
    ring.add(slide);
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.1, 16), basic('#3a3225'));
  pole.position.set(0, 1.5, -0.55);
  const lamp = halo('#ffc06a', 5.6, 0.3);
  lamp.position.set(0, 1.6, -0.6);
  group.add(ring, pole, lamp);

  return {
    group,
    update({ time, pointerX }) {
      ring.rotation.y = 0.2 - time * 0.2 + pointerX * 0.35;
      group.rotation.y = 0.14 + pointerX * 0.1;
    },
  };
}

/** Everything else, caught in a jar. */
export function createJar(): Thing {
  const group = new THREE.Group();
  const profile = [[0, 0], [0.3, 0], [0.36, 0.02], [0.385, 0.07], [0.385, 0.62], [0.37, 0.7], [0.31, 0.77], [0.285, 0.8], [0.285, 0.86], [0.3, 0.87], [0.3, 0.9], [0.285, 0.91]];
  const glass = new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 72),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { horizon: uniforms.horizon },
      vertexShader: `varying vec3 n, eye; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); eye = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `
varying vec3 n, eye;
uniform vec3 horizon;
void main() {
  float rim = pow(1. - abs(dot(normalize(n), eye)), 2.2);
  float shine = smoothstep(.965, .985, dot(normalize(n), normalize(vec3(-.62, .25, .74))));
  gl_FragColor = vec4(mix(vec3(1., .86, .62), horizon, .25) * (.55 + rim) + shine * .6, .07 + rim * .72 + shine * .5);
  #include <colorspace_fragment>
}`,
    }),
  );
  glass.renderOrder = 7;
  group.add(glass);

  const places = [[-0.13, 0.2, 0.06], [0.14, 0.29, -0.04], [-0.12, 0.46, -0.02], [0.13, 0.56, 0.05]];
  const caught = ['pdfjar', 'link-snapper', 'textcard', 'formeasy'].map((name, i) => {
    const tile = new THREE.Group();
    const face = flat(texture(icon(name)), 0.235, 0.235, { side: THREE.DoubleSide });
    face.renderOrder = 5;
    const light = halo('#ffb455', 0.62, 0.4);
    light.renderOrder = 4;
    light.position.z = -0.02;
    tile.add(light, face);
    group.add(tile);
    return { tile, place: places[i] };
  });

  return {
    group,
    update({ time }) {
      caught.forEach(({ tile, place: [x, y, z] }, i) => {
        tile.position.set(x + Math.sin(time * 0.6 + i * 2) * 0.018, y + Math.sin(time * 0.9 + i * 1.7) * 0.022, z);
        tile.rotation.set(0, Math.sin(time * 0.5 + i * 1.3) * 0.35, Math.sin(time * 0.7 + i) * 0.12);
      });
    },
  };
}

/** The piece that is still missing: yours. */
export function createPiece(environment: THREE.Texture): Thing {
  const group = new THREE.Group();
  const half = 0.5;
  const knob = 0.17;
  const shape = new THREE.Shape();
  shape.moveTo(-half, -half);
  shape.lineTo(half, -half);
  shape.lineTo(half, -0.12);
  shape.absarc(half + 0.12, 0, knob, -2.36, 2.36, false);
  shape.lineTo(half, 0.12);
  shape.lineTo(half, half);
  shape.lineTo(0.12, half);
  shape.absarc(0, half + 0.12, knob, -0.785, 3.927, false);
  shape.lineTo(-0.12, half);
  shape.lineTo(-half, half);
  shape.lineTo(-half, 0.12);
  shape.absarc(-half + 0.12, 0, knob, 2.36, -2.36, true);
  shape.lineTo(-half, -0.12);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelSize: 0.045, bevelThickness: 0.045, bevelSegments: 8, curveSegments: 32 });
  const piece = new THREE.Mesh(
    geometry.center(),
    new THREE.MeshPhysicalMaterial({ color: '#f08a18', roughness: 0.36, clearcoat: 0.5, envMap: environment, envMapIntensity: 0.55, emissive: '#7a3000', emissiveIntensity: 0.5 }),
  );
  piece.scale.setScalar(1.75);
  const light: Flat = halo('#ff9a35', 5.4, 0.3);
  light.position.set(0, 2.1, -0.3);
  group.add(piece, light);

  return {
    group,
    update({ time, pointerX }) {
      piece.rotation.set(0.05, -0.45 + Math.sin(time * 0.5) * 0.4 + pointerX * 0.4, 0.12);
      piece.position.y = 2.1 + Math.sin(time * 0.9) * 0.07;
    },
  };
}
