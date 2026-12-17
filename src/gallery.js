// Photo wall on the back wall, left of the window. Photos are arranged into balanced, justified
// rows, so adding or removing a photo in config.js re-flows the wall.
import * as THREE from 'three';
import { box, mesh, std } from './util.js';
import { woodGrain } from './textures.js';
import { ROOM, wallWash } from './room.js';

export const GALLERY = {
  x: -3.15,
  y: 1.62,
  w: 2.5,
  h: 1.45,
  gap: 0.1,
};

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Split items into `k` consecutive rows with near-equal total aspect.
function partition(aspects, k) {
  const total = aspects.reduce((a, b) => a + b, 0);
  const rows = [];
  let row = [];
  let acc = 0;
  let remainingRows = k;
  let remainingTotal = total;
  aspects.forEach((a, i) => {
    const target = remainingTotal / remainingRows;
    const left = aspects.length - i;
    if (row.length && remainingRows > 1 && (acc + a / 2 > target || left < remainingRows)) {
      rows.push(row);
      remainingTotal -= acc;
      remainingRows -= 1;
      row = [];
      acc = 0;
    }
    row.push(i);
    acc += a;
  });
  rows.push(row);
  return rows;
}

export function layoutPhotos(aspects, W, H, gap) {
  let best = null;
  for (let k = 1; k <= aspects.length; k++) {
    const rows = partition(aspects, k);
    const heights = rows.map((r) => (W - gap * (r.length - 1)) / r.reduce((s, i) => s + aspects[i], 0));
    const total = heights.reduce((a, b) => a + b, 0) + gap * (rows.length - 1);
    const scale = Math.min(1, H / total);
    const spread = Math.max(...heights) / Math.min(...heights);
    // Prefer layouts that fill the wall, with rows of similar height.
    const coverage = (total * scale * W * scale) / (W * H);
    const score = coverage - (spread - 1) * 0.5;
    if (!best || score > best.score) best = { rows, heights, total, scale, score };
  }
  // Place rows, centred both ways.
  const out = [];
  const s = best.scale;
  const totalH = best.total * s;
  let y = totalH / 2;
  best.rows.forEach((row, r) => {
    const h = best.heights[r] * s;
    const rowW = row.reduce((acc, i) => acc + aspects[i] * h, 0) + gap * s * (row.length - 1);
    let x = -rowW / 2;
    for (const i of row) {
      const w = aspects[i] * h;
      out[i] = { x: x + w / 2, y: y - h / 2, w, h };
      x += w + gap * s;
    }
    y -= h + gap * s;
  });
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
  const list = photos
    .map((p, i) => ({ ...p, img: imgs[i] }))
    .filter((p) => p.img);

  const frameW = 0.022;
  const aspects = list.map((p) => (p.img.width + 0) / p.img.height);
  // Reserve frame width so the outer edges stay inside the wall area.
  const slots = layoutPhotos(aspects, GALLERY.w, GALLERY.h, GALLERY.gap);

  const darkFrame = std('#24211f', 0.5, 0.2);
  const oakFrame = std('#ffffff', 0.6, 0, { map: woodGrain('#b98a5e', 31) });
  const matBoard = std('#f7f3ec', 0.95, 0, { emissive: '#f7f3ec', emissiveIntensity: 0.25 });

  const photosOut = [];
  list.forEach((p, i) => {
    const s = slots[i];
    const tex = new THREE.Texture(p.img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;

    const item = new THREE.Group();
    item.position.set(s.x, s.y, 0);
    const useMat = i % 3 === 1;
    const frameMat = i % 2 === 0 ? darkFrame : oakFrame;
    const fb = box(s.w, s.h, 0.03, frameMat);
    fb.position.z = 0.015;
    item.add(fb);
    const inset = useMat ? frameW + 0.028 : frameW;
    if (useMat) {
      const m = mesh(new THREE.PlaneGeometry(s.w - frameW * 2, s.h - frameW * 2), matBoard, { cast: false });
      m.position.z = 0.0305;
      item.add(m);
    }
    const pw = s.w - inset * 2;
    const ph = s.h - inset * 2;
    // Cover-fit the photo into its opening.
    const imgAspect = p.img.width / p.img.height;
    const holeAspect = pw / ph;
    if (imgAspect > holeAspect) {
      tex.repeat.set(holeAspect / imgAspect, 1);
      tex.offset.set((1 - tex.repeat.x) / 2, 0);
    } else {
      tex.repeat.set(1, imgAspect / holeAspect);
      tex.offset.set(0, (1 - tex.repeat.y) / 2);
    }
    // A touch of emissive keeps photos bright and true to colour in the dim room.
    const photo = mesh(new THREE.PlaneGeometry(pw, ph), std('#ffffff', 0.5, 0, {
      map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.45,
    }), { cast: false });
    photo.position.z = 0.031;
    item.add(photo);
    item.userData.hotspot = { type: 'photo', index: photosOut.length };
    g.add(item);
    photosOut.push({ ...p, object: item });
  });

  // Invisible hit area so the whole wall section is clickable.
  const hit = new THREE.Mesh(
    new THREE.PlaneGeometry(GALLERY.w + 0.3, GALLERY.h + 0.3),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hit.position.z = 0.01;
  hit.userData.hotspot = { type: 'gallery' };
  g.add(hit);

  return {
    group: g,
    photos: photosOut,
    center: new THREE.Vector3(GALLERY.x, GALLERY.y, ROOM.back),
    size: { w: GALLERY.w + 0.2, h: GALLERY.h + 0.2 },
  };
}
