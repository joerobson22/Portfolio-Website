// Loads public GitHub repos, merges them with config, and renders them
// both into the monitor's HTML screen and onto the in-room canvas texture.
import { GITHUB_USER, REPO_OVERRIDES, EXTRA_PROJECTS, FALLBACK_REPOS } from './config.js';

const CACHE_KEY = 'room-repos-v1';
const CACHE_MS = 60 * 60 * 1000;

async function fetchRepos() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.repos;
  } catch { /* ignore bad cache */ }
  const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&type=owner&sort=created`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const data = await res.json();
  const repos = data
    .filter((r) => !r.fork && !r.private && !r.archived)
    .map((r) => ({
      name: r.name,
      year: new Date(r.created_at).getFullYear(),
      created: r.created_at,
      description: r.description,
      url: r.html_url,
      homepage: r.homepage,
      language: r.language,
    }));
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), repos })); } catch { /* full */ }
  return repos;
}

function prettify(name) {
  return name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function loadProjects() {
  let repos;
  let live = true;
  try {
    repos = await fetchRepos();
  } catch {
    live = false;
    repos = FALLBACK_REPOS.map((r) => ({
      name: r.name,
      year: r.year,
      created: `${r.year}-01-01`,
      url: `https://github.com/${GITHUB_USER}/${r.name}`,
    }));
  }
  const fromGithub = repos
    .map((r) => {
      const o = REPO_OVERRIDES[r.name.toLowerCase()] || {};
      if (o.hide) return null;
      return {
        title: o.title || prettify(r.name),
        year: o.year || r.year,
        created: r.created,
        url: o.url || r.url,
        thumb: o.thumb || null,
        tags: o.tags || r.language || '',
        description: r.description || o.description || '',
        source: 'GitHub',
        featured: !!o.featured,
      };
    })
    .filter(Boolean);
  const extras = EXTRA_PROJECTS.map((p) => ({ ...p, created: `${p.year}-06-01` }));
  const all = [...fromGithub, ...extras].sort((a, b) => b.year - a.year || (b.created > a.created ? 1 : -1));
  const byYear = new Map();
  for (const p of all) {
    if (!byYear.has(p.year)) byYear.set(p.year, []);
    byYear.get(p.year).push(p);
  }
  return { years: [...byYear.entries()], count: all.length, live };
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function initials(title) {
  return title.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

export function renderProjectList(el, data) {
  const html = data.years.map(([year, list]) => `
    <section class="year">
      <h3 class="year-label">${year}</h3>
      <div class="cards">
        ${list.map((p) => `
          <a class="card" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">
            <div class="thumb">${p.thumb
              ? `<img src="${esc(p.thumb)}" alt="" loading="lazy">`
              : `<span class="thumb-initials">${esc(initials(p.title))}</span>`}</div>
            <div class="card-body">
              <div class="card-title">${esc(p.title)}</div>
              ${p.tags ? `<div class="card-tags">${esc(p.tags)}</div>` : ''}
              ${p.description ? `<p class="card-desc">${esc(p.description)}</p>` : ''}
              <div class="card-source">${esc(p.source)} ↗</div>
            </div>
          </a>`).join('')}
      </div>
    </section>`).join('');
  el.innerHTML = html || '<p class="empty">No public projects yet.</p>';
}

// The far-away view of the screen: a tidy grid of thumbnails.
export async function drawScreen(screen, data) {
  const { canvas: c, ctx: g, texture } = screen;
  const W = c.width;
  const H = c.height;
  const draw = (imgs) => {
    g.fillStyle = '#f5f0e8';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ebe4d8';
    g.fillRect(0, 0, W, 64);
    for (const [i, col] of ['#e07a5f', '#e9c46a', '#8ab17d'].entries()) {
      g.fillStyle = col;
      g.beginPath();
      g.arc(34 + i * 26, 32, 8, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#1f1e1d';
    g.font = '600 26px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('Projects', W / 2, 41);
    g.textAlign = 'left';

    const flat = data.years.flatMap(([, l]) => l).slice(0, 8);
    const cols = 4;
    const pad = 40;
    const gap = 26;
    const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
    const ch = cw * 0.8;
    flat.forEach((p, i) => {
      const x = pad + (i % cols) * (cw + gap);
      const y = 92 + Math.floor(i / cols) * (ch + 74);
      g.fillStyle = '#e2d9cb';
      g.fillRect(x, y, cw, ch);
      const img = imgs[i];
      if (img) {
        const s = Math.max(cw / img.width, ch / img.height);
        const iw = img.width * s;
        const ih = img.height * s;
        g.save();
        g.beginPath();
        g.rect(x, y, cw, ch);
        g.clip();
        g.drawImage(img, x + (cw - iw) / 2, y + (ch - ih) / 2, iw, ih);
        g.restore();
      } else {
        g.fillStyle = '#d97757';
        g.font = '600 44px Inter, system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(initials(p.title), x + cw / 2, y + ch / 2 + 15);
        g.textAlign = 'left';
      }
      g.fillStyle = '#1f1e1d';
      g.font = '600 22px Inter, system-ui, sans-serif';
      g.fillText(p.title.slice(0, 22), x, y + ch + 30);
      g.fillStyle = '#8a8178';
      g.font = '500 18px Inter, system-ui, sans-serif';
      g.fillText(String(p.year), x, y + ch + 54);
    });
    texture.needsUpdate = true;
  };
  draw([]);
  // Only same-origin thumbnails, so the canvas stays usable as a texture.
  const flat = data.years.flatMap(([, l]) => l).slice(0, 8);
  const imgs = await Promise.all(flat.map((p) => new Promise((res) => {
    if (!p.thumb || /^https?:/.test(p.thumb)) return res(null);
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = p.thumb;
  })));
  draw(imgs);
}
