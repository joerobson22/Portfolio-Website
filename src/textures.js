// Procedural canvas textures, so the room needs no image assets of its own.
import * as THREE from 'three';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, { repeat, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// Seeded random so the room looks the same on every visit.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function woodFloor() {
  const [c, g] = canvas(1024, 1024);
  const r = rng(7);
  const planks = 8;
  const pw = c.width / planks;
  for (let i = 0; i < planks; i++) {
    let y = -r() * 512;
    while (y < c.height) {
      const len = 380 + r() * 420;
      const l = 58 + r() * 8;
      g.fillStyle = `hsl(28, ${26 + r() * 8}%, ${l}%)`;
      g.fillRect(i * pw, y, pw, len);
      // Grain.
      g.globalAlpha = 0.08;
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = r() > 0.5 ? '#5a3a1e' : '#f3d8b4';
        g.lineWidth = 1 + r() * 2;
        const x = i * pw + r() * pw;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + (r() - 0.5) * 10, y + len * 0.3, x + (r() - 0.5) * 10, y + len * 0.6, x, y + len);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(60,35,15,0.55)';
      g.fillRect(i * pw, y, pw, 2);
      y += len;
    }
    g.fillStyle = 'rgba(60,35,15,0.5)';
    g.fillRect(i * pw, 0, 2, c.height);
  }
  return toTexture(c, { repeat: [2, 2] });
}

export function woodGrain(base = '#8a5a3b', seed = 3) {
  const [c, g] = canvas(512, 512);
  const r = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  g.globalAlpha = 0.12;
  for (let k = 0; k < 90; k++) {
    g.strokeStyle = r() > 0.5 ? '#2a170b' : '#f0c9a0';
    g.lineWidth = 1 + r() * 3;
    const y = r() * 512;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(170, y + (r() - 0.5) * 30, 340, y + (r() - 0.5) * 30, 512, y);
    g.stroke();
  }
  g.globalAlpha = 1;
  return toTexture(c, { repeat: [1, 1] });
}

// Dusk sky and city silhouettes, drawn in layers for some depth.
export function cityscape() {
  const [c, g] = canvas(2048, 1024);
  const r = rng(42);
  const sky = g.createLinearGradient(0, 0, 0, c.height);
  sky.addColorStop(0, '#1f2540');
  sky.addColorStop(0.45, '#4a4566');
  sky.addColorStop(0.72, '#c9826a');
  sky.addColorStop(0.86, '#efb58a');
  sky.addColorStop(1, '#f3c79e');
  g.fillStyle = sky;
  g.fillRect(0, 0, c.width, c.height);

  // A few early stars.
  for (let i = 0; i < 80; i++) {
    g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`;
    g.fillRect(r() * c.width, r() * c.height * 0.35, 2, 2);
  }

  const layers = [
    { base: 0.62, h: [0.06, 0.2], color: '#6b5a72', lit: 0.0 },
    { base: 0.72, h: [0.1, 0.32], color: '#3e3650', lit: 0.08 },
    { base: 0.84, h: [0.12, 0.42], color: '#231f31', lit: 0.22 },
  ];
  for (const L of layers) {
    let x = -20;
    while (x < c.width) {
      const w = 60 + r() * 140;
      const h = (L.h[0] + r() * (L.h[1] - L.h[0])) * c.height;
      const top = L.base * c.height - h;
      g.fillStyle = L.color;
      g.fillRect(x, top, w, c.height - top);
      if (r() > 0.75) g.fillRect(x + w * 0.4, top - 30, 4, 30); // antenna
      if (L.lit > 0) {
        for (let wy = top + 12; wy < c.height - 10; wy += 18) {
          for (let wx = x + 8; wx < x + w - 10; wx += 14) {
            if (r() < L.lit) {
              g.fillStyle = r() > 0.3 ? 'rgba(255,205,140,0.9)' : 'rgba(220,235,255,0.7)';
              g.fillRect(wx, wy, 6, 8);
            }
          }
        }
      }
      x += w + r() * 10;
    }
  }
  return toTexture(c);
}

// Football: white panels with dark pentagons, wrapped on a sphere.
export function football() {
  const [c, g] = canvas(1024, 512);
  g.fillStyle = '#f4f1ea';
  g.fillRect(0, 0, 1024, 512);
  const pent = (cx, cy, rad) => {
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    g.closePath();
    g.fill();
  };
  g.fillStyle = '#1f1e1d';
  for (let row = 0; row < 4; row++) {
    const y = 64 + row * 128;
    const rad = row === 0 || row === 3 ? 34 : 46;
    for (let col = 0; col < 6; col++) {
      const x = col * 170 + (row % 2 ? 85 : 0) + 40;
      pent(x, y, rad);
    }
  }
  g.strokeStyle = 'rgba(0,0,0,0.18)';
  g.lineWidth = 3;
  for (let x = 0; x < 1024; x += 85) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 40, 512);
    g.stroke();
  }
  return toTexture(c);
}

// Small framed card for the Teenage Cancer Trust fundraiser.
export function fundraiserCard() {
  const [c, g] = canvas(512, 640);
  g.fillStyle = '#faf7f2';
  g.fillRect(0, 0, 512, 640);
  g.strokeStyle = '#d9d2c5';
  g.lineWidth = 4;
  g.strokeRect(28, 28, 456, 584);
  g.fillStyle = '#6b3fa0';
  g.beginPath();
  // Awareness ribbon.
  const cx = 256;
  g.lineWidth = 26;
  g.strokeStyle = '#6b3fa0';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - 70, 300);
  g.bezierCurveTo(cx - 20, 230, cx + 60, 120, cx, 90);
  g.bezierCurveTo(cx - 60, 120, cx + 20, 230, cx + 70, 300);
  g.stroke();
  g.textAlign = 'center';
  g.fillStyle = '#1f1e1d';
  g.font = '600 92px Inter, system-ui, sans-serif';
  g.fillText('£3,000', cx, 420);
  g.font = '500 30px Inter, system-ui, sans-serif';
  g.fillStyle = '#6b6560';
  g.fillText('raised for', cx, 470);
  g.fillStyle = '#1f1e1d';
  g.font = '600 34px Inter, system-ui, sans-serif';
  g.fillText('Teenage Cancer Trust', cx, 520);
  return toTexture(c);
}

// A soft radial blob used for fake light pools and glows.
export function glow(color = '255,200,140') {
  const [c, g] = canvas(256, 256);
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, `rgba(${color},0.9)`);
  grd.addColorStop(0.4, `rgba(${color},0.35)`);
  grd.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return toTexture(c);
}

// Woven rug.
export function rug() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#e9e1d3';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(120,100,80,0.10)';
  for (let i = 0; i < 512; i += 4) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 512);
    g.stroke();
  }
  g.strokeStyle = '#c96f50';
  g.lineWidth = 6;
  g.strokeRect(34, 34, 444, 444);
  g.strokeStyle = 'rgba(201,111,80,0.5)';
  g.lineWidth = 2;
  g.strokeRect(50, 50, 412, 412);
  return toTexture(c);
}

// Canvas the monitor shows from across the room.
export function createScreenCanvas() {
  const [c, g] = canvas(1280, 720);
  const tex = toTexture(c);
  return { canvas: c, ctx: g, texture: tex };
}
