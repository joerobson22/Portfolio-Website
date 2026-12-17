import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/RoundedBoxGeometry.js';

export function mesh(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export function box(w, h, d, mat, opts) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat, opts);
}

export function rbox(w, h, d, radius, mat, opts) {
  return mesh(new RoundedBoxGeometry(w, h, d, 3, radius), mat, opts);
}

export function std(color, roughness = 0.7, metalness = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

export const ease = {
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outBack: (t) => {
    const c1 = 1.4;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

// Minimal tween runner, ticked from the render loop.
const tweens = new Set();

export function tween(duration, onUpdate, { easing = ease.inOutCubic, onDone } = {}) {
  const t = { start: performance.now(), duration, onUpdate, easing, onDone, cancelled: false };
  tweens.add(t);
  onUpdate(0, 0);
  return {
    cancel() {
      t.cancelled = true;
      tweens.delete(t);
    },
  };
}

export function tickTweens(now) {
  for (const t of tweens) {
    const raw = Math.min(1, (now - t.start) / Math.max(1, t.duration));
    t.onUpdate(t.easing(raw), raw);
    if (raw >= 1) {
      tweens.delete(t);
      if (!t.cancelled && t.onDone) t.onDone();
    }
  }
}

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
