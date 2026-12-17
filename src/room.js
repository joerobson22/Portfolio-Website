// The room: one long back wall you face head-on, with the photo wall on the
// left, the window and desk in the middle and shelves on the right. The
// side walls sit far outside the frame, so you feel inside the room.
import * as THREE from 'three';
import { box, mesh, std } from './util.js';
import { woodFloor, cityscape, rug, glow, woodGrain } from './textures.js';

export const ROOM = {
  w: 16, // x from -8 to 8: wide enough that side walls never show
  d: 9, // z from -2.5 to 6.5
  h: 3.2,
  back: -2.5,
  thick: 0.14,
  window: { x0: -1.15, x1: 1.15, y0: 1.0, y1: 2.4 },
  // The part of the back wall that holds things, used to frame the view.
  content: { x0: -4.5, x1: 4.5, y0: 0.0, y1: 2.75 },
};

export const PALETTE = {
  wall: '#2b2724',
  wallTrim: '#3a342f',
  ceiling: '#171513',
  beige: '#d8c3a5',
};

export function buildRoom(scene) {
  const { w, d, h, back, thick } = ROOM;
  const cz = back + d / 2;
  const group = new THREE.Group();
  scene.add(group);

  const wallMat = std(PALETTE.wall, 0.95);
  const trimMat = std(PALETTE.wallTrim, 0.7);

  // Floor.
  const floorTex = woodFloor();
  floorTex.repeat.set(5, 2.6);
  const floor = mesh(new THREE.PlaneGeometry(w, d), std('#ffffff', 0.55, 0, { map: floorTex }), { cast: false });
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, cz);
  group.add(floor);

  // Ceiling, dark so it reads as shadow.
  const ceil = mesh(new THREE.PlaneGeometry(w, d), std(PALETTE.ceiling, 1), { cast: false });
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, h, cz);
  group.add(ceil);

  // Back wall with the window cut out.
  const win = ROOM.window;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.lineTo(-w / 2, h);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(win.x0, win.y0);
  hole.lineTo(win.x0, win.y1);
  hole.lineTo(win.x1, win.y1);
  hole.lineTo(win.x1, win.y0);
  hole.closePath();
  shape.holes.push(hole);
  const backWall = mesh(new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }), wallMat, { cast: false });
  backWall.position.z = back - thick;
  group.add(backWall);

  // Side walls, well out of view, so light has something to bounce off.
  for (const side of [-1, 1]) {
    const b = box(thick, h, d, wallMat, { cast: false });
    b.position.set(side * (w / 2 + thick / 2), h / 2, cz);
    group.add(b);
  }

  // Skirting board.
  const sk = box(w, 0.09, 0.02, trimMat, { cast: false });
  sk.position.set(0, 0.045, back + 0.01);
  group.add(sk);

  // Window frame, mullion and sill. Kept a touch proud of the wall.
  const frameMat = std('#151312', 0.5, 0.2);
  const fw = win.x1 - win.x0;
  const fh = win.y1 - win.y0;
  const fz = back - 0.025;
  for (const y of [win.y0, win.y1]) {
    const b = box(fw + 0.08, 0.05, 0.08, frameMat, { cast: false });
    b.position.set(0, y, fz);
    group.add(b);
  }
  for (const x of [win.x0, 0, win.x1]) {
    const b = box(x === 0 ? 0.03 : 0.05, fh, 0.08, frameMat, { cast: false });
    b.position.set(x, win.y0 + fh / 2, fz);
    group.add(b);
  }
  const sill = box(fw + 0.2, 0.04, 0.18, std(PALETTE.beige, 0.6));
  sill.position.set(0, win.y0 - 0.01, back + 0.05);
  group.add(sill);

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(fw, fh),
    new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.06 }),
  );
  glass.position.set(0, win.y0 + fh / 2, back - 0.05);
  group.add(glass);

  // Bar light over the window: a slim fixture with a glowing underside,
  // washing light down over the window and desk.
  const barW = fw + 0.5;
  const barY = win.y1 + 0.2;
  const bar = box(barW, 0.035, 0.07, std('#1a1817', 0.4, 0.5), { cast: false });
  bar.position.set(0, barY, back + 0.06);
  group.add(bar);
  for (const sx of [-1, 1]) {
    const arm = box(0.02, 0.02, 0.06, std('#c9a77c', 0.35, 0.6), { cast: false });
    arm.position.set(sx * (barW / 2 - 0.12), barY, back + 0.03);
    group.add(arm);
  }
  const strip = mesh(new THREE.PlaneGeometry(barW - 0.04, 0.03), new THREE.MeshBasicMaterial({ color: '#ffe2bd', toneMapped: false }), { cast: false });
  strip.rotation.x = Math.PI / 2;
  strip.position.set(0, barY - 0.018, back + 0.065);
  group.add(strip);
  const barGlow = glowSprite('255,214,170', 1, 0.5);
  barGlow.scale.set(barW * 1.4, 0.5, 1);
  barGlow.position.set(0, barY - 0.08, back + 0.1);
  group.add(barGlow);
  const barLight = new THREE.SpotLight('#ffd7aa', 7, 4, 1.0, 0.8, 1.3);
  barLight.position.set(0, barY - 0.03, back + 0.12);
  barLight.target.position.set(0, 0.6, back + 0.25);
  group.add(barLight, barLight.target);

  // City behind the window, unlit so it glows against the dark room.
  const city = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 2.4),
    new THREE.MeshBasicMaterial({ map: cityscape(), toneMapped: false }),
  );
  city.position.set(0, 1.6, back - 1.0);
  group.add(city);

  // Rug under the desk.
  const r = mesh(new THREE.PlaneGeometry(3.0, 2.0), std('#ffffff', 1, 0, { map: rug() }), { cast: false });
  r.rotation.x = -Math.PI / 2;
  r.position.set(0, 0.004, back + 1.15);
  group.add(r);

  // Plants either side of the desk.
  group.add(buildPlant(1.62, back + 0.32, 0.8));
  group.add(buildPlant(-1.62, back + 0.32, 0.8));

  return { group };
}

function buildPlant(x, z, s = 1) {
  const g = new THREE.Group();
  const pot = mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 28), std('#c9b08f', 0.7));
  pot.position.y = 0.18;
  g.add(pot);
  const soil = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.01, 24), std('#3d2e23', 1), { cast: false });
  soil.position.y = 0.366;
  g.add(soil);
  const leafMat = std('#3f5a3a', 0.8, 0, { side: THREE.DoubleSide });
  const leafGeo = new THREE.SphereGeometry(0.16, 12, 8);
  leafGeo.scale(0.35, 1, 0.08);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tilt = 0.35 + (i % 3) * 0.18;
    const leaf = mesh(leafGeo, leafMat);
    const stemLen = 0.5 + (i % 4) * 0.12;
    leaf.position.set(Math.cos(a) * 0.12, 0.36 + stemLen * 0.6, Math.sin(a) * 0.12);
    leaf.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    leaf.scale.setScalar(1 + (i % 3) * 0.25);
    g.add(leaf);
  }
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  return g;
}

export function buildLights(scene, renderer) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // Low, warm ambient: a dark room lit by its lamps.
  const hemi = new THREE.HemisphereLight('#ffe3c4', '#2a211b', 0.32);
  scene.add(hemi);

  // Cool dusk spill through the window.
  const dusk = new THREE.DirectionalLight('#9fb0ff', 0.35);
  dusk.position.set(0, 3, -6);
  dusk.target.position.set(0, 0, 1);
  scene.add(dusk, dusk.target);

  // Soft fill from behind the viewer, giving gentle contact shadows.
  const key = new THREE.DirectionalLight('#ffd9b0', 0.45);
  key.position.set(-2, 7, 6);
  key.target.position.set(0, 0.5, -2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 4, bottom: -4, near: 1, far: 20 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);

  return { hemi, dusk, key };
}

// A ceiling spot washing a section of wall: picture lights and shelf lights.
export function wallWash(scene, x, y, z, targetY, { color = '#ffd7aa', intensity = 9, angle = 0.62, shadow = false } = {}) {
  const s = new THREE.SpotLight(color, intensity, 6, angle, 0.75, 1.4);
  s.position.set(x, y, z);
  s.target.position.set(x, targetY, ROOM.back);
  s.castShadow = shadow;
  if (shadow) {
    s.shadow.mapSize.set(1024, 1024);
    s.shadow.bias = -0.0005;
  }
  scene.add(s, s.target);
  return s;
}

// Additive glow sprite, for lamps and LEDs.
export function glowSprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow(color), transparent: true, depthWrite: false, opacity,
      blending: THREE.AdditiveBlending,
    }),
  );
  s.scale.setScalar(size);
  return s;
}

export { woodGrain };
