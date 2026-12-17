// Shelves on the right wall. Hovering an item lifts it and sets it back
// down with a wooden knock. Lower-shelf items also show a caption.
import * as THREE from 'three';
import { box, rbox, mesh, std, tween, ease, reducedMotion } from './util.js';
import { woodGrain, football, fundraiserCard, rng } from './textures.js';
import { ROOM } from './room.js';
import { woodThud } from './audio.js';

export const SHELVES = {
  x: ROOM.w / 2, // wall face
  z: -0.35, // centre along the wall
  length: 2.3,
  depth: 0.3,
  lower: 1.36,
  upper: 1.9,
};

export function buildShelves(scene) {
  const g = new THREE.Group();
  scene.add(g);
  const oak = std('#ffffff', 0.6, 0, { map: woodGrain('#b98a5e', 5) });
  const bracketMat = std('#2b2724', 0.4, 0.5);
  const items = [];

  for (const y of [SHELVES.lower, SHELVES.upper]) {
    const board = rbox(SHELVES.depth, 0.04, SHELVES.length, 0.008, oak);
    board.position.set(SHELVES.x - SHELVES.depth / 2, y - 0.02, SHELVES.z);
    g.add(board);
    for (const dz of [-0.8, 0.8]) {
      const br = box(SHELVES.depth * 0.8, 0.012, 0.025, bracketMat);
      br.position.set(SHELVES.x - SHELVES.depth * 0.4, y - 0.046, SHELVES.z + dz);
      g.add(br);
      const up = box(0.012, 0.09, 0.025, bracketMat);
      up.position.set(SHELVES.x - 0.006, y - 0.09, SHELVES.z + dz);
      g.add(up);
    }
  }

  // Lower shelf: things with a story.
  const place = (obj, y, dz, id, caption) => {
    obj.rotation.y = -Math.PI / 2; // face into the room
    obj.position.set(SHELVES.x - SHELVES.depth / 2, y, SHELVES.z + dz);
    g.add(obj);
    items.push(makeHoppable(obj, id, caption));
  };
  place(kilimanjaro(oak), SHELVES.lower, -0.72, 'kilimanjaro', true);
  place(footballOnStand(), SHELVES.lower, -0.05, 'football', true);
  place(fundraiserFrame(), SHELVES.lower, 0.66, 'tct', true);

  // Upper shelf: trinkets.
  place(bears(), SHELVES.upper, -0.78, 'bears', false);
  place(frogKing(), SHELVES.upper, -0.08, 'frog', false);
  place(blackCat(), SHELVES.upper, 0.55, 'cat', false);
  const books = bookStack();
  books.rotation.y = -Math.PI / 2;
  books.position.set(SHELVES.x - SHELVES.depth / 2, SHELVES.upper, SHELVES.z + 0.98);
  g.add(books);

  return {
    group: g,
    items,
    center: new THREE.Vector3(SHELVES.x - SHELVES.depth, (SHELVES.lower + SHELVES.upper) / 2 + 0.08, SHELVES.z),
    size: { w: SHELVES.length + 0.12, h: 0.95 },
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
      // Up.
      tween(170, (t) => {
        obj.position.y = baseY + lift * t;
        obj.rotation.z = baseRot.z + tilt * t;
      }, {
        easing: ease.outCubic,
        onDone: () => {
          // Down, with a small settle.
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
              settle(obj, baseY, () => { busy = false; });
            },
          });
        },
      });
    },
  };
}

function settle(obj, baseY, done) {
  tween(140, (t) => {
    obj.position.y = baseY + Math.sin(t * Math.PI) * 0.008;
  }, { easing: (x) => x, onDone: () => { obj.position.y = baseY; done(); } });
}

// Low-poly mountain with a snow cap on a wooden plinth.
function kilimanjaro(oak) {
  const g = new THREE.Group();
  const base = rbox(0.26, 0.03, 0.2, 0.006, oak);
  base.position.y = 0.015;
  g.add(base);
  const geo = new THREE.ConeGeometry(0.13, 0.17, 12, 5);
  geo.scale(1.15, 1, 0.8);
  const pos = geo.attributes.position;
  const r = rng(9);
  const colors = [];
  const rock = new THREE.Color('#8a7461');
  const dark = new THREE.Color('#5e4c3e');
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
  // Flatten the summit a little, like Kibo's crater.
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
  const stand = mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.025, 24), std('#2b2724', 0.4, 0.5));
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
  const frame = rbox(0.17, 0.215, 0.015, 0.004, std('#2b2724', 0.45, 0.2));
  frame.position.set(0, 0.11, -0.02);
  g.add(frame);
  const card = mesh(new THREE.PlaneGeometry(0.15, 0.188), std('#ffffff', 0.8, 0, { map: fundraiserCard() }), { cast: false });
  card.position.set(0, 0.11, -0.012 + 0.0001);
  g.add(card);
  g.rotation.x = -0.1;
  // Wrap so the lean survives the facing rotation.
  const outer = new THREE.Group();
  outer.add(g);
  return outer;
}

function bears() {
  const g = new THREE.Group();
  const wood = std('#ffffff', 0.7, 0, { map: woodGrain('#c49464', 21) });
  const make = (s) => {
    const b = new THREE.Group();
    const body = mesh(new THREE.SphereGeometry(0.045, 20, 16), wood);
    body.scale.set(1, 1.15, 0.9);
    body.position.y = 0.05;
    b.add(body);
    const head = mesh(new THREE.SphereGeometry(0.034, 20, 16), wood);
    head.position.y = 0.12;
    b.add(head);
    for (const sx of [-1, 1]) {
      const ear = mesh(new THREE.SphereGeometry(0.012, 10, 8), wood);
      ear.position.set(sx * 0.024, 0.148, 0);
      b.add(ear);
    }
    const snout = mesh(new THREE.SphereGeometry(0.013, 10, 8), wood);
    snout.position.set(0, 0.112, 0.03);
    b.add(snout);
    b.scale.setScalar(s);
    return b;
  };
  const big = make(1.15);
  big.position.x = -0.05;
  const small = make(0.8);
  small.position.set(0.07, 0, 0.02);
  small.rotation.y = -0.4;
  g.add(big, small);
  return g;
}

function frogKing() {
  const g = new THREE.Group();
  const green = std('#6f8f4e', 0.55, 0.05);
  const belly = std('#c9c98a', 0.6);
  const gold = std('#d4a843', 0.3, 0.8);
  const body = mesh(new THREE.SphereGeometry(0.08, 24, 18), green);
  body.scale.set(1.05, 1, 0.9);
  body.position.y = 0.08;
  g.add(body);
  const tum = mesh(new THREE.SphereGeometry(0.06, 20, 14), belly);
  tum.scale.set(1, 1, 0.6);
  tum.position.set(0, 0.07, 0.04);
  g.add(tum);
  const head = mesh(new THREE.SphereGeometry(0.065, 24, 18), green);
  head.scale.set(1.2, 0.8, 1);
  head.position.y = 0.19;
  g.add(head);
  for (const sx of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.022, 14, 10), green);
    eye.position.set(sx * 0.042, 0.235, 0.025);
    g.add(eye);
    const pupil = mesh(new THREE.SphereGeometry(0.01, 10, 8), std('#111', 0.2));
    pupil.position.set(sx * 0.044, 0.24, 0.044);
    g.add(pupil);
    const foot = mesh(new THREE.SphereGeometry(0.03, 12, 8), green);
    foot.scale.set(1.2, 0.4, 1.4);
    foot.position.set(sx * 0.055, 0.012, 0.04);
    g.add(foot);
  }
  // Crown: a band with points.
  const band = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 20, 1, true), gold);
  band.position.y = 0.255;
  g.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const pt = mesh(new THREE.ConeGeometry(0.009, 0.03, 6), gold);
    pt.position.set(Math.cos(a) * 0.033, 0.28, Math.sin(a) * 0.033);
    g.add(pt);
  }
  // Staff with an orb.
  const staff = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 8), std('#6b4a33', 0.6));
  staff.position.set(0.1, 0.15, 0.02);
  g.add(staff);
  const orb = mesh(new THREE.SphereGeometry(0.018, 14, 10), gold);
  orb.position.set(0.1, 0.31, 0.02);
  g.add(orb);
  const arm = mesh(new THREE.CapsuleGeometry(0.014, 0.05, 4, 8), green);
  arm.position.set(0.075, 0.11, 0.03);
  arm.rotation.z = 1.1;
  g.add(arm);
  return g;
}

function blackCat() {
  const g = new THREE.Group();
  const fur = std('#1b1a1c', 0.75);
  const body = mesh(new THREE.SphereGeometry(0.055, 20, 16), fur);
  body.scale.set(0.9, 1.25, 1);
  body.position.y = 0.068;
  g.add(body);
  const head = mesh(new THREE.SphereGeometry(0.04, 20, 16), fur);
  head.position.set(0, 0.155, 0.012);
  g.add(head);
  for (const sx of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.014, 0.03, 4), fur);
    ear.position.set(sx * 0.024, 0.195, 0.008);
    ear.rotation.z = -sx * 0.25;
    g.add(ear);
    const eye = mesh(new THREE.SphereGeometry(0.0065, 10, 8), new THREE.MeshStandardMaterial({
      color: '#c8d36a', emissive: '#6d7a1e', emissiveIntensity: 0.6, roughness: 0.2,
    }), { cast: false });
    eye.position.set(sx * 0.016, 0.162, 0.047);
    g.add(eye);
  }
  const tail = mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 20, Math.PI * 0.9), fur);
  tail.rotation.set(Math.PI / 2, 0, 0.3);
  tail.position.set(0.0, 0.012, 0.01);
  g.add(tail);
  return g;
}

function bookStack() {
  const g = new THREE.Group();
  const colors = ['#d97757', '#e8e0d2', '#3c4a5c', '#8c9a7e'];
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
