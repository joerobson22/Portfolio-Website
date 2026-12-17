// Shelves on the back wall, right of the window. Hovering an item lifts it
// and sets it back down with a wooden knock. Lower-shelf items also show a
// caption; the top shelf holds trinkets.
import * as THREE from 'three';
import { box, rbox, mesh, std, tween, ease, reducedMotion } from './util.js';
import { woodGrain, football, fundraiserCard, rng } from './textures.js';
import { ROOM, wallWash } from './room.js';
import { woodThud } from './audio.js';

export const SHELVES = {
  x: 3.15, // centre along the wall
  length: 2.5,
  depth: 0.3,
  lower: 1.3,
  upper: 1.88,
};

export function buildShelves(scene) {
  const g = new THREE.Group();
  scene.add(g);
  const oak = std('#ffffff', 0.6, 0, { map: woodGrain('#8a6544', 5) });
  const bracketMat = std('#c9a77c', 0.35, 0.6);
  const zMid = ROOM.back + SHELVES.depth / 2;
  const items = [];

  for (const y of [SHELVES.lower, SHELVES.upper]) {
    const board = rbox(SHELVES.length, 0.04, SHELVES.depth, 0.008, oak);
    board.position.set(SHELVES.x, y - 0.02, zMid);
    g.add(board);
    for (const dx of [-0.9, 0.9]) {
      const br = box(0.022, 0.012, SHELVES.depth * 0.8, bracketMat);
      br.position.set(SHELVES.x + dx, y - 0.046, ROOM.back + SHELVES.depth * 0.4);
      g.add(br);
      const up = box(0.022, 0.09, 0.012, bracketMat);
      up.position.set(SHELVES.x + dx, y - 0.09, ROOM.back + 0.006);
      g.add(up);
    }
  }

  const place = (obj, y, dx, id, caption, dz = 0) => {
    obj.position.set(SHELVES.x + dx, y, zMid + dz);
    g.add(obj);
    items.push(makeHoppable(obj, id, caption));
  };

  // Top shelf: trinkets.
  place(bears(), SHELVES.upper, -0.78, 'bears', false);
  place(frogKing(), SHELVES.upper, 0.02, 'frog', false);
  place(lyingCat(), SHELVES.upper, 0.66, 'cat', false, 0.01);
  const books = bookStack();
  books.position.set(SHELVES.x + 1.06, SHELVES.upper, zMid);
  books.rotation.y = 0.12;
  g.add(books);

  // Lower shelf: things with a story.
  place(kilimanjaro(oak), SHELVES.lower, -0.72, 'kilimanjaro', true);
  place(footballOnStand(), SHELVES.lower, 0.0, 'football', true);
  place(fundraiserFrame(), SHELVES.lower, 0.72, 'tct', true);

  buildWallDecor(g);

  // Warm wash from the ceiling, so the shelves glow in the dark room.
  wallWash(scene, SHELVES.x, ROOM.h - 0.05, ROOM.back + 0.9, 1.3, { intensity: 10, angle: 0.75, shadow: true });

  return {
    group: g,
    items,
    center: new THREE.Vector3(SHELVES.x, (SHELVES.lower + SHELVES.upper) / 2 + 0.1, ROOM.back + SHELVES.depth),
    size: { w: SHELVES.length + 0.12, h: 0.98 },
  };
}

function makeHoppable(obj, id, hasCaption) {
  const baseY = obj.position.y;
  const baseRot = obj.rotation.clone();
  let busy = false;
  obj.userData.hotspot = { type: 'shelf-item', id, hasCaption };
  return {
    id,
    object: obj,
    hasCaption,
    hop() {
      if (busy) return;
      busy = true;
      const lift = reducedMotion ? 0.02 : 0.07;
      const tilt = reducedMotion ? 0 : (Math.random() - 0.5) * 0.25;
      tween(170, (t) => {
        obj.position.y = baseY + lift * t;
        obj.rotation.z = baseRot.z + tilt * t;
      }, {
        easing: ease.outCubic,
        onDone: () => {
          tween(260, (t) => {
            const fall = 1 - t * t;
            obj.position.y = baseY + lift * fall;
            obj.rotation.z = baseRot.z + tilt * fall;
          }, {
            easing: (x) => x,
            onDone: () => {
              obj.position.y = baseY;
              obj.rotation.z = baseRot.z;
              woodThud(id === 'frog' ? 1.2 : 0.9);
              tween(140, (t) => {
                obj.position.y = baseY + Math.sin(t * Math.PI) * 0.008;
              }, { easing: (x) => x, onDone: () => { obj.position.y = baseY; busy = false; } });
            },
          });
        },
      });
    },
  };
}

// ---------------------------------------------------------------------------
// Faceted, hand-carved look: displace each vertex by a hash of its position
// so shared corners move together, then shade flat.
// ---------------------------------------------------------------------------
function carve(geo, amount, seed) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const hash = (x, y, z) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.3) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = [v.x, v.y, v.z].map((n) => Math.round(n * 1000) / 1000);
    const n = (hash(...k) - 0.5) * 2 * amount;
    v.addScaledVector(v.clone().normalize(), n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function carvedMat(color, roughness = 0.75) {
  return new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
}

// Three carved bears: white, brown and black, sitting with paw pads showing.
function bears() {
  const g = new THREE.Group();
  const kinds = [
    { body: '#e9e1d2', muzzle: '#f4efe6', pad: '#b8463b', eye: '#1b1918', x: -0.115, s: 1.0 },
    { body: '#8a5537', muzzle: '#e8d2b4', pad: '#3a2418', eye: '#1b1918', x: 0, s: 1.04 },
    { body: '#262322', muzzle: '#d9b48a', pad: '#e9e1d2', eye: '#f1ede6', x: 0.115, s: 1.0 },
  ];
  kinds.forEach((k, i) => {
    const b = new THREE.Group();
    const mat = carvedMat(k.body);
    const bodyGeo = carve(new THREE.IcosahedronGeometry(0.05, 2), 0.004, i + 1);
    bodyGeo.scale(1, 1.12, 0.92);
    const body = mesh(bodyGeo, mat);
    body.position.y = 0.056;
    b.add(body);
    for (const sx of [-1, 1]) {
      const ear = mesh(carve(new THREE.IcosahedronGeometry(0.013, 1), 0.0015, i * 3 + sx), mat);
      ear.scale.set(1, 1, 0.7);
      ear.position.set(sx * 0.032, 0.108, -0.004);
      b.add(ear);
      // Feet with pads, pointing forward.
      const foot = mesh(carve(new THREE.IcosahedronGeometry(0.016, 1), 0.0015, i * 5 + sx), mat);
      foot.scale.set(1, 0.8, 1.15);
      foot.position.set(sx * 0.03, 0.013, 0.038);
      b.add(foot);
      const pad = mesh(new THREE.CircleGeometry(0.009, 16), std(k.pad, 0.7), { cast: false });
      pad.position.set(sx * 0.03, 0.014, 0.0565);
      b.add(pad);
      const eye = mesh(new THREE.SphereGeometry(0.0035, 8, 6), std(k.eye, 0.3), { cast: false });
      eye.position.set(sx * 0.016, 0.084, 0.043);
      b.add(eye);
    }
    const muzzle = mesh(carve(new THREE.IcosahedronGeometry(0.014, 1), 0.0012, i * 7), carvedMat(k.muzzle, 0.7));
    muzzle.scale.set(1.15, 0.9, 0.8);
    muzzle.position.set(0, 0.072, 0.046);
    b.add(muzzle);
    const nose = mesh(new THREE.SphereGeometry(0.0045, 10, 8), std('#161413', 0.35), { cast: false });
    nose.position.set(0, 0.077, 0.057);
    b.add(nose);
    b.position.x = k.x * 1.3;
    b.rotation.y = (i - 1) * -0.12;
    b.scale.setScalar(k.s * 1.3);
    g.add(b);
  });
  return g;
}

// Low-poly helpers in the same carved style as the bears.
function lowBlob(r, detail, seed, amount = 0.08) {
  return carve(new THREE.IcosahedronGeometry(r, detail), r * amount, seed);
}

// Bronze frog king: sitting, crowned, holding a staff. Faceted like the bears.
function frogKing() {
  const g = new THREE.Group();
  const bronze = new THREE.MeshStandardMaterial({ color: '#66705f', roughness: 0.45, metalness: 0.6, flatShading: true });
  const darkBronze = new THREE.MeshStandardMaterial({ color: '#4a3b2c', roughness: 0.45, metalness: 0.7, flatShading: true });
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a65b', roughness: 0.3, metalness: 0.9, flatShading: true });

  const bodyGeo = lowBlob(0.075, 1, 21);
  bodyGeo.scale(1, 1.2, 0.85);
  const body = mesh(bodyGeo, bronze);
  body.position.set(0, 0.095, 0);
  g.add(body);

  for (const sx of [-1, 1]) {
    const haunchGeo = lowBlob(0.045, 1, 30 + sx);
    haunchGeo.scale(0.9, 0.62, 1.25);
    const haunch = mesh(haunchGeo, bronze);
    haunch.position.set(sx * 0.07, 0.03, 0.01);
    g.add(haunch);
    for (let t = 0; t < 3; t++) {
      const toe = mesh(lowBlob(0.009, 0, 40 + t + sx), bronze);
      toe.position.set(sx * (0.035 + t * 0.012), 0.008, 0.07 - t * 0.004);
      g.add(toe);
    }
    const eye = mesh(lowBlob(0.019, 1, 50 + sx), bronze);
    eye.position.set(sx * 0.04, 0.235, 0.025);
    g.add(eye);
    const lid = mesh(lowBlob(0.008, 0, 60 + sx), darkBronze);
    lid.position.set(sx * 0.044, 0.24, 0.042);
    g.add(lid);
  }

  const headGeo = lowBlob(0.062, 1, 70);
  headGeo.scale(1.15, 0.72, 1);
  const head = mesh(headGeo, bronze);
  head.position.set(0, 0.2, 0.012);
  g.add(head);
  const smile = mesh(new THREE.TorusGeometry(0.052, 0.003, 3, 10, Math.PI * 0.8), darkBronze, { cast: false });
  smile.rotation.set(0.15, 0, Math.PI + Math.PI * 0.1);
  smile.position.set(0, 0.205, 0.05);
  g.add(smile);

  const armRGeo = lowBlob(0.016, 1, 80);
  armRGeo.scale(0.8, 2.2, 0.8);
  const armR = mesh(armRGeo, bronze);
  armR.position.set(0.05, 0.08, 0.05);
  armR.rotation.set(0.6, 0, 0.5);
  g.add(armR);
  const armLGeo = lowBlob(0.016, 1, 81);
  armLGeo.scale(0.8, 2.4, 0.8);
  const armL = mesh(armLGeo, bronze);
  armL.position.set(-0.075, 0.12, 0.03);
  armL.rotation.set(0, 0, -1.1);
  g.add(armL);

  // Crown with ball tips.
  const band = mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.022, 8, 1, true), gold);
  band.position.set(0, 0.255, 0.005);
  g.add(band);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = mesh(new THREE.ConeGeometry(0.008, 0.028, 4), gold);
    spike.position.set(Math.cos(a) * 0.032, 0.278, Math.sin(a) * 0.032 + 0.005);
    spike.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    g.add(spike);
    const ball = mesh(new THREE.IcosahedronGeometry(0.006, 0), gold);
    ball.position.set(Math.cos(a) * 0.04, 0.294, Math.sin(a) * 0.04 + 0.005);
    g.add(ball);
  }

  // Staff.
  const staff = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), darkBronze);
  staff.position.set(-0.1, 0.15, 0.035);
  g.add(staff);
  const knob = mesh(lowBlob(0.016, 1, 90), darkBronze);
  knob.position.set(-0.1, 0.305, 0.035);
  g.add(knob);
  const fist = mesh(lowBlob(0.015, 0, 91), bronze);
  fist.position.set(-0.098, 0.13, 0.04);
  g.add(fist);

  g.scale.setScalar(1.05);
  return g;
}

// Glossy black cat lying down, head up and turned to the room. Faceted.
function lyingCat() {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: '#161516', roughness: 0.3, metalness: 0.1, flatShading: true });

  const bodyGeo = lowBlob(0.05, 1, 101);
  bodyGeo.scale(1.9, 0.85, 0.95);
  const body = mesh(bodyGeo, fur);
  body.position.set(-0.02, 0.042, 0);
  g.add(body);
  const haunchGeo = lowBlob(0.05, 1, 102);
  haunchGeo.scale(1, 0.9, 1);
  const haunch = mesh(haunchGeo, fur);
  haunch.position.set(-0.075, 0.046, 0);
  g.add(haunch);

  for (const [dz, seed] of [[-0.008, 103], [0.032, 104]]) {
    const pawGeo = lowBlob(0.014, 1, seed);
    pawGeo.scale(2.6, 0.8, 1);
    const paw = mesh(pawGeo, fur);
    paw.position.set(0.075, 0.012, dz);
    g.add(paw);
  }

  // Tail wrapped round the front.
  const tail = mesh(new THREE.TorusGeometry(0.06, 0.01, 4, 10, Math.PI * 0.85), fur);
  tail.rotation.set(Math.PI / 2, 0, Math.PI * 0.15);
  tail.position.set(-0.04, 0.01, 0.0);
  g.add(tail);

  const head = new THREE.Group();
  const skullGeo = lowBlob(0.036, 1, 105);
  skullGeo.scale(1, 0.92, 0.95);
  head.add(mesh(skullGeo, fur));
  const snoutGeo = lowBlob(0.016, 0, 106);
  snoutGeo.scale(1.2, 0.8, 1);
  const snout = mesh(snoutGeo, fur);
  snout.position.set(0, -0.01, 0.03);
  head.add(snout);
  for (const sx of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.014, 0.03, 3), fur);
    ear.position.set(sx * 0.02, 0.035, -0.004);
    ear.rotation.z = -sx * 0.28;
    head.add(ear);
    const eye = mesh(new THREE.IcosahedronGeometry(0.006, 0), new THREE.MeshStandardMaterial({
      color: '#c9c24a', emissive: '#5d5a12', emissiveIntensity: 0.5, roughness: 0.2, flatShading: true,
    }), { cast: false });
    eye.scale.set(1, 0.8, 0.6);
    eye.position.set(sx * 0.015, 0.006, 0.032);
    head.add(eye);
  }
  head.position.set(0.055, 0.085, 0.004);
  head.rotation.y = 0.55;
  g.add(head);

  g.rotation.y = 0.1;
  g.scale.setScalar(1.3);
  return g;
}

// Low-poly mountain with a snow cap on a wooden plinth.
function kilimanjaro(oak) {
  const g = new THREE.Group();
  const base = rbox(0.32, 0.03, 0.24, 0.006, oak);
  base.position.y = 0.015;
  g.add(base);
  // Tree line round the foot of the mountain.
  const treeMat = new THREE.MeshStandardMaterial({ color: '#3f5a3a', roughness: 0.85, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4a3526', roughness: 0.9, flatShading: true });
  const tr = rng(17);
  const trees = 22;
  for (let i = 0; i < trees; i++) {
    const a = (i / trees) * Math.PI * 2 + tr() * 0.2;
    const h = 0.03 + tr() * 0.02;
    const tree = mesh(new THREE.ConeGeometry(h * 0.38, h, 5), treeMat);
    const rx = 0.142 + tr() * 0.01;
    const rz = 0.098 + tr() * 0.008;
    tree.position.set(Math.cos(a) * rx, 0.03 + 0.006 + h / 2, Math.sin(a) * rz);
    tree.rotation.y = tr() * Math.PI;
    g.add(tree);
    const trunk = mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.008, 4), trunkMat);
    trunk.position.set(tree.position.x, 0.034, tree.position.z);
    g.add(trunk);
  }
  const geo = new THREE.ConeGeometry(0.13, 0.17, 12, 5);
  geo.scale(1.15, 1, 0.8);
  const pos = geo.attributes.position;
  const r = rng(9);
  const colors = [];
  const rock = new THREE.Color('#8a7461');
  const dark = new THREE.Color('#4f5a3e');
  const snow = new THREE.Color('#f6f3ee');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > -0.08 && y < 0.08) {
      pos.setX(i, pos.getX(i) * (0.8 + r() * 0.4));
      pos.setZ(i, pos.getZ(i) * (0.8 + r() * 0.4));
      pos.setY(i, y + (r() - 0.5) * 0.012);
    }
    const h = (y + 0.085) / 0.17;
    const c = h > 0.6 ? snow : h > 0.25 ? rock : dark;
    colors.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0.084) pos.setY(i, 0.07);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }));
  m.position.y = 0.03 + 0.085;
  g.add(m);
  return g;
}

function footballOnStand() {
  const g = new THREE.Group();
  const stand = mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.025, 24), std('#c9a77c', 0.35, 0.6));
  stand.position.y = 0.0125;
  g.add(stand);
  const ball = mesh(new THREE.SphereGeometry(0.085, 40, 28), std('#ffffff', 0.45, 0, { map: football() }));
  ball.position.y = 0.025 + 0.08;
  ball.rotation.set(0.4, 0.6, 0.2);
  g.add(ball);
  return g;
}

function fundraiserFrame() {
  const g = new THREE.Group();
  const frame = rbox(0.17, 0.215, 0.015, 0.004, std('#1a1817', 0.45, 0.2));
  frame.position.set(0, 0.11, -0.02);
  g.add(frame);
  const card = mesh(new THREE.PlaneGeometry(0.15, 0.188), std('#ffffff', 0.8, 0, { map: fundraiserCard() }), { cast: false });
  card.position.set(0, 0.11, -0.012 + 0.0001);
  g.add(card);
  g.rotation.x = -0.1;
  const outer = new THREE.Group();
  outer.add(g);
  return outer;
}

function bookStack() {
  const g = new THREE.Group();
  const colors = ['#8a3f2f', '#d8c3a5', '#2f3a48', '#5b6b52'];
  let y = 0;
  colors.forEach((c, i) => {
    const h = 0.025 + (i % 2) * 0.01;
    const b = rbox(0.2 - i * 0.012, h, 0.15, 0.003, std(c, 0.8));
    b.position.set((i % 2 ? 0.01 : -0.008), y + h / 2, 0);
    b.rotation.y = (i - 1.5) * 0.06;
    g.add(b);
    y += h;
  });
  return g;
}

// ---------------------------------------------------------------------------
// On the wall behind the lower shelf: the Tanzanian flag (behind the
// mountain), the Forest badge (behind the ball) and the Teenage Cancer
// Trust logo (behind the fundraiser frame).
// ---------------------------------------------------------------------------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function tanzaniaFlag() {
  return canvasTex(600, 400, (g, w, h) => {
    g.fillStyle = '#1eb53a';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(0, h); g.closePath(); g.fill();
    g.fillStyle = '#00a3dd';
    g.beginPath(); g.moveTo(w, 0); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    // Yellow-edged black diagonal band, bottom left to top right.
    const band = (width, color) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath(); g.moveTo(-20, h + 14); g.lineTo(w + 20, -14); g.stroke();
    };
    band(150, '#fcd116');
    band(104, '#000000');
  });
}

function plaqueTex(drawInner) {
  return canvasTex(400, 560, (g, w, h) => {
    g.fillStyle = '#ece4d8';
    g.fillRect(0, 0, w, h);
    drawInner(g, w, h);
  });
}

function framed(width, height, tex, frameColor = '#151312') {
  const f = new THREE.Group();
  const frame = rbox(width + 0.02, height + 0.02, 0.014, 0.003, std(frameColor, 0.5, 0.2));
  frame.position.z = 0.007;
  f.add(frame);
  const face = mesh(new THREE.PlaneGeometry(width, height), std('#ffffff', 0.7, 0, {
    map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.2,
  }), { cast: false });
  face.position.z = 0.0145;
  f.add(face);
  return f;
}

function buildWallDecor(g) {
  const z = ROOM.back + 0.002;
  const y = SHELVES.lower + 0.36;

  const flag = framed(0.3, 0.2, tanzaniaFlag());
  flag.position.set(SHELVES.x - 0.68, y, z);
  g.add(flag);

  // Forest badge, from the image already in the repo.
  const badgeTex = plaqueTex(() => {});
  const img = new Image();
  img.onload = () => {
    const c = badgeTex.image;
    const gx = c.getContext('2d');
    const s = Math.min((c.width * 0.7) / img.width, (c.height * 0.8) / img.height);
    gx.drawImage(img, (c.width - img.width * s) / 2, (c.height - img.height * s) / 2, img.width * s, img.height * s);
    badgeTex.needsUpdate = true;
  };
  img.src = 'images/logos/forest.png';
  const badge = framed(0.16, 0.224, badgeTex);
  badge.position.set(SHELVES.x, y + 0.01, z);
  g.add(badge);

  // Teenage Cancer Trust, as a simple text mark.
  const tctTex = plaqueTex((gx, w, h) => {
    gx.fillStyle = '#3d2a7d';
    gx.textAlign = 'center';
    gx.font = '800 74px Inter, system-ui, sans-serif';
    gx.fillText('teenage', w / 2, h / 2 - 70);
    gx.fillText('cancer', w / 2, h / 2 + 10);
    gx.fillText('trust', w / 2, h / 2 + 90);
  });
  const tct = framed(0.16, 0.224, tctTex);
  tct.position.set(SHELVES.x + 0.72, y + 0.01, z);
  g.add(tct);
}
