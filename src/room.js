// The room shell: floor, walls, window, city view, rug and lighting.
import * as THREE from 'three';
import { box, mesh, std } from './util.js';
import { woodFloor, cityscape, rug, glow, woodGrain } from './textures.js';

export const ROOM = {
  w: 6, // x from -3 to 3
  d: 4.4, // z from -2.5 to 1.9
  h: 2.9,
  back: -2.5,
  thick: 0.14,
  window: { x0: -1.2, x1: 1.2, y0: 1.0, y1: 2.35 },
};

export function buildRoom(scene) {
  const { w, d, h, back, thick } = ROOM;
  const front = back + d;
  const cz = (back + front) / 2;
  const group = new THREE.Group();
  scene.add(group);

  const wallMat = std('#ebe3d6', 0.92);
  const capMat = std('#f6f1e8', 0.8);
  const accentWall = std('#e4d6c3', 0.92);

  // Floor slab with plank texture on top and a clean cut edge.
  const floorTex = woodFloor();
  floorTex.repeat.set(2.6, 2.2);
  const floorMat = std('#ffffff', 0.62, 0, { map: floorTex });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w + thick * 2, 0.22, d + thick), [
    capMat, capMat, floorMat, capMat, capMat, capMat,
  ]);
  slab.position.set(0, -0.11, cz - thick / 2);
  slab.receiveShadow = true;
  group.add(slab);

  // Back wall, built around the window opening.
  const win = ROOM.window;
  const bz = back - thick / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - thick, 0);
  shape.lineTo(w / 2 + thick, 0);
  shape.lineTo(w / 2 + thick, h);
  shape.lineTo(-w / 2 - thick, h);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(win.x0, win.y0);
  hole.lineTo(win.x0, win.y1);
  hole.lineTo(win.x1, win.y1);
  hole.lineTo(win.x1, win.y0);
  hole.closePath();
  shape.holes.push(hole);
  const backGeo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  const backWall = mesh(backGeo, accentWall, { cast: false });
  backWall.position.z = back - thick;
  group.add(backWall);

  // Side walls.
  for (const side of [-1, 1]) {
    const b = box(thick, h, d, wallMat, { cast: false });
    b.position.set(side * (w / 2 + thick / 2), h / 2, cz);
    group.add(b);
    // Skirting board.
    const sk = box(0.02, 0.1, d, capMat, { cast: false });
    sk.position.set(side * (w / 2 - 0.01), 0.05, cz);
    group.add(sk);
  }
  const skb = box(w, 0.1, 0.02, capMat, { cast: false });
  skb.position.set(0, 0.05, back + 0.01);
  group.add(skb);

  // Light caps along the top and front edges give a clean diorama cut.
  const caps = [
    [w + thick * 2, 0.012, thick, 0, h, bz],
    [thick, 0.012, d, -(w / 2 + thick / 2), h, cz],
    [thick, 0.012, d, w / 2 + thick / 2, h, cz],
  ];
  for (const [cw, ch, cd, x, y, z] of caps) {
    const c = box(cw, ch, cd, capMat, { cast: false, receive: false });
    c.position.set(x, y + 0.006, z);
    group.add(c);
  }

  // Window frame, mullion and sill.
  const frameMat = std('#2b2724', 0.5, 0.2);
  const fw = win.x1 - win.x0;
  const fh = win.y1 - win.y0;
  const fz = back - 0.025;
  const frame = [
    [fw + 0.08, 0.05, win.x0 + fw / 2, win.y1],
    [fw + 0.08, 0.05, win.x0 + fw / 2, win.y0],
  ];
  for (const [bw, bh, x, y] of frame) {
    const b = box(bw, bh, 0.08, frameMat);
    b.position.set(x, y, fz);
    group.add(b);
  }
  for (const x of [win.x0, (win.x0 + win.x1) / 2, win.x1]) {
    const b = box(x === win.x0 || x === win.x1 ? 0.05 : 0.03, fh, 0.08, frameMat);
    b.position.set(x, win.y0 + fh / 2, fz);
    group.add(b);
  }
  const sill = box(fw + 0.2, 0.04, 0.2, capMat);
  sill.position.set(0, win.y0 - 0.01, back + 0.06);
  group.add(sill);

  // Faint glass reflection.
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(fw, fh),
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.08,
    }),
  );
  glass.position.set(0, win.y0 + fh / 2, back - 0.05);
  group.add(glass);

  // City seen through the window. Unlit so it reads as a bright backdrop.
  const city = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.0),
    new THREE.MeshBasicMaterial({ map: cityscape(), toneMapped: false }),
  );
  city.position.set(0, 1.5, back - 0.9);
  group.add(city);

  // Rug under the desk area.
  const r = mesh(new THREE.PlaneGeometry(3.0, 2.2), std('#ffffff', 1, 0, { map: rug() }), { cast: false });
  r.rotation.x = -Math.PI / 2;
  r.position.set(0, 0.004, back + 1.25);
  group.add(r);

  // Plant in the front right corner.
  group.add(buildPlant(w / 2 - 0.35, front - 0.45, 0.9));
  group.add(buildPlant(1.42, back + 0.32, 0.75));

  return { group };
}

function buildPlant(x, z, s = 1) {
  const g = new THREE.Group();
  const pot = mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 28), std('#d97757', 0.75));
  pot.position.y = 0.18;
  g.add(pot);
  const soil = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.01, 24), std('#5a4232', 1), { cast: false });
  soil.position.y = 0.366;
  g.add(soil);
  const leafMat = std('#4f6b45', 0.8, 0, { side: THREE.DoubleSide });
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

  const hemi = new THREE.HemisphereLight('#ffe9d2', '#5a4636', 0.9);
  scene.add(hemi);

  // Cool dusk light falling through the window.
  const dusk = new THREE.DirectionalLight('#b9c4ff', 0.55);
  dusk.position.set(-1.5, 4, -7);
  dusk.target.position.set(0, 0, 0);
  scene.add(dusk, dusk.target);

  // Warm key light from above the open front, so walls read clearly.
  const key = new THREE.DirectionalLight('#ffe2c4', 1.1);
  key.position.set(-1.5, 9, 4);
  key.target.position.set(0, 0, -0.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 20;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key, key.target);

  return { hemi, dusk, key };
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
