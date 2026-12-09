/**
 * The Experience orbit: every stop is a card in the site's own style (white sticker, ink outline,
 * offset shadow) on a helix around a huge EXPERIENCE spelled in particles. Scrolling down rises through
 * the helix, one stop at a time; the card in front decodes its title, the cards lean towards the
 * pointer, and the word's particles ripple away from it. Follows light and dark
 * mode. Plain three.js, loaded only on desktop once the section is near (see ExperienceOrbit.tsx).
 */
import * as THREE from "three";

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
  /** Bursts the word apart and back together (the easter egg). */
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
/** Vertical gap between stops on the helix, and how far round each one is. */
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

export function createOrbit(canvas: HTMLCanvasElement, cards: OrbitCard[], fonts: Fonts, theme: Theme, onActive: (i: number) => void): Orbit {
  let th = theme;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.3, 12);

  // Everything that travels: the cards. The helix rises and turns as you scroll down.
  const world = new THREE.Group();
  scene.add(world);

  // The word: EXPERIENCE spelled in particles behind the cards. It assembles from a scattered cloud
  // when you arrive, ripples away from the pointer, scatters a little while you scroll, and bursts
  // apart and back together when clicked.
  const sample = document.createElement("canvas");
  const sg = sample.getContext("2d", { willReadFrequently: true })!;
  const FONT_PX = 320;
  sg.font = `400 ${FONT_PX}px ${fonts.display}`;
  const label = "EXPERIENCE";
  const tw = Math.ceil(sg.measureText(label).width);
  sample.width = tw + 40;
  sample.height = Math.ceil(FONT_PX * 1.15);
  sg.font = `400 ${FONT_PX}px ${fonts.display}`;
  sg.textBaseline = "middle";
  sg.fillStyle = "#fff";
  sg.fillText(label, 20, sample.height / 2);
  const px = sg.getImageData(0, 0, sample.width, sample.height).data;
  const filled: [number, number][] = [];
  for (let y = 0; y < sample.height; y += 3) for (let x = 0; x < sample.width; x += 3) if (px[(y * sample.width + x) * 4 + 3] > 128) filled.push([x, y]);
  // Keep it to about 9,000 dots whatever the font.
  const keep = Math.min(1, 9000 / filled.length);
  const dots = filled.filter(() => Math.random() < keep);
  const WORD_W = 12;
  const scale = WORD_W / sample.width;
  const N = dots.length;
  const aTarget = new Float32Array(N * 3);
  const aRand = new Float32Array(N * 4);
  const aCol = new Float32Array(N * 3);
  const c3 = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const [x, y] = dots[i];
    const tx = (x - sample.width / 2) * scale;
    const ty = -(y - sample.height / 2) * scale;
    aTarget.set([tx, ty, (Math.random() - 0.5) * 0.25], i * 3);
    aRand.set([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()], i * 4);
    // Colour sweeps through the brand palette from left to right.
    const k = (x / sample.width) * (BRAND.length - 1);
    c3.set(BRAND[Math.floor(k)]).lerp(new THREE.Color(BRAND[Math.min(BRAND.length - 1, Math.ceil(k))]), k % 1);
    aCol.set([c3.r, c3.g, c3.b], i * 3);
  }
  const wGeo = new THREE.BufferGeometry();
  wGeo.setAttribute("position", new THREE.BufferAttribute(aTarget.slice(), 3));
  wGeo.setAttribute("aTarget", new THREE.BufferAttribute(aTarget, 3));
  wGeo.setAttribute("aRand", new THREE.BufferAttribute(aRand, 4));
  wGeo.setAttribute("aColor", new THREE.BufferAttribute(aCol, 3));
  const isDark = (t: Theme) => new THREE.Color(t.card).getHSL({ h: 0, s: 0, l: 0 }).l < 0.4;
  const uniforms = {
    uTime: { value: 0 },
    uAssemble: { value: 0 },
    uScatter: { value: 0 },
    uBurst: { value: 0 },
    uMouse: { value: new THREE.Vector3(99, 99, 0) },
    uPixel: { value: 600 },
    uDark: { value: isDark(th) ? 1 : 0 },
  };
  const wMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: isDark(th) ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aTarget;
      attribute vec4 aRand;
      attribute vec3 aColor;
      uniform float uTime, uAssemble, uScatter, uBurst, uPixel;
      uniform vec3 uMouse;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        // Each dot flies in from its own spot in a wide cloud, a little after its neighbours.
        vec3 cloud = aTarget * 0.4 + aRand.xyz * vec3(11.0, 7.0, 6.0);
        float k = clamp((uAssemble * 1.6 - aRand.w * 0.6), 0.0, 1.0);
        k = 1.0 - pow(1.0 - k, 3.0);
        vec3 p = mix(cloud, aTarget, k);
        // Always alive: a slow shimmer.
        p += vec3(sin(uTime * 1.3 + aRand.w * 40.0), cos(uTime * 1.1 + aRand.x * 30.0), sin(uTime * 0.9 + aRand.y * 20.0)) * 0.035;
        // Scroll and click push the dots outward along their own direction.
        p += aRand.xyz * (uScatter * 0.9 + uBurst * 3.5);
        // The pointer clears a hole that closes behind it.
        vec2 d = p.xy - uMouse.xy;
        float dist = length(d);
        float push = smoothstep(1.6, 0.0, dist);
        p.xy += normalize(d + 0.0001) * push * 0.9;
        p.z += push * 0.6;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.75 + 0.25 * sin(uTime * 2.2 + aRand.w * 60.0);
        gl_PointSize = (0.07 + push * 0.05) * uPixel * twinkle / -mv.z;
        vColor = aColor;
        vAlpha = mix(0.35, 1.0, k);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDark;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.15, d);
        float core = smoothstep(0.22, 0.0, d);
        vec3 col = mix(vColor, vec3(1.0), core * 0.45 * uDark);
        gl_FragColor = vec4(col, a * vAlpha * (uDark > 0.5 ? 0.85 : 0.95));
      }`,
  });
  const word = new THREE.Points(wGeo, wMat);
  word.frustumCulled = false;
  word.position.set(0, 0, -2.5);
  scene.add(word);
  const wordPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 2.5);
  const hitPoint = new THREE.Vector3();

  // The cards: gently curved planes on a helix around the word, each with its own canvas texture.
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
  let burst = -10;
  let born = -1;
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
    // The word: assembles once, shimmers, scatters with scroll speed, bursts on a click.
    if (born < 0) born = t;
    uniforms.uTime.value = t;
    uniforms.uAssemble.value = Math.min(1, (t - born) / 2.4);
    uniforms.uScatter.value += (Math.min(1, Math.abs(speed) * 0.6) - uniforms.uScatter.value) * Math.min(1, dt * 4);
    const b = t - burst;
    uniforms.uBurst.value = b < 1.4 ? Math.sin(Math.min(1, b / 1.4) * Math.PI) * (1 - b / 1.4) * 2.2 : 0;
    ray.setFromCamera(ndc, camera);
    if (inside && ray.ray.intersectPlane(wordPlane, hitPoint)) uniforms.uMouse.value.set(hitPoint.x - word.position.x, hitPoint.y - word.position.y, 0);
    else uniforms.uMouse.value.set(99, 99, 0);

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
      const dark = isDark(th);
      uniforms.uDark.value = dark ? 1 : 0;
      wMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      wMat.needsUpdate = true;
      for (const it of items) {
        paint(it.g, it.c, it.c.title, fonts, th);
        it.tex.needsUpdate = true;
      }
      if (!running) renderer.render(scene, camera);
    },
    bump() {
      burst = clock.elapsedTime;
    },
    pick(x, y) {
      ndc.set((x / size.w) * 2 - 1, -(y / size.h) * 2 + 1);
      const h = hit(items.map((i) => i.mesh));
      if (h) {
        const i = h.object.userData.index as number;
        if (items[i].mat.opacity > 0.4) return i;
      }
      // Anywhere on the word itself.
      if (ray.ray.intersectPlane(wordPlane, hitPoint) && Math.abs(hitPoint.x) < WORD_W / 2 && Math.abs(hitPoint.y) < 1.6) return "core";
      return null;
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      items.forEach((it) => {
        it.tex.dispose();
        it.mat.dispose();
      });
      geo.dispose();
      wGeo.dispose();
      wMat.dispose();
      renderer.dispose();
    },
  };
}
