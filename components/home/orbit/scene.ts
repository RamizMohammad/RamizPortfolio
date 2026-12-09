/**
 * The Experience orbit: every stop is a curved glass card on a ring around an iridescent core, with
 * drifting particles. Scroll turns the ring; the card in front decodes its title. Plain three.js,
 * loaded only on desktop once the section is near (see ExperienceOrbit.tsx).
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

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
export type Orbit = {
  /** Ring position in cards: 0 is the first card in front, n - 1 the last. */
  setProgress: (p: number) => void;
  resize: (w: number, h: number, shift: number) => void;
  setRunning: (on: boolean) => void;
  /** Card index under a point (CSS px in the canvas), or "core", or null. */
  pick: (x: number, y: number) => number | "core" | null;
  dispose: () => void;
};

const TEX_W = 1024;
const TEX_H = 640;
const CARD_W = 3.4;
const CARD_H = (CARD_W * TEX_H) / TEX_W;
const RING = 4.7;
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@*+=";
const PALETTE = ["#f47a9a", "#d4f25b", "#b9a6f5", "#5fd3a4", "#2f5bea", "#ffcf3a"];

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

/** Draws one card. `title` may be mid-decode. */
function paint(g: CanvasRenderingContext2D, c: OrbitCard, title: string, f: Fonts) {
  const W = TEX_W;
  const H = TEX_H;
  g.clearRect(0, 0, W, H);
  // Frosted glass: dark, see-through, tinted with the stop's colour from one corner.
  roundRect(g, 6, 6, W - 12, H - 12, 46);
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, `${c.tone}55`);
  bg.addColorStop(0.45, "rgba(24,20,34,0.82)");
  bg.addColorStop(1, "rgba(14,12,20,0.9)");
  g.fillStyle = bg;
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = `${c.tone}cc`;
  g.stroke();
  // A soft sheen across the top.
  g.save();
  g.clip();
  const sheen = g.createLinearGradient(0, 0, W * 0.6, H * 0.5);
  sheen.addColorStop(0, "rgba(255,255,255,0.14)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = sheen;
  g.fillRect(0, 0, W, H);
  g.restore();

  const x = 64;
  g.textBaseline = "alphabetic";
  // Kind, then the badge and number on the right.
  g.font = `600 26px ${f.mono}`;
  g.fillStyle = c.tone;
  g.fillText(`→ ${c.kind.toUpperCase()}`, x, 92);
  g.fillStyle = "rgba(242,238,251,0.55)";
  const num = `${c.n} / ${c.of}`;
  const nw = g.measureText(num).width;
  g.fillText(num, W - 64 - nw, 92);
  if (c.badge) {
    g.font = `700 21px ${f.mono}`;
    const t = c.badge.toUpperCase();
    const bw = g.measureText(t).width + 32;
    roundRect(g, W - 64 - nw - 24 - bw, 62, bw, 40, 20);
    g.fillStyle = c.tone;
    g.fill();
    g.fillStyle = "#121016";
    g.fillText(t, W - 64 - nw - 24 - bw + 16, 90);
  }
  // Title, in the display face, up to two lines.
  g.font = `400 84px ${f.display}`;
  g.fillStyle = "#f2eefb";
  const lines = wrap(g, title.toUpperCase(), W - 128, 2);
  lines.forEach((l, i) => g.fillText(l, x, 196 + i * 84));
  let y = 196 + (lines.length - 1) * 84 + 62;
  // Org and period.
  g.font = `600 36px ${f.sans}`;
  g.fillStyle = "#f2eefb";
  g.fillText(c.org, x, y);
  const ow = g.measureText(c.org).width;
  g.font = `500 26px ${f.mono}`;
  g.fillStyle = "rgba(242,238,251,0.6)";
  g.fillText(`· ${c.period}`, x + ow + 18, y);
  // Two points.
  y += 56;
  g.font = `400 27px ${f.sans}`;
  g.fillStyle = "rgba(242,238,251,0.82)";
  for (const p of c.points.slice(0, 2)) {
    const pl = wrap(g, p, W - 128 - 36, 2);
    g.fillStyle = c.tone;
    g.fillText("→", x, y);
    g.fillStyle = "rgba(242,238,251,0.82)";
    pl.forEach((l, i) => g.fillText(l, x + 36, y + i * 36));
    y += pl.length * 36 + 14;
    if (y > H - 110) break;
  }
  // Tags along the bottom.
  g.font = `600 21px ${f.mono}`;
  let tx = x;
  for (const t of c.tags.slice(0, 5)) {
    const tw = g.measureText(t).width + 30;
    if (tx + tw > W - 64) break;
    roundRect(g, tx, H - 92, tw, 40, 20);
    g.strokeStyle = "rgba(242,238,251,0.35)";
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = "rgba(242,238,251,0.85)";
    g.fillText(t, tx + 15, H - 64);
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

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,0.6)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createOrbit(canvas: HTMLCanvasElement, cards: OrbitCard[], fonts: Fonts, onActive: (i: number) => void): Orbit {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.5, 11);

  const world = new THREE.Group();
  world.rotation.x = 0.05;
  scene.add(world);

  // The core: a twisted column of iridescent knots, one draw call.
  const knot = new THREE.TorusKnotGeometry(0.42, 0.13, 110, 14, 2, 3);
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0xb9a6f5,
    metalness: 0.6,
    roughness: 0.16,
    iridescence: 1,
    iridescenceIOR: 1.9,
    iridescenceThicknessRange: [200, 1300],
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.6,
  });
  const COUNT = 22;
  const core = new THREE.InstancedMesh(knot, coreMat, COUNT);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (let k = 0; k < COUNT; k++) {
    const y = (k - (COUNT - 1) / 2) * 0.5;
    e.set(Math.PI / 2 + Math.sin(k * 0.7) * 0.25, k * 0.55, Math.cos(k * 0.9) * 0.2);
    q.setFromEuler(e);
    const s = 0.85 + 0.25 * Math.sin(k * 1.3);
    m.compose(new THREE.Vector3(Math.sin(k * 0.45) * 0.12, y, Math.cos(k * 0.45) * 0.12), q, new THREE.Vector3(s, s, s * 0.7));
    core.setMatrixAt(k, m);
  }
  const coreGroup = new THREE.Group();
  coreGroup.add(core);
  world.add(coreGroup);
  const key = new THREE.DirectionalLight(0xf47a9a, 3.2);
  key.position.set(-4, 3, 5);
  const rim = new THREE.DirectionalLight(0x5fd3a4, 3);
  rim.position.set(4, -2, 3);
  const top = new THREE.DirectionalLight(0x2f5bea, 2.4);
  top.position.set(0, 6, -3);
  scene.add(key, rim, top, new THREE.AmbientLight(0x6b5ca8, 0.5));

  // Particles in a loose cylinder around everything.
  const P = 1600;
  const pos = new Float32Array(P * 3);
  const col = new Float32Array(P * 3);
  const c3 = new THREE.Color();
  for (let i = 0; i < P; i++) {
    const r = 1.2 + Math.pow(Math.random(), 0.7) * 7;
    const a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 11;
    pos[i * 3 + 2] = Math.sin(a) * r;
    c3.set(PALETTE[i % PALETTE.length]);
    col.set([c3.r, c3.g, c3.b], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const dot = dotTexture();
  const pMat = new THREE.PointsMaterial({ size: 0.07, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 });
  const dust = new THREE.Points(pGeo, pMat);
  world.add(dust);

  // The cards: curved planes on a ring, each with its own canvas texture.
  const ring = new THREE.Group();
  world.add(ring);
  const geo = new THREE.PlaneGeometry(CARD_W, CARD_H, 40, 1);
  {
    const bend = 7;
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i);
      const th = x / bend;
      a.setX(i, Math.sin(th) * bend);
      a.setZ(i, (Math.cos(th) - 1) * bend);
    }
    a.needsUpdate = true;
  }
  const step = (Math.PI * 2) / cards.length;
  const items = cards.map((c, i) => {
    const can = document.createElement("canvas");
    can.width = TEX_W;
    can.height = TEX_H;
    const g = can.getContext("2d")!;
    paint(g, c, c.title, fonts);
    const tex = new THREE.CanvasTexture(can);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.FrontSide, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    const th = i * step;
    const holder = new THREE.Group();
    holder.position.set(Math.sin(th) * RING, (i % 2 ? -1 : 1) * 0.08, Math.cos(th) * RING);
    holder.rotation.y = th;
    holder.rotation.z = (i % 2 ? 1 : -1) * 0.035;
    holder.add(mesh);
    ring.add(holder);
    mesh.userData.index = i;
    return { c, g, tex, mat, mesh, holder, th };
  });

  // State.
  let target = 0;
  let shown = 0;
  let active = -1;
  let decode: { i: number; start: number } | null = null;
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
    coreGroup.rotation.y = t * 0.25 - shown * step * 0.5;
    dust.rotation.y = t * 0.02 - shown * step * 0.25;
    // A little parallax with the pointer.
    camera.position.x += (mouseX * 0.6 - camera.position.x) * Math.min(1, dt * 3);
    camera.position.y += (0.5 - mouseY * 0.35 - camera.position.y) * Math.min(1, dt * 3);
    camera.lookAt(0, 0, 0);

    // Cards fade and shrink as they turn away from the front.
    for (const it of items) {
      let a = (it.th - shown * step) % (Math.PI * 2);
      if (a > Math.PI) a -= Math.PI * 2;
      if (a < -Math.PI) a += Math.PI * 2;
      const facing = Math.cos(a);
      it.mat.opacity = 0.12 + 0.88 * Math.pow(Math.max(0, facing), 2.2);
      const s = 0.86 + 0.14 * Math.max(0, facing);
      it.holder.scale.setScalar(s);
    }

    const now = Math.round(shown);
    const idx = ((now % cards.length) + cards.length) % cards.length;
    if (idx !== active) {
      active = idx;
      decode = { i: idx, start: t };
      onActive(idx);
    }
    if (decode) {
      const it = items[decode.i];
      const k = Math.min(1, (t - decode.start) / 0.75);
      paint(it.g, it.c, k < 1 ? decoding(it.c.title, k) : it.c.title, fonts);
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
    pick(x, y) {
      ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, -(y / size.h) * 2 + 1), camera);
      const hit = ray.intersectObjects([core, ...items.map((i) => i.mesh)], false)[0];
      if (!hit) return null;
      if (hit.object === core) return "core";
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
      knot.dispose();
      coreMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      dot.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
