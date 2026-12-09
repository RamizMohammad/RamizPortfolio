/**
 * The Experience orbit: every stop is a card in the site's own style (white sticker, ink outline,
 * offset shadow) on a ring around a totem of chunky toy shapes in the brand colours, with confetti
 * drifting about. Scroll turns the ring; the card in front decodes its title. Follows light and dark
 * mode. Plain three.js, loaded only on desktop once the section is near (see ExperienceOrbit.tsx).
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type OrbitCard = {
  n: string;
  of: string;
  kind: string;
  title: string;
  org: string;
  period: string;
  points: string[];
  tags: string[];
  badge: string | null;
  tone: string;
};
export type Fonts = { display: string; sans: string; mono: string };
/** The page's colours, read from its CSS so the scene matches light and dark mode. */
export type Theme = { card: string; ink: string; muted: string; shadow: string };
export type Orbit = {
  /** Ring position in cards: 0 is the first card in front, n - 1 the last. */
  setProgress: (p: number) => void;
  resize: (w: number, h: number, shift: number) => void;
  setRunning: (on: boolean) => void;
  setTheme: (t: Theme) => void;
  /** Makes the totem hop (the easter egg). */
  bump: () => void;
  /** Card index under a point (CSS px in the canvas), or "core", or null. */
  pick: (x: number, y: number) => number | "core" | null;
  dispose: () => void;
};

const TEX_W = 1024;
const TEX_H = 660;
const CARD_W = 3.5;
const CARD_H = (CARD_W * TEX_H) / TEX_W;
const RING = 4.9;
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@*+=";
const BRAND = ["#f47a9a", "#d4f25b", "#b9a6f5", "#5fd3a4", "#2f5bea", "#ffcf3a"];

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function wrap(g: CanvasRenderingContext2D, text: string, max: number, lines: number) {
  const words = text.split(" ");
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > max && line) {
      out.push(line);
      line = w;
    } else line = next;
  }
  if (line) out.push(line);
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = out[lines - 1].replace(/\s*\S*$/, "…");
  }
  return out;
}

/** A pill: filled, outlined in ink, with text. Returns its width. */
function pill(g: CanvasRenderingContext2D, x: number, y: number, text: string, fill: string, ink: string, textColor: string, h = 44) {
  const w = g.measureText(text).width + 36;
  roundRect(g, x, y, w, h, h / 2);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = ink;
  g.stroke();
  g.fillStyle = textColor;
  g.fillText(text, x + 18, y + h / 2 + 8);
  return w;
}

/** Draws one card in the site's sticker style. `title` may be mid-decode. */
function paint(g: CanvasRenderingContext2D, c: OrbitCard, title: string, f: Fonts, th: Theme) {
  const W = TEX_W;
  const H = TEX_H;
  const S = 16; // offset shadow
  g.clearRect(0, 0, W, H);
  // Offset shadow in the stop's colour, then the card.
  roundRect(g, 4 + S, 4 + S, W - 8 - S, H - 8 - S, 40);
  g.fillStyle = c.tone;
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = th.ink;
  g.stroke();
  roundRect(g, 4, 4, W - 8 - S, H - 8 - S, 40);
  g.fillStyle = th.card;
  g.fill();
  g.lineWidth = 5;
  g.stroke();

  const x = 58;
  const R = W - S - 58;
  g.textBaseline = "alphabetic";
  // Kind chip in the stop's colour, the number on the right.
  g.font = `700 24px ${f.mono}`;
  pill(g, x, 46, `→ ${c.kind.toUpperCase()}`, c.tone, th.ink, "#121016");
  g.fillStyle = th.muted;
  const num = `${c.n} / ${c.of}`;
  const nw = g.measureText(num).width;
  g.fillText(num, R - nw, 76);
  // Badge: a tilted sticker by the number.
  if (c.badge) {
    g.save();
    g.font = `700 21px ${f.mono}`;
    const t = `★ ${c.badge.toUpperCase()}`;
    const bw = g.measureText(t).width + 32;
    g.translate(R - nw - 26 - bw / 2, 68);
    g.rotate(0.05);
    pill(g, -bw / 2, -21, t, "#ffcf3a", th.ink, "#121016", 42);
    g.restore();
  }
  // Title in the display face, up to two lines.
  g.font = `400 86px ${f.display}`;
  g.fillStyle = th.ink;
  const lines = wrap(g, title.toUpperCase(), R - x, 2);
  lines.forEach((l, i) => g.fillText(l, x, 196 + i * 84));
  let y = 196 + (lines.length - 1) * 84 + 60;
  // Org and period.
  g.font = `700 34px ${f.sans}`;
  g.fillText(c.org, x, y);
  const ow = g.measureText(c.org).width;
  g.font = `500 25px ${f.mono}`;
  g.fillStyle = th.muted;
  g.fillText(`· ${c.period}`, x + ow + 16, y);
  // Two points.
  y += 54;
  g.font = `400 27px ${f.sans}`;
  for (const p of c.points.slice(0, 2)) {
    const pl = wrap(g, p, R - x - 36, 2);
    g.fillStyle = th.ink;
    g.fillText("→", x, y);
    pl.forEach((l, i) => g.fillText(l, x + 36, y + i * 35));
    y += pl.length * 35 + 12;
    if (y > H - 120) break;
  }
  // Tags along the bottom, outlined in ink.
  g.font = `700 20px ${f.mono}`;
  let tx = x;
  for (const t of c.tags.slice(0, 5)) {
    const tw = g.measureText(t.toUpperCase()).width + 36;
    if (tx + tw > R) break;
    pill(g, tx, H - S - 84, t.toUpperCase(), th.card, th.ink, th.ink, 40);
    tx += tw + 10;
  }
}

/** The title partway through decoding: settled letters, then a stutter of doubled and random ones. */
function decoding(title: string, t: number) {
  const settled = Math.floor(title.length * t);
  let out = title.slice(0, settled);
  for (let i = settled; i < title.length; i++) {
    const ch = title[i];
    if (ch === " ") out += " ";
    else if (Math.random() < 0.35) out += ch + ch;
    else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
  }
  return out;
}

/** A five-pointed star with soft edges, extruded. */
function starGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.2 : 0.48;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i) s.lineTo(px, py);
    else s.moveTo(px, py);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 });
  g.center();
  return g;
}

/** The toy shapes the totem is stacked from. */
function shapes() {
  return [
    new RoundedBoxGeometry(0.72, 0.42, 0.72, 4, 0.14),
    new THREE.TorusGeometry(0.34, 0.14, 18, 40),
    new THREE.SphereGeometry(0.34, 32, 20),
    starGeometry(),
    new THREE.CapsuleGeometry(0.2, 0.5, 8, 20),
    new THREE.CylinderGeometry(0.4, 0.4, 0.2, 40),
    new THREE.OctahedronGeometry(0.4, 0),
  ];
}

export function createOrbit(canvas: HTMLCanvasElement, cards: OrbitCard[], fonts: Fonts, theme: Theme, onActive: (i: number) => void): Orbit {
  let th = theme;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.5, 11.5);

  const world = new THREE.Group();
  world.rotation.x = 0.05;
  scene.add(world);

  // Light for the toon shading: one key light and a soft fill.
  const sun = new THREE.DirectionalLight(0xffffff, 2.6);
  sun.position.set(-3, 5, 6);
  scene.add(sun, new THREE.AmbientLight(0xffffff, 1.1));
  // Three flat steps of shade, like the site's illustrations.
  const steps = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1);
  steps.minFilter = THREE.NearestFilter;
  steps.magFilter = THREE.NearestFilter;
  steps.needsUpdate = true;

  // The totem: toy shapes stacked in a lazy spiral, each outlined in ink.
  const geos = shapes();
  const outline = new THREE.MeshBasicMaterial({ color: th.ink, side: THREE.BackSide });
  const toonMats = BRAND.map((c) => new THREE.MeshToonMaterial({ color: c, gradientMap: steps }));
  const totem = new THREE.Group();
  const pieces: { mesh: THREE.Group; spin: number }[] = [];
  const COUNT = 17;
  for (let k = 0; k < COUNT; k++) {
    const geo = geos[(k * 3) % geos.length];
    const piece = new THREE.Group();
    const body = new THREE.Mesh(geo, toonMats[k % toonMats.length]);
    const edge = new THREE.Mesh(geo, outline);
    edge.scale.setScalar(1.09);
    piece.add(edge, body);
    const a = k * 0.9;
    piece.position.set(Math.cos(a) * 0.32, (k - (COUNT - 1) / 2) * 0.62, Math.sin(a) * 0.32);
    piece.rotation.set(Math.sin(k) * 0.6, k * 0.7, Math.cos(k * 1.7) * 0.5);
    const s = 0.9 + 0.25 * Math.sin(k * 2.1);
    piece.scale.setScalar(s);
    totem.add(piece);
    pieces.push({ mesh: piece, spin: (k % 2 ? 1 : -1) * (0.2 + (k % 3) * 0.12) });
  }
  world.add(totem);

  // Confetti: little squares and dots in the brand colours, floating in a loose cylinder.
  const P = 520;
  const pos = new Float32Array(P * 3);
  const col = new Float32Array(P * 3);
  const c3 = new THREE.Color();
  for (let i = 0; i < P; i++) {
    const r = 1.4 + Math.pow(Math.random(), 0.6) * 7.5;
    const a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 11;
    pos[i * 3 + 2] = Math.sin(a) * r;
    c3.set(BRAND[i % BRAND.length]);
    col.set([c3.r, c3.g, c3.b], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.11, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.9 });
  const confetti = new THREE.Points(pGeo, pMat);
  world.add(confetti);

  // The cards: gently curved planes on a ring, each with its own canvas texture.
  const ring = new THREE.Group();
  world.add(ring);
  const geo = new THREE.PlaneGeometry(CARD_W, CARD_H, 40, 1);
  {
    const bend = 8;
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i);
      const t = x / bend;
      a.setX(i, Math.sin(t) * bend);
      a.setZ(i, (Math.cos(t) - 1) * bend);
    }
    a.needsUpdate = true;
  }
  const step = (Math.PI * 2) / cards.length;
  const items = cards.map((c, i) => {
    const can = document.createElement("canvas");
    can.width = TEX_W;
    can.height = TEX_H;
    const g = can.getContext("2d")!;
    paint(g, c, c.title, fonts, th);
    const tex = new THREE.CanvasTexture(can);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.FrontSide, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    const a = i * step;
    const holder = new THREE.Group();
    holder.position.set(Math.sin(a) * RING, (i % 2 ? -1 : 1) * 0.08, Math.cos(a) * RING);
    holder.rotation.y = a;
    holder.rotation.z = (i % 2 ? 1 : -1) * 0.03;
    holder.add(mesh);
    ring.add(holder);
    mesh.userData.index = i;
    return { c, g, tex, mat, mesh, holder, a };
  });

  // State.
  let target = 0;
  let shown = 0;
  let active = -1;
  let decode: { i: number; start: number } | null = null;
  let hop = -10;
  let running = false;
  let raf = 0;
  let mouseX = 0;
  let mouseY = 0;
  const clock = new THREE.Clock();
  const ray = new THREE.Raycaster();
  let size = { w: 1, h: 1 };

  const onMove = (ev: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((ev.clientX - r.left) / r.width - 0.5) * 2;
    mouseY = ((ev.clientY - r.top) / r.height - 0.5) * 2;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    shown += (target - shown) * Math.min(1, dt * 5);
    ring.rotation.y = -shown * step;
    totem.rotation.y = t * 0.3 - shown * step * 0.6;
    for (const p of pieces) p.mesh.rotation.y += p.spin * dt;
    // The easter-egg hop: up, squash, settle.
    const h = t - hop;
    const jumpY = h < 0.9 ? Math.sin((h / 0.9) * Math.PI) * 0.9 : 0;
    totem.position.y = jumpY;
    totem.scale.set(1, h < 0.9 ? 1 + Math.sin((h / 0.9) * Math.PI * 2) * 0.06 : 1, 1);
    confetti.rotation.y = t * 0.025 - shown * step * 0.25;
    // A little parallax with the pointer.
    camera.position.x += (mouseX * 0.6 - camera.position.x) * Math.min(1, dt * 3);
    camera.position.y += (0.5 - mouseY * 0.35 - camera.position.y) * Math.min(1, dt * 3);
    camera.lookAt(0, 0, 0);

    // Cards fade and shrink as they turn away from the front.
    for (const it of items) {
      let a = (it.a - shown * step) % (Math.PI * 2);
      if (a > Math.PI) a -= Math.PI * 2;
      if (a < -Math.PI) a += Math.PI * 2;
      const facing = Math.cos(a);
      it.mat.opacity = 0.1 + 0.9 * Math.pow(Math.max(0, facing), 2.4);
      it.holder.scale.setScalar(0.86 + 0.14 * Math.max(0, facing));
    }

    const idx = ((Math.round(shown) % cards.length) + cards.length) % cards.length;
    if (idx !== active) {
      active = idx;
      decode = { i: idx, start: t };
      onActive(idx);
    }
    if (decode) {
      const it = items[decode.i];
      const k = Math.min(1, (t - decode.start) / 0.75);
      paint(it.g, it.c, k < 1 ? decoding(it.c.title, k) : it.c.title, fonts, th);
      it.tex.needsUpdate = true;
      if (k >= 1) decode = null;
    }
    renderer.render(scene, camera);
  };

  return {
    setProgress(p) {
      // Detents: each card holds the front for the middle of its share of the scroll.
      const base = Math.floor(p);
      const f = p - base;
      const k = Math.min(1, Math.max(0, (f - 0.25) / 0.5));
      target = base + k * k * (3 - 2 * k);
    },
    resize(w, h, shift) {
      size = { w, h };
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Shift the scene right on wide screens to leave room for the list on the left.
      camera.setViewOffset(w, h, -shift, 0, w, h);
      camera.updateProjectionMatrix();
    },
    setRunning(on) {
      if (on === running) return;
      running = on;
      if (on) {
        clock.getDelta();
        raf = requestAnimationFrame(frame);
      } else cancelAnimationFrame(raf);
    },
    setTheme(next) {
      th = next;
      outline.color.set(th.ink);
      for (const it of items) {
        paint(it.g, it.c, it.c.title, fonts, th);
        it.tex.needsUpdate = true;
      }
      if (!running) renderer.render(scene, camera);
    },
    bump() {
      hop = clock.elapsedTime;
    },
    pick(x, y) {
      ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, -(y / size.h) * 2 + 1), camera);
      const hit = ray.intersectObjects([totem, ...items.map((i) => i.mesh)], true)[0];
      if (!hit) return null;
      if (hit.object.userData.index === undefined) return "core";
      const i = hit.object.userData.index as number;
      return items[i].mat.opacity > 0.5 ? i : null;
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      items.forEach((it) => {
        it.tex.dispose();
        it.mat.dispose();
      });
      geo.dispose();
      geos.forEach((g) => g.dispose());
      toonMats.forEach((m) => m.dispose());
      outline.dispose();
      steps.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
    },
  };
}
