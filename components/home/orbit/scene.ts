/**
 * The Experience orbit: every stop is a card in the site's own style (white sticker, ink outline,
 * offset shadow) on a helix down a totem of chunky toy shapes in the brand colours, wrapped in
 * swirling particles. Scrolling down rises through the helix, one stop at a time; the card in front
 * decodes its title, and the cards lean towards the pointer. Follows light and dark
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
const RING = 4.3;
/** Vertical gap between stops on the helix, and how far round the totem each one is. */
const DY = 2.9;
const TURN = 0.95;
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
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.3, 12);

  // Everything that travels: the totem and the cards. It rises and turns as you scroll down.
  const world = new THREE.Group();
  scene.add(world);
  const span = (cards.length - 1) * DY;

  // Light for the toon shading: one key light and a soft fill.
  const sun = new THREE.DirectionalLight(0xffffff, 2.6);
  sun.position.set(-3, 5, 6);
  scene.add(sun, new THREE.AmbientLight(0xffffff, 1.1));
  // Three flat steps of shade, like the site's illustrations.
  const steps = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1);
  steps.minFilter = THREE.NearestFilter;
  steps.magFilter = THREE.NearestFilter;
  steps.needsUpdate = true;

  // The totem: toy shapes stacked in a lazy spiral the whole height of the journey, outlined in ink.
  const geos = shapes();
  const outline = new THREE.MeshBasicMaterial({ color: th.ink, side: THREE.BackSide });
  const toonMats = BRAND.map((c) => new THREE.MeshToonMaterial({ color: c, gradientMap: steps }));
  const totem = new THREE.Group();
  const pieces: { mesh: THREE.Group; spin: number }[] = [];
  for (let k = 0, y = 8; y > -span - 8; k++, y -= 0.64) {
    const geo = geos[(k * 3) % geos.length];
    const piece = new THREE.Group();
    const body = new THREE.Mesh(geo, toonMats[k % toonMats.length]);
    const edge = new THREE.Mesh(geo, outline);
    edge.scale.setScalar(1.09);
    piece.add(edge, body);
    const a = k * 0.9;
    piece.position.set(Math.cos(a) * 0.32, y, Math.sin(a) * 0.32);
    piece.rotation.set(Math.sin(k) * 0.6, k * 0.7, Math.cos(k * 1.7) * 0.5);
    piece.scale.setScalar(0.9 + 0.25 * Math.sin(k * 2.1));
    totem.add(piece);
    pieces.push({ mesh: piece, spin: (k % 2 ? 1 : -1) * (0.2 + (k % 3) * 0.12) });
  }
  world.add(totem);

  // Particles: soft glowing dots in the brand colours. Most swirl in streams around the totem, the
  // rest gather in drifting clouds; all of them rise, twinkle, and rush past faster as you scroll.
  const P = 2600;
  const seed = new Float32Array(P * 4);
  const pCol = new Float32Array(P * 3);
  const pSize = new Float32Array(P);
  const c3 = new THREE.Color();
  const clouds = Array.from({ length: 9 }, (_, i) => ({ r: 2.6 + (i % 3) * 1.6, a: i * 2.3, h: (i * 0.37) % 1 }));
  for (let i = 0; i < P; i++) {
    const kind = i % 10;
    let r: number;
    let a: number;
    let h: number;
    if (kind < 5) {
      // Streams around the totem.
      r = 0.7 + Math.random() * 1.8;
      a = Math.random() * Math.PI * 2;
      h = Math.random();
    } else if (kind < 8) {
      // Clouds.
      const cl = clouds[i % clouds.length];
      r = cl.r + (Math.random() - 0.5) * 1.2;
      a = cl.a + (Math.random() - 0.5) * 0.6;
      h = cl.h + (Math.random() - 0.5) * 0.08;
    } else {
      // A loose scatter everywhere.
      r = 2 + Math.random() * 8;
      a = Math.random() * Math.PI * 2;
      h = Math.random();
    }
    seed.set([r, a, h, 0.4 + Math.random() * 1.2], i * 4);
    c3.set(BRAND[(i * 7) % BRAND.length]);
    pCol.set([c3.r, c3.g, c3.b], i * 3);
    pSize[i] = kind < 5 ? 0.05 + Math.random() * 0.08 : kind < 8 ? 0.07 + Math.random() * 0.13 : 0.04 + Math.random() * 0.06;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P * 3), 3));
  pGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  pGeo.setAttribute("aColor", new THREE.BufferAttribute(pCol, 3));
  pGeo.setAttribute("aSize", new THREE.BufferAttribute(pSize, 1));
  const isDark = (t: Theme) => new THREE.Color(t.card).getHSL({ h: 0, s: 0, l: 0 }).l < 0.4;
  const uniforms = {
    uTime: { value: 0 },
    uRise: { value: 0 },
    uSpin: { value: 0 },
    uPixel: { value: 600 },
    uDark: { value: isDark(th) ? 1 : 0 },
    uRange: { value: 16 },
  };
  const pMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: isDark(th) ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      attribute vec3 aColor;
      attribute float aSize;
      uniform float uTime, uRise, uSpin, uPixel, uRange;
      varying vec3 vColor;
      varying float vFade;
      void main() {
        float speed = aSeed.w;
        float swirl = aSeed.x < 2.6 ? 0.35 : 0.08;
        float ang = aSeed.y + uTime * speed * swirl + uSpin * (aSeed.x < 2.6 ? 1.0 : 0.4);
        float r = aSeed.x + sin(uTime * 0.6 + aSeed.y * 5.0) * 0.18;
        float h = mod(aSeed.z * uRange + uTime * (0.12 + speed * 0.18) + uRise, uRange) - uRange * 0.5;
        vec3 p = vec3(cos(ang) * r, h, sin(ang) * r);
        p.x += sin(uTime * 0.9 + aSeed.z * 31.0) * 0.1;
        p.z += cos(uTime * 0.7 + aSeed.y * 9.0) * 0.1;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.65 + 0.35 * sin(uTime * (1.5 + speed * 2.0) + aSeed.y * 17.0);
        gl_PointSize = aSize * uPixel * twinkle / -mv.z;
        vFade = smoothstep(uRange * 0.5, uRange * 0.32, abs(h));
        vColor = aColor;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDark;
      varying vec3 vColor;
      varying float vFade;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = pow(smoothstep(0.5, 0.0, d), 1.5);
        float core = smoothstep(0.2, 0.0, d);
        vec3 col = mix(vColor, vec3(1.0), core * 0.55 * uDark);
        gl_FragColor = vec4(col, a * vFade * (uDark > 0.5 ? 0.9 : 0.75));
      }`,
  });
  const dust = new THREE.Points(pGeo, pMat);
  dust.frustumCulled = false;
  scene.add(dust);

  // The cards: gently curved planes on a helix down the totem, each with its own canvas texture.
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
    const a = i * TURN;
    const holder = new THREE.Group();
    holder.position.set(Math.sin(a) * RING, -i * DY, Math.cos(a) * RING);
    holder.rotation.y = a;
    holder.add(mesh);
    world.add(holder);
    mesh.userData.index = i;
    return { c, g, tex, mat, mesh, holder, a, i, tilt: new THREE.Vector2(), lift: 0 };
  });

  // State.
  let target = 0;
  let shown = 0;
  let speed = 0;
  let active = -1;
  let hover = -1;
  let decode: { i: number; start: number } | null = null;
  let hop = -10;
  let running = false;
  let raf = 0;
  let mouseX = 0;
  let mouseY = 0;
  let inside = false;
  const clock = new THREE.Clock();
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let size = { w: 1, h: 1 };

  const onMove = (ev: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((ev.clientX - r.left) / r.width - 0.5) * 2;
    mouseY = ((ev.clientY - r.top) / r.height - 0.5) * 2;
    inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const hit = (objs: THREE.Object3D[]) => {
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(objs, true)[0];
  };

  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    const prev = shown;
    shown += (target - shown) * Math.min(1, dt * 4.5);
    speed += ((shown - prev) / Math.max(dt, 0.001) - speed) * Math.min(1, dt * 6);

    // Travel: the helix rises and turns so card `shown` sits in front of you.
    world.position.y = shown * DY;
    world.rotation.y = -shown * TURN;
    totem.rotation.y = t * 0.25;
    for (const p of pieces) p.mesh.rotation.y += p.spin * dt;
    // The easter-egg hop: up, squash, settle.
    const h = t - hop;
    totem.position.y = h < 0.9 ? Math.sin((h / 0.9) * Math.PI) * 0.9 : 0;
    totem.scale.set(1, h < 0.9 ? 1 + Math.sin((h / 0.9) * Math.PI * 2) * 0.06 : 1, 1);

    // Particles rise with the scroll and swirl faster while it moves.
    uniforms.uTime.value = t;
    uniforms.uRise.value = shown * DY * 0.8;
    uniforms.uSpin.value = -shown * TURN + speed * 0.05;

    // Gentle camera parallax with the pointer.
    camera.position.x += (mouseX * 0.45 - camera.position.x) * Math.min(1, dt * 3);
    camera.position.y += (0.3 - mouseY * 0.3 - camera.position.y) * Math.min(1, dt * 3);
    camera.lookAt(0, 0, 0);

    // Which card the pointer is over.
    const over = inside ? hit(items.map((it) => it.mesh)) : undefined;
    const nextHover = over && items[over.object.userData.index as number].mat.opacity > 0.4 ? (over.object.userData.index as number) : -1;
    if (nextHover !== hover) {
      hover = nextHover;
      canvas.style.cursor = hover >= 0 ? "pointer" : "";
    }

    for (const it of items) {
      const rel = it.i - shown;
      // Cards fade as they pass above or sink below, and as they turn away.
      let a = (it.a - shown * TURN) % (Math.PI * 2);
      if (a > Math.PI) a -= Math.PI * 2;
      if (a < -Math.PI) a += Math.PI * 2;
      const facing = Math.max(0, Math.cos(a));
      it.mat.opacity = Math.max(0.06, Math.min(1, 1.15 - Math.abs(rel) * 0.55)) * (0.25 + 0.75 * facing);
      // Cards lean towards the pointer: the front one always, any card you hover more so.
      const front = Math.max(0, 1 - Math.abs(rel));
      const pull = it.i === hover ? 1 : front * 0.6;
      it.tilt.x += (mouseY * 0.3 * pull - it.tilt.x) * Math.min(1, dt * 6);
      it.tilt.y += (mouseX * 0.4 * pull - it.tilt.y) * Math.min(1, dt * 6);
      it.lift += ((it.i === hover ? 1 : 0) - it.lift) * Math.min(1, dt * 8);
      it.mesh.rotation.set(it.tilt.x, it.tilt.y, 0);
      it.mesh.position.z = it.lift * 0.35;
      it.holder.scale.setScalar((0.84 + 0.16 * front) * (1 + it.lift * 0.04));
    }

    const idx = Math.max(0, Math.min(cards.length - 1, Math.round(shown)));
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
      uniforms.uPixel.value = (h * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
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
      const dark = isDark(th);
      uniforms.uDark.value = dark ? 1 : 0;
      pMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      pMat.needsUpdate = true;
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
      ndc.set((x / size.w) * 2 - 1, -(y / size.h) * 2 + 1);
      const h = hit([totem, ...items.map((i) => i.mesh)]);
      if (!h) return null;
      if (h.object.userData.index === undefined) return "core";
      const i = h.object.userData.index as number;
      return items[i].mat.opacity > 0.4 ? i : null;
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
