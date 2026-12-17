// Desk setup: desk, chair, PC tower, monitor, keyboard, mouse and lamps.
import * as THREE from 'three';
import { box, rbox, mesh, std } from './util.js';
import { woodGrain } from './textures.js';
import { glowSprite, ROOM } from './room.js';

export const DESK = { x: 0, z: ROOM.back + 0.5, w: 2.0, d: 0.84, top: 0.75 };

export function buildDesk(scene, screenTexture) {
  const g = new THREE.Group();
  scene.add(g);
  const { x, z, w, d, top } = DESK;

  // Desk.
  const walnut = std('#ffffff', 0.55, 0, { map: woodGrain('#6e4a33', 11) });
  const tabletop = rbox(w, 0.045, d, 0.012, walnut);
  tabletop.position.set(x, top - 0.0225, z);
  g.add(tabletop);
  const legMat = std('#26221f', 0.45, 0.5);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = box(0.04, top - 0.045, 0.04, legMat);
      leg.position.set(x + sx * (w / 2 - 0.08), (top - 0.045) / 2, z + sz * (d / 2 - 0.08));
      g.add(leg);
    }
    const bar = box(0.03, 0.03, d - 0.16, legMat);
    bar.position.set(x + sx * (w / 2 - 0.08), 0.12, z);
    g.add(bar);
  }

  // Desk mat.
  const mat = rbox(1.0, 0.006, 0.36, 0.003, std('#2e2b29', 0.95));
  mat.position.set(x + 0.05, top + 0.003, z + 0.17);
  g.add(mat);

  const monitor = buildMonitor(g, screenTexture);
  const pc = buildPC(g);
  buildKeyboard(g);
  buildMouse(g);
  buildMug(g);
  const deskLamp = buildDeskLamp(g);
  const floorLamp = buildFloorLamp(g);
  buildChair(g);

  return { group: g, monitor, pc, deskLamp, floorLamp };
}

function buildMonitor(g, screenTexture) {
  const m = new THREE.Group();
  const sw = 0.62;
  const sh = 0.35;
  const cx = DESK.x - 0.1;
  const cy = DESK.top + 0.4;
  const cz = DESK.z - 0.16;

  const shell = std('#1c1b1a', 0.4, 0.3);
  const bezel = rbox(sw + 0.024, sh + 0.024, 0.022, 0.006, shell);
  bezel.position.set(cx, cy, cz);
  m.add(bezel);
  const back = rbox(sw * 0.6, sh * 0.6, 0.05, 0.02, shell);
  back.position.set(cx, cy - 0.01, cz - 0.03);
  m.add(back);
  const neck = box(0.05, 0.22, 0.03, std('#3a3735', 0.35, 0.6));
  neck.position.set(cx, DESK.top + 0.13, cz - 0.06);
  m.add(neck);
  const foot = rbox(0.24, 0.012, 0.16, 0.006, std('#3a3735', 0.35, 0.6));
  foot.position.set(cx, DESK.top + 0.006, cz - 0.04);
  m.add(foot);

  const onMat = new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false });
  const offMat = new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: 0.15, metalness: 0.4 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), onMat);
  screen.position.set(cx, cy, cz + 0.0115);
  m.add(screen);

  // Screen light spilling onto the desk and wall.
  const light = new THREE.PointLight('#cfe0ff', 0.9, 2.2, 1.6);
  light.position.set(cx, cy, cz + 0.35);
  m.add(light);

  g.add(m);
  return {
    group: m,
    screen,
    center: new THREE.Vector3(cx, cy, cz + 0.0115),
    size: { w: sw, h: sh },
    setPower(on) {
      screen.material = on ? onMat : offMat;
      light.visible = on;
    },
  };
}

// A tall tower with an oval light ring on the front, in the spirit of
// a gaming pre-built. Click it to toggle the monitor.
function buildPC(g) {
  const pc = new THREE.Group();
  const w = 0.22;
  const h = 0.48;
  const d = 0.46;
  const px = DESK.x + 0.74;
  const pz = DESK.z - 0.05;

  const caseMat = std('#e9e7e3', 0.35, 0.1);
  const sideMat = std('#2a2a2c', 0.3, 0.5);
  const body = rbox(w, h, d, 0.05, caseMat);
  body.position.y = h / 2;
  pc.add(body);
  // Dark side panel with the vent shape.
  const side = rbox(0.01, h * 0.78, d * 0.72, 0.03, sideMat);
  side.position.set(-w / 2 - 0.002, h / 2, -0.01);
  pc.add(side);

  // Light ring on the front face.
  const ringMat = new THREE.MeshStandardMaterial({
    color: '#1a1a1a', emissive: '#7fd6ff', emissiveIntensity: 2.2, roughness: 0.4,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.008, 12, 64), ringMat);
  ring.scale.set(0.8, 1.35, 1);
  ring.position.set(0, h * 0.55, d / 2 + 0.002);
  pc.add(ring);
  const frontPlate = rbox(w * 0.78, h * 0.86, 0.012, 0.03, std('#1f1f21', 0.35, 0.3));
  frontPlate.position.set(0, h / 2, d / 2 - 0.004);
  pc.add(frontPlate);

  // Power button.
  const btnMat = new THREE.MeshStandardMaterial({
    color: '#222', emissive: '#ffffff', emissiveIntensity: 1.2, roughness: 0.3,
  });
  const btn = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 20), btnMat);
  btn.rotation.x = Math.PI / 2;
  btn.position.set(0, h * 0.2, d / 2 + 0.004);
  pc.add(btn);

  const glow = glowSprite('127,214,255', 0.55, 0.45);
  glow.position.set(0, h * 0.55, d / 2 + 0.05);
  pc.add(glow);

  const light = new THREE.PointLight('#7fd6ff', 0.35, 1.2, 2);
  light.position.set(0, h * 0.5, d / 2 + 0.15);
  pc.add(light);

  pc.position.set(px, DESK.top, pz);
  g.add(pc);

  return {
    group: pc,
    setPower(on) {
      ringMat.emissiveIntensity = on ? 2.2 : 0;
      btnMat.emissiveIntensity = on ? 1.2 : 0;
      glow.visible = on;
      light.visible = on;
    },
    setHighlight(on) {
      caseMat.emissive.set(on ? '#2a2520' : '#000000');
    },
  };
}

// Chunky mechanical keyboard with an accent escape and enter key.
function buildKeyboard(g) {
  const kb = new THREE.Group();
  const base = rbox(0.44, 0.03, 0.15, 0.008, std('#d9d3c9', 0.55));
  base.position.y = 0.015;
  kb.add(base);
  const capGeo = new THREE.BoxGeometry(0.022, 0.016, 0.022);
  const capMat = std('#f3efe8', 0.6);
  const accent = std('#d97757', 0.55);
  const dark = std('#5c5650', 0.6);
  const rows = [15, 14, 13, 12];
  const count = rows.reduce((a, b) => a + b, 0);
  const keys = new THREE.InstancedMesh(capGeo, capMat, count);
  keys.castShadow = true;
  let i = 0;
  const m4 = new THREE.Matrix4();
  rows.forEach((n, r) => {
    for (let k = 0; k < n; k++) {
      const x = -0.2 + k * 0.0268 + r * 0.007;
      const zz = -0.05 + r * 0.027;
      m4.makeTranslation(x, 0.037, zz);
      keys.setMatrixAt(i++, m4);
    }
  });
  kb.add(keys);
  const esc = box(0.022, 0.017, 0.022, accent);
  esc.position.set(-0.2, 0.038, -0.077);
  kb.add(esc);
  const space = box(0.13, 0.016, 0.022, dark);
  space.position.set(-0.02, 0.037, 0.058);
  kb.add(space);
  const enter = box(0.034, 0.017, 0.022, accent);
  enter.position.set(0.19, 0.038, -0.023);
  kb.add(enter);
  kb.position.set(DESK.x - 0.1, DESK.top + 0.006, DESK.z + 0.2);
  kb.rotation.y = 0.03;
  g.add(kb);
}

function buildMouse(g) {
  const geo = new THREE.SphereGeometry(0.03, 24, 16);
  geo.scale(1, 0.5, 1.6);
  const m = mesh(geo, std('#1f1e1d', 0.35));
  m.position.set(DESK.x + 0.33, DESK.top + 0.018, DESK.z + 0.2);
  m.rotation.y = -0.15;
  g.add(m);
}

function buildMug(g) {
  const mug = new THREE.Group();
  const mat = std('#f4efe6', 0.5);
  const body = mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.09, 28), mat);
  body.position.y = 0.045;
  mug.add(body);
  const handle = mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 20, Math.PI), mat);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.038, 0.045, 0);
  mug.add(handle);
  const coffee = mesh(new THREE.CircleGeometry(0.034, 24), std('#3b2416', 0.3));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.08;
  mug.add(coffee);
  mug.position.set(DESK.x - 0.62, DESK.top, DESK.z + 0.2);
  g.add(mug);
}

function buildDeskLamp(g) {
  const lamp = new THREE.Group();
  const metal = std('#d97757', 0.45, 0.25);
  const base = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 28), metal);
  base.position.y = 0.01;
  lamp.add(base);
  const arm1 = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 10), metal);
  arm1.position.set(0.04, 0.18, 0);
  arm1.rotation.z = -0.25;
  lamp.add(arm1);
  const arm2 = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 10), metal);
  arm2.position.set(0.18, 0.39, 0);
  arm2.rotation.z = -1.15;
  lamp.add(arm2);
  const shade = mesh(new THREE.ConeGeometry(0.07, 0.11, 28, 1, true), std('#d97757', 0.45, 0.25, { side: THREE.DoubleSide }));
  shade.position.set(0.31, 0.4, 0);
  shade.rotation.z = 0.35;
  lamp.add(shade);
  const bulb = mesh(new THREE.SphereGeometry(0.022, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3dc' }), { cast: false });
  bulb.position.set(0.32, 0.37, 0);
  lamp.add(bulb);

  const spot = new THREE.SpotLight('#ffd7a8', 6, 3, 0.85, 0.6, 1.6);
  spot.position.set(0.32, 0.38, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0005;
  spot.shadow.radius = 6;
  lamp.add(spot);
  const target = new THREE.Object3D();
  target.position.set(0.45, -0.3, 0.25);
  lamp.add(target);
  spot.target = target;

  lamp.position.set(DESK.x - 0.97, DESK.top, DESK.z - 0.2);
  g.add(lamp);
  return { group: lamp, light: spot };
}

function buildFloorLamp(g) {
  const lamp = new THREE.Group();
  const metal = std('#2b2724', 0.5, 0.4);
  const base = mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 32), metal);
  base.position.y = 0.015;
  lamp.add(base);
  const pole = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 12), metal);
  pole.position.y = 0.76;
  lamp.add(pole);
  const shadeMat = new THREE.MeshStandardMaterial({
    color: '#f3e7d3', emissive: '#ffcf96', emissiveIntensity: 0.55, roughness: 0.9,
    side: THREE.DoubleSide, transparent: true, opacity: 0.96,
  });
  const shade = mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.3, 36, 1, true), shadeMat, { cast: false });
  shade.position.y = 1.58;
  lamp.add(shade);
  const light = new THREE.PointLight('#ffc98a', 3.2, 5, 1.6);
  light.position.y = 1.5;
  lamp.add(light);
  const glow = glowSprite('255,200,140', 1.4, 0.35);
  glow.position.y = 1.58;
  lamp.add(glow);
  lamp.position.set(-ROOM.w / 2 + 0.45, 0, ROOM.back + 0.45);
  g.add(lamp);
  return { group: lamp, light };
}

function buildChair(g) {
  const chair = new THREE.Group();
  const fabric = std('#3c3a38', 0.95);
  const metal = std('#2b2724', 0.4, 0.6);
  const seat = rbox(0.5, 0.08, 0.48, 0.03, fabric);
  seat.position.y = 0.48;
  chair.add(seat);
  const back = rbox(0.46, 0.5, 0.06, 0.03, fabric);
  back.position.set(0, 0.8, 0.24);
  back.rotation.x = -0.12;
  chair.add(back);
  const post = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 12), metal);
  post.position.y = 0.26;
  chair.add(post);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = box(0.3, 0.025, 0.04, metal);
    spoke.position.set(Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15);
    spoke.rotation.y = -a;
    chair.add(spoke);
    const wheel = mesh(new THREE.SphereGeometry(0.025, 10, 8), metal);
    wheel.position.set(Math.cos(a) * 0.29, 0.025, Math.sin(a) * 0.29);
    chair.add(wheel);
  }
  chair.position.set(DESK.x - 0.05, 0, DESK.z + 0.95);
  chair.rotation.y = 0.25;
  g.add(chair);
}
