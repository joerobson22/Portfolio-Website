// Photo wall on the back wall, left of the window: polaroids pinned up at
// slightly random spots and angles. Adding or removing a photo in config.js
// re-flows the wall; the scatter is seeded, so it looks the same each visit.
import * as THREE from 'three';
import { mesh, std } from './util.js';
import { rng } from './textures.js';
import { ROOM, wallWash } from './room.js';

export const GALLERY = {
  x: -3.15,
  y: 1.62,
  w: 2.6,
  h: 1.5,
};

// Polaroid proportions: square photo, thicker bottom strip.
const CARD_W = 0.27;
const CARD_H = CARD_W * 1.19;

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Draw one polaroid (paper, cropped photo, handwritten-style caption).
function polaroidTexture(img, caption) {
  const W = 512;
  const H = Math.round(W * 1.19);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#f4efe6';
  g.fillRect(0, 0, W, H);
  const pad = 28;
  const side = W - pad * 2;
  // Cover-crop to a square, biased up a little to keep faces in.
  const s = Math.max(side / img.width, side / img.height);
  const iw = img.width * s;
  const ih = img.height * s;
  g.save();
  g.beginPath();
  g.rect(pad, pad, side, side);
  g.clip();
  g.drawImage(img, pad + (side - iw) / 2, pad + (side - ih) * 0.35, iw, ih);
  g.restore();
  // Faint inner shadow on the photo edge.
  g.strokeStyle = 'rgba(0,0,0,0.12)';
  g.lineWidth = 2;
  g.strokeRect(pad, pad, side, side);
  if (caption) {
    g.fillStyle = '#3a342e';
    let size = 30;
    g.font = `italic 500 ${size}px Inter, system-ui, sans-serif`;
    while (g.measureText(caption).width > side && size > 16) {
      size -= 2;
      g.font = `italic 500 ${size}px Inter, system-ui, sans-serif`;
    }
    g.textAlign = 'center';
    g.fillText(caption, W / 2, pad + side + (H - pad - side) / 2 + size * 0.35);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Jittered grid: even coverage, but nothing lines up.
export function scatter(count, W, H, seed = 11) {
  const r = rng(seed);
  const cols = Math.max(1, Math.round(Math.sqrt((count * W) / H)));
  const rows = Math.ceil(count / cols);
  const cw = W / cols;
  const ch = H / rows;
  const out = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? count - row * cols : cols;
    const col = i % cols;
    // Centre a short last row.
    const offset = ((cols - inRow) * cw) / 2;
    out.push({
      x: -W / 2 + offset + cw * (col + 0.5) + (r() - 0.5) * cw * 0.32,
      y: H / 2 - ch * (row + 0.5) + (r() - 0.5) * ch * 0.28,
      rot: (r() - 0.5) * 0.26,
      z: r() * 0.004,
    });
  }
  return out;
}

export async function buildGallery(scene, photos, manager) {
  const g = new THREE.Group();
  g.position.set(GALLERY.x, GALLERY.y, ROOM.back + 0.002);
  scene.add(g);
  wallWash(scene, GALLERY.x, ROOM.h - 0.05, ROOM.back + 0.9, GALLERY.y - 0.2, { intensity: 9, angle: 0.7 });

  manager.itemStart('gallery');
  const imgs = await Promise.all(photos.map((p) => loadImage(p.src)));
  manager.itemEnd('gallery');
  const list = photos.map((p, i) => ({ ...p, img: imgs[i] })).filter((p) => p.img);

  const cells = scatter(list.length, GALLERY.w - CARD_W, GALLERY.h - CARD_H);
  const cols = Math.max(1, Math.round(Math.sqrt((list.length * GALLERY.w) / GALLERY.h)));
  // Shrink cards a little if there are lots of photos.
  const fit = Math.min(1, (GALLERY.w / cols) / (CARD_W * 1.15));

  const cardGeo = new THREE.PlaneGeometry(CARD_W * fit, CARD_H * fit);
  const backGeo = new THREE.PlaneGeometry(CARD_W * fit, CARD_H * fit);
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35, depthWrite: false });
  const pinGeo = new THREE.SphereGeometry(0.011, 14, 10);
  const pinColors = ['#b8463b', '#d8c3a5', '#3f5a7a', '#c9a65b'];
  const r = rng(5);

  const photosOut = [];
  list.forEach((p, i) => {
    const cell = cells[i];
    const item = new THREE.Group();
    item.position.set(cell.x, cell.y, 0.004 + cell.z);
    item.rotation.z = cell.rot;

    // Soft drop shadow, offset down and right.
    const sh = new THREE.Mesh(backGeo, shadowMat);
    sh.position.set(0.008, -0.01, -0.002);
    item.add(sh);

    // A little emissive keeps the paper bright in the dark room.
    const tex = polaroidTexture(p.img, p.caption);
    const card = mesh(cardGeo, std('#ffffff', 0.85, 0, {
      map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.35,
    }), { cast: false });
    item.add(card);

    // Push pin at the top centre.
    const pin = mesh(pinGeo, std(pinColors[Math.floor(r() * pinColors.length)], 0.35, 0.2), { cast: false });
    pin.scale.set(1, 1, 0.6);
    pin.position.set((r() - 0.5) * 0.02, (CARD_H * fit) / 2 - 0.02, 0.008);
    item.add(pin);

    item.userData.hotspot = { type: 'photo', index: photosOut.length };
    g.add(item);
    photosOut.push({ ...p, object: item });
  });

  // Invisible hit area so the whole section of wall is clickable.
  const hit = new THREE.Mesh(
    new THREE.PlaneGeometry(GALLERY.w + 0.2, GALLERY.h + 0.2),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hit.userData.hotspot = { type: 'gallery' };
  g.add(hit);

  return {
    group: g,
    photos: photosOut,
    center: new THREE.Vector3(GALLERY.x, GALLERY.y, ROOM.back),
    size: { w: GALLERY.w + 0.15, h: GALLERY.h + 0.15 },
  };
}
