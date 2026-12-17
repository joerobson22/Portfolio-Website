import * as THREE from 'three';
import { buildRoom, buildLights, ROOM } from './room.js';
import { buildDesk } from './desk.js';
import { buildShelves } from './shelves.js';
import { buildGallery } from './gallery.js';
import { createScreenCanvas } from './textures.js';
import { loadProjects, renderProjectList, drawScreen } from './projects.js';
import { tween, tickTweens, ease, reducedMotion } from './util.js';
import { unlockAudio, click, whoosh, isMuted, setMuted } from './audio.js';
import { LINKS, PHOTOS, SHELF_CAPTIONS, ABOUT } from './config.js';

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------------
// Renderer, scene, camera
// ---------------------------------------------------------------------------
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch {
    return false;
  }
}

if (!webglAvailable()) {
  $('loader').innerHTML = `<div class="loader-name">Joe Robson</div>
    <p class="loader-error">Your browser can't show the 3D room.
    <a href="${LINKS.classic}">View the simple version</a> instead.</p>`;
  throw new Error('WebGL2 unavailable');
}

const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.05, 60);

const manager = new THREE.LoadingManager();
const screenCanvas = createScreenCanvas();

buildRoom(scene);
buildLights(scene, renderer);
const desk = buildDesk(scene, screenCanvas.texture);
const shelves = buildShelves(scene);
let gallery = null;

desk.monitor.group.userData.hotspot = { type: 'monitor' };
desk.pc.group.userData.hotspot = { type: 'pc' };
shelves.group.userData.hotspot = { type: 'shelves' };

// ---------------------------------------------------------------------------
// Views. Each zoomed view frames a flat target face-on; the overview sits
// up and to the right with a slight tilt so the room reads in depth.
// ---------------------------------------------------------------------------
const OVERVIEW_TARGET = new THREE.Vector3(0, 1.05, 0);
const OVERVIEW_DIR = new THREE.Vector3(0.12, 0.36, 1).normalize();

// Corners of the room box (with its slab and wall thickness).
const ROOM_CORNERS = [];
for (const x of [-ROOM.w / 2 - ROOM.thick, ROOM.w / 2 + ROOM.thick]) {
  for (const y of [-0.22, ROOM.h]) {
    for (const z of [ROOM.back - ROOM.thick, ROOM.back + ROOM.d]) ROOM_CORNERS.push(new THREE.Vector3(x, y, z));
  }
}

function fitDistance(w, h) {
  const v = THREE.MathUtils.degToRad(camera.fov);
  const tan = Math.tan(v / 2);
  return Math.max(h / 2 / tan, w / 2 / (tan * camera.aspect));
}

// Step the camera back until the whole room fits, leaving room for the
// top bar and caption. Works for any screen shape.
const probe = new THREE.PerspectiveCamera();
const tmp = new THREE.Vector3();
function overviewPose() {
  probe.copy(camera);
  const top = 1 - (2 * 96) / window.innerHeight;
  const bottom = -1 + (2 * 40) / window.innerHeight;
  let d = 3;
  for (; d < 40; d += 0.1) {
    probe.position.copy(OVERVIEW_TARGET).addScaledVector(OVERVIEW_DIR, d);
    probe.lookAt(OVERVIEW_TARGET);
    probe.updateMatrixWorld();
    const fits = ROOM_CORNERS.every((c) => {
      tmp.copy(c).project(probe);
      return Math.abs(tmp.x) < 0.94 && tmp.y < top && tmp.y > bottom;
    });
    if (fits) break;
  }
  return {
    pos: OVERVIEW_TARGET.clone().addScaledVector(OVERVIEW_DIR, d),
    target: OVERVIEW_TARGET.clone(),
  };
}

// Frame a flat target face-on, inside the space between the top bar and
// the bottom controls.
// On narrow screens the camera can't back far enough to fit a wall (it would
// pass through the opposite wall), so it stops short and the view can be
// dragged sideways instead.
function facePose(center, normal, size, margin = 1.06, maxD = Infinity) {
  const usable = Math.max(0.5, (window.innerHeight - 2 * 92) / window.innerHeight);
  const fitH = fitDistance(0, size.h / usable) * margin;
  const d = Math.min(maxD, Math.max(fitDistance(size.w, 0) * margin, fitH));
  const visibleW = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect;
  const right = new THREE.Vector3().crossVectors(normal.clone().negate(), new THREE.Vector3(0, 1, 0)).normalize();
  return {
    pos: center.clone().addScaledVector(normal, d),
    target: center.clone(),
    right,
    panMax: Math.max(0, (size.w - visibleW) / 2 + 0.06),
    unitsPerPx: visibleW / window.innerWidth,
  };
}

function poseFor(view) {
  switch (view) {
    case 'monitor':
      return facePose(desk.monitor.center, new THREE.Vector3(0, 0, 1), { w: desk.monitor.size.w, h: desk.monitor.size.h }, 1.04);
    case 'gallery':
      return facePose(gallery.center, new THREE.Vector3(1, 0, 0), gallery.size, 1.04, ROOM.w - 0.6);
    case 'shelves':
      return facePose(shelves.center, new THREE.Vector3(-1, 0, 0), shelves.size, 1.04, ROOM.w - 0.9);
    default:
      return overviewPose();
  }
}

const camState = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
let view = 'overview';
let moving = false;
let camTween = null;

// Sideways drag along a wall, for screens too narrow to show all of it.
const pan = { value: 0, max: 0, right: new THREE.Vector3(), unitsPerPx: 0 };
const lookAt = new THREE.Vector3();

function applyCamera(parallax = { x: 0, y: 0 }) {
  camera.position.copy(camState.pos);
  lookAt.copy(camState.target);
  if (view === 'overview' && !moving) {
    camera.position.x += parallax.x * 0.35;
    camera.position.y += parallax.y * 0.18;
  }
  if (pan.value) {
    camera.position.addScaledVector(pan.right, pan.value);
    lookAt.addScaledVector(pan.right, pan.value);
  }
  camera.lookAt(lookAt);
}

function setPanFrom(pose) {
  pan.value = 0;
  pan.max = pose.panMax || 0;
  pan.unitsPerPx = pose.unitsPerPx || 0;
  if (pose.right) pan.right.copy(pose.right);
}

function goTo(next, { instant = false } = {}) {
  if (next === 'gallery' && !gallery) return;
  const from = { pos: camState.pos.clone(), target: camState.target.clone() };
  const to = poseFor(next);
  const prev = view;
  view = next;
  closeCaption();
  hideScreen();
  document.body.classList.toggle('zoomed', next !== 'overview');
  $('back').hidden = next === 'overview';
  document.querySelectorAll('.nav-btn[data-view]').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === next);
  });
  if (camTween) camTween.cancel();
  if (instant || reducedMotion) {
    setPanFrom(to);
    camState.pos.copy(to.pos);
    camState.target.copy(to.target);
    moving = false;
    arrived(next);
    return;
  }
  if (prev !== next) whoosh();
  moving = true;
  // Fold the current parallax and pan offsets in so the move starts where we are.
  from.pos.copy(camera.position);
  from.target.copy(lookAt);
  setPanFrom(to);
  camTween = tween(1100, (t) => {
    camState.pos.lerpVectors(from.pos, to.pos, t);
    camState.target.lerpVectors(from.target, to.target, t);
  }, {
    easing: ease.inOutCubic,
    onDone: () => {
      moving = false;
      parallax.x = parallax.tx = 0;
      parallax.y = parallax.ty = 0;
      arrived(next);
    },
  });
}

function arrived(v) {
  if (v === 'monitor') showScreen();
  const swipe = pan.max > 0 ? ' Drag sideways to see more.' : '';
  if (v === 'shelves') setCaption('', (canHover ? 'Hover over something to pick it up.' : 'Tap something to pick it up.') + swipe);
  if (v === 'gallery') setCaption('', (canHover ? 'Click a photo to open it.' : 'Tap a photo to open it.') + swipe);
}

// ---------------------------------------------------------------------------
// Monitor and PC
// ---------------------------------------------------------------------------
let powered = true;
const canHover = window.matchMedia('(hover: hover)').matches;
const screenEl = $('screen');

function setPower(on) {
  powered = on;
  desk.monitor.setPower(on);
  desk.pc.setPower(on);
  click(on);
  $('screen-off').hidden = on;
  $('screen-scroll').hidden = !on;
}

function showScreen() {
  screenEl.hidden = false;
  syncScreen();
  requestAnimationFrame(() => screenEl.classList.add('show'));
}

function hideScreen() {
  screenEl.classList.remove('show');
  screenEl.hidden = true;
}

const corner = new THREE.Vector3();
function syncScreen() {
  if (screenEl.hidden) return;
  const { center, size } = desk.monitor;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    corner.set(center.x + (sx * size.w) / 2, center.y + (sy * size.h) / 2, center.z).project(camera);
    const x = ((corner.x + 1) / 2) * window.innerWidth;
    const y = ((1 - corner.y) / 2) * window.innerHeight;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const w = maxX - minX;
  screenEl.classList.toggle('sheet', w < 600);
  screenEl.style.left = `${minX}px`;
  screenEl.style.top = `${minY}px`;
  screenEl.style.width = `${w}px`;
  screenEl.style.height = `${maxY - minY}px`;
}

$('power-on').addEventListener('click', () => {
  setPower(true);
  closeCaption();
});
$('screen-close').addEventListener('click', () => goTo('overview'));

// ---------------------------------------------------------------------------
// Caption bar
// ---------------------------------------------------------------------------
const captionEl = $('caption');
function setCaption(title, body) {
  $('caption-title').textContent = title || '';
  $('caption-body').textContent = body || '';
  captionEl.classList.toggle('show', !!(title || body));
}
function closeCaption() {
  captionEl.classList.remove('show');
}

// ---------------------------------------------------------------------------
// Picking: hover and click
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
let hovered = null;
let hintShown = true;

function hotspotAt(clientX, clientY) {
  pointer.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (const hit of hits) {
    if (hit.object.isSprite) continue;
    let o = hit.object;
    while (o) {
      if (o.userData.hotspot) return { ...o.userData.hotspot, object: o };
      o = o.parent;
    }
    return null; // first solid thing with no hotspot blocks the ray
  }
  return null;
}

function sameHotspot(a, b) {
  return a && b && a.object === b.object;
}

const HINTS = {
  monitor: () => (powered
    ? ['Projects', 'Click the monitor to browse my projects.']
    : ['Monitor', 'It’s off. Click the PC to turn it on.']),
  pc: () => ['PC', powered ? 'Click to turn it off.' : 'Click to turn it on.'],
  gallery: () => ['Photos', 'Click to look closer.'],
  photo: () => (view === 'gallery' ? ['', 'Click to open the photo.'] : ['Photos', 'Click to look closer.']),
  shelves: () => (view === 'shelves' ? null : ['Shelves', 'Click to look closer.']),
};

function onHover(h) {
  if (sameHotspot(h, hovered)) return;
  hovered = h;
  document.body.classList.toggle('hovering', !!h && isClickable(h));
  if (!h) {
    if (view === 'monitor' && !powered) return;
    if (!hintShown) closeCaption();
    return;
  }
  hintShown = false;
  if (h.type === 'shelf-item') {
    const item = shelves.items.find((i) => i.id === h.id);
    item?.hop();
    const cap = SHELF_CAPTIONS[h.id];
    if (cap) setCaption(cap.title, cap.body);
    else closeCaption();
    return;
  }
  const hint = HINTS[h.type]?.();
  if (hint) setCaption(hint[0], hint[1]);
  else closeCaption();
}

function isClickable(h) {
  if (view === 'overview') return true;
  if (view === 'gallery') return h.type === 'photo';
  if (view === 'monitor') return h.type === 'pc';
  if (view === 'shelves') return false;
  return false;
}

function onClick(h) {
  if (moving) return;
  if (!h) {
    if (view !== 'overview') goTo('overview');
    return;
  }
  if (h.type === 'pc') {
    setPower(!powered);
    const hint = HINTS.pc();
    setCaption(hint[0], hint[1]);
    return;
  }
  if (view === 'overview') {
    if (h.type === 'monitor') goTo('monitor');
    else if (h.type === 'gallery' || h.type === 'photo') goTo('gallery');
    else if (h.type === 'shelves' || h.type === 'shelf-item') goTo('shelves');
    return;
  }
  if (view === 'gallery') {
    if (h.type === 'photo') openLightbox(h.index);
    else if (h.type !== 'gallery') goTo('overview');
    return;
  }
  if (view === 'shelves') {
    if (h.type === 'shelf-item') {
      // Touch screens have no hover, so a tap plays the same moment.
      hovered = null;
      onHover(h);
    } else if (h.type !== 'shelves') goTo('overview');
    return;
  }
  if (view === 'monitor' && h.type !== 'monitor') goTo('overview');
}

let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  unlockAudio();
  downAt = { x: e.clientX, y: e.clientY, pan: pan.value };
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 8) return;
  onClick(hotspotAt(e.clientX, e.clientY));
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (downAt && pan.max > 0 && !moving) {
    const v = downAt.pan - (e.clientX - downAt.x) * pan.unitsPerPx;
    pan.value = THREE.MathUtils.clamp(v, -pan.max, pan.max);
  }
  parallax.tx = (e.clientX / window.innerWidth) * 2 - 1;
  parallax.ty = (e.clientY / window.innerHeight) * 2 - 1;
  if (e.pointerType === 'mouse' && !moving) onHover(hotspotAt(e.clientX, e.clientY));
});
window.addEventListener('pointerup', () => { downAt = null; });
renderer.domElement.addEventListener('pointerleave', () => {
  parallax.tx = parallax.ty = 0;
  onHover(null);
});

// ---------------------------------------------------------------------------
// Lightbox
// ---------------------------------------------------------------------------
let lbIndex = 0;
function openLightbox(i) {
  const list = gallery.photos;
  lbIndex = (i + list.length) % list.length;
  const p = list[lbIndex];
  $('lightbox-img').src = p.src;
  $('lightbox-img').alt = p.caption || 'Photo of Joe';
  $('lightbox-cap').textContent = p.caption || '';
  $('lightbox').hidden = false;
  $('lb-close').focus({ preventScroll: true });
}
function closeLightbox() {
  $('lightbox').hidden = true;
}
$('lb-close').addEventListener('click', closeLightbox);
$('lb-prev').addEventListener('click', () => openLightbox(lbIndex - 1));
$('lb-next').addEventListener('click', () => openLightbox(lbIndex + 1));
$('lightbox').addEventListener('click', (e) => {
  if (e.target.id === 'lightbox') closeLightbox();
});

// ---------------------------------------------------------------------------
// About drawer
// ---------------------------------------------------------------------------
function renderAbout() {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const email = `${ABOUT.email.user}@${ABOUT.email.domain}`;
  $('about-body').innerHTML = `
    ${ABOUT.intro.map((p) => `<p>${p}</p>`).join('')}
    <h3>SKILLS</h3>
    <div class="chips">${ABOUT.skills.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div>
    <h3>EXPERIENCE</h3>
    ${ABOUT.experience.map((j) => `
      <div class="job">
        <div class="job-head"><span class="job-role">${esc(j.role)}</span><span class="job-when">${esc(j.when)}</span></div>
        ${j.url ? `<a class="job-org" href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">${esc(j.org)}</a>` : `<span class="job-org">${esc(j.org)}</span>`}
        <p>${esc(j.body)}</p>
      </div>`).join('')}
    <h3>CONTACT</h3>
    <p><a class="contact-link" href="mailto:${esc(email)}">${esc(email)}</a></p>
  `;
}
function openAbout() {
  $('about').hidden = false;
  document.body.classList.add('about-open');
  document.querySelector('[data-open="about"]').classList.add('active');
  $('about-close').focus({ preventScroll: true });
}
function closeAbout() {
  $('about').hidden = true;
  document.body.classList.remove('about-open');
  document.querySelector('[data-open="about"]').classList.remove('active');
}
$('about-close').addEventListener('click', closeAbout);

// ---------------------------------------------------------------------------
// Top bar, keyboard, resize
// ---------------------------------------------------------------------------
$('link-github').href = LINKS.github;
$('link-linkedin').href = LINKS.linkedin;
$('link-cv').href = LINKS.cv;

document.querySelectorAll('.nav-btn[data-view]').forEach((b) => {
  b.addEventListener('click', () => {
    unlockAudio();
    closeAbout();
    goTo(view === b.dataset.view ? 'overview' : b.dataset.view);
  });
});
document.querySelector('[data-open="about"]').addEventListener('click', () => {
  if ($('about').hidden) openAbout();
  else closeAbout();
});
$('back').addEventListener('click', () => goTo('overview'));

const soundBtn = $('sound-toggle');
const syncSound = () => {
  soundBtn.setAttribute('aria-pressed', String(isMuted()));
  soundBtn.setAttribute('aria-label', isMuted() ? 'Turn sound on' : 'Turn sound off');
  soundBtn.title = isMuted() ? 'Sound off' : 'Sound on';
};
soundBtn.addEventListener('click', () => {
  unlockAudio();
  setMuted(!isMuted());
  syncSound();
});
syncSound();

window.addEventListener('keydown', (e) => {
  if (!$('lightbox').hidden) {
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') openLightbox(lbIndex - 1);
    if (e.key === 'ArrowRight') openLightbox(lbIndex + 1);
    return;
  }
  if (e.key === 'Escape') {
    if (!$('about').hidden) closeAbout();
    else if (view !== 'overview') goTo('overview');
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (!moving) {
    const p = poseFor(view);
    setPanFrom(p);
    camState.pos.copy(p.pos);
    camState.target.copy(p.target);
  }
});

// ---------------------------------------------------------------------------
// Loop
// ---------------------------------------------------------------------------
function frame(now) {
  tickTweens(now);
  parallax.x += (parallax.tx - parallax.x) * 0.05;
  parallax.y += (parallax.ty - parallax.y) * 0.05;
  applyCamera(view === 'overview' ? { x: parallax.x, y: -parallax.y } : undefined);
  syncScreen();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
async function boot() {
  const fill = $('loader-fill');
  fill.style.width = '20%';
  renderAbout();

  const projectsReady = loadProjects().then(async (data) => {
    renderProjectList($('project-list'), data);
    await document.fonts.ready;
    await drawScreen(screenCanvas, data);
  });
  const galleryReady = buildGallery(scene, PHOTOS, manager).then((gal) => {
    gallery = gal;
    gal.group.userData.hotspot = { type: 'gallery' };
  });
  await Promise.all([
    projectsReady.then(() => { fill.style.width = '60%'; }),
    galleryReady.then(() => { fill.style.width = '85%'; }),
  ]);
  fill.style.width = '100%';

  // Warm up shaders before revealing.
  renderer.compile(scene, camera);

  const start = overviewPose();
  camState.target.copy(start.target);
  camState.pos.copy(start.pos);
  if (!reducedMotion) {
    camState.pos.addScaledVector(OVERVIEW_DIR, 2.2).add(new THREE.Vector3(1.2, 0.8, 0));
    moving = true;
    const from = camState.pos.clone();
    tween(1800, (t) => camState.pos.lerpVectors(from, start.pos, t), {
      easing: ease.outCubic,
      onDone: () => { moving = false; },
    });
  }
  requestAnimationFrame(frame);
  setTimeout(() => {
    $('loader').classList.add('done');
    setCaption('', `${canHover ? 'Click' : 'Tap'} the monitor, shelves or photos to look closer.`);
    hintShown = true;
  }, 150);
}

boot();

// Test hook: lets automated checks find objects on screen.
if (new URLSearchParams(location.search).has('debug')) {
  window.__room = {
    screenPos(obj) {
      const v = new THREE.Vector3();
      obj.getWorldPosition(v);
      v.y += 0.08;
      v.project(camera);
      return [((v.x + 1) / 2) * window.innerWidth, ((1 - v.y) / 2) * window.innerHeight];
    },
    item(id) { return this.screenPos(shelves.items.find((i) => i.id === id).object); },
    pc() { return this.screenPos(desk.pc.group); },
    photo(i) { return this.screenPos(gallery.photos[i].object); },
  };
}
