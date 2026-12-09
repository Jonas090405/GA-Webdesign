// Erzeugt die Bilder der Kontaktformular-Mails (api/contact.ts) in public/email:
//   reply-de/en.gif + .jpg  Kopf der Eingangsbestätigung (JPG = Standbild für Outlook/Windows)
//   anfrage.gif + .jpg      Kopf der Mail an uns
//   berkant.gif             Porträt mit umlaufendem Lichtbogen
//   logo.png                Logo + Wortmarke für den Footer
// Gezeichnet wird auf Canvas in Headless Chrome, kodiert mit gifenc.
// Aufruf: node scripts/email-assets.mjs
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer";

const project = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(project, "public/email");
fs.mkdirSync(out, { recursive: true });

const b64 = f => fs.readFileSync(f).toString("base64");
let gifenc = fs.readFileSync(path.join(project, "node_modules/gifenc/dist/gifenc.esm.js"), "utf8");
gifenc = gifenc.replace(/export\{([^}]*)\};?/, (_, list) =>
  "window.gifenc={" + list.split(",").map(p => { const [a, b] = p.split(" as "); return `${b.trim()}:${a.trim()}`; }).join(",") + "};",
);
gifenc = gifenc.replace(/\/\/# sourceMappingURL=.*$/m, "");

const font = b64(path.join(project, "node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2"));
const hero = b64(path.join(project, "public/hero-schwarzwald.webp"));
const portrait = b64(path.join(project, "public/team/berkant-agyar.webp"));
// Higgsfield-Loop (Kling 3.0 Turbo) als Spritesheet: 12 fps, 330 px, 8 Spalten.
// Neu aus einem Clip: ffmpeg -i clip.mp4 -vf "fps=12,scale=330:330,colorlevels=rimin=0.035:gimin=0.035:bimin=0.035,tile=8x6" -frames:v 1 papierflieger.png
const plane = b64(path.join(project, "scripts/email-src/papierflieger.png"));
const PLANE = { fps: 12, size: 330, cols: 8, count: 48 };

const html = `<!doctype html><html><head><style>
@font-face{font-family:Bricolage;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:200 800}
body{margin:0;background:#0D1115}
</style></head><body><script>${gifenc}</script></body></html>`;

const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.load('500 40px Bricolage'));

const jobs = await page.evaluate(async ({ hero, portrait, plane, PLANE }) => {
  const { GIFEncoder, quantize } = window.gifenc;
  // Exakte Zuordnung zur nächsten Palettenfarbe. gifencs applyPalette cacht grob
  // nach RGB565 und abhängig von der Reihenfolge: Gleiche Farben landen dann links
  // und rechts der Schnittkante auf verschiedenen Einträgen.
  function applyPalette(rgba, palette) {
    const out = new Uint8Array(rgba.length / 4);
    const cache = new Map();
    for (let k = 0, i = 0; k < rgba.length; k += 4, i++) {
      const r = rgba[k], g = rgba[k + 1], b = rgba[k + 2];
      const key = (r << 16) | (g << 8) | b;
      let best = cache.get(key);
      if (best === undefined) {
        let d = Infinity;
        for (let j = 0; j < palette.length; j++) {
          const p = palette[j];
          const e = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2;
          if (e < d) { d = e; best = j; }
        }
        cache.set(key, best);
      }
      out[i] = best;
    }
    return out;
  }
  const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  const heroImg = await load("data:image/webp;base64," + hero);
  const portraitImg = await load("data:image/webp;base64," + portrait);

  const LOGO = new Path2D("M43.926 70.4999L24.4631 60.5459L5.00066 50.5919L5.00066 28.0012L50.9316 5.00121M5.00066 28.0012L27.9657 39.2963L50.9316 50.5919L56.5653 47.768L62.1991 44.9441L73.4666 39.2963L96.0015 28.0012L72.8216 16.5312L62.3766 21.8362L51.9316 27.1412M98.8799 83.787L98.8719 67.5M5.00066 73.5L32.2135 87.75L59.4268 102L59.4309 96.9999L59.4242 92.0105L59.4176 87.0212L59.4176 65L98.872 45.2293L98.8719 67.5M59.4176 87.0212L98.8719 67.5");
  const LOGO_LEN = 640; // Pfadlänge (großzügig), für das Zeichnen per Dash
  const INK950 = "#0D1115", BLUE400 = "#4DBEF3", INK100 = "#D3E0E8";
  const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)); // expo out
  const prog = (t, a, d) => ease((t - a) / d);

  function drawLogo(ctx, x, y, h, color, p) {
    const s = h / 107;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash([LOGO_LEN, LOGO_LEN]);
    ctx.lineDashOffset = LOGO_LEN * (1 - p);
    if (p > 0) ctx.stroke(LOGO);
    ctx.restore();
  }

  function background(ctx, W, H, crop) {
    const [sx, sy, sw] = crop;
    const sh = sw * (H / W);
    ctx.drawImage(heroImg, sx, sy, sw, sh, 0, 0, W, H);
    ctx.fillStyle = "rgba(13,17,21,0.38)";
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, H * 0.25, 0, H);
    g.addColorStop(0, "rgba(13,17,21,0)");
    g.addColorStop(0.62, "rgba(13,17,21,0.82)");
    g.addColorStop(1, INK950);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const top = ctx.createLinearGradient(0, 0, 0, 150);
    top.addColorStop(0, "rgba(13,17,21,0.55)");
    top.addColorStop(1, "rgba(13,17,21,0)");
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, 150);
  }

  // Headline Wort für Wort: entsteht aus Unschärfe und steigt leicht auf.
  function headline(ctx, lines, x, baseY, size, t, start) {
    ctx.font = `500 ${size}px Bricolage`;
    ctx.textBaseline = "alphabetic";
    let i = 0;
    const lh = size * 1.06;
    lines.forEach((line, li) => {
      let cx = x;
      const words = line.split(" ");
      words.forEach((w, wi) => {
        const p = prog(t, start + i * 0.11, 0.7);
        i++;
        if (p > 0) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, p * 1.15);
          ctx.filter = `blur(${(1 - p) * 10}px)`;
          ctx.fillStyle = "#FFFFFF";
          ctx.letterSpacing = `${-0.02 * size}px`;
          ctx.fillText(w, cx, baseY + li * lh + (1 - p) * 18);
          ctx.restore();
        }
        ctx.save();
        ctx.letterSpacing = `${-0.02 * size}px`;
        cx += ctx.measureText(w + " ").width;
        ctx.restore();
      });
    });
    return i;
  }

  // Lichtlinie wie unter den Menüpunkten der Website: hell am Anfang, läuft nach
  // rechts aus, wird von links nach rechts aufgedeckt. Kein Knoten am Ende.
  function lightLine(ctx, x, y, len, p) {
    if (p <= 0) return;
    const g = ctx.createLinearGradient(x, 0, x + len, 0);
    g.addColorStop(0, BLUE400);
    g.addColorStop(0.55, "rgba(77,190,243,0.35)");
    g.addColorStop(1, "rgba(77,190,243,0)");
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 2, y - 4, len * p + 2, 8);
    ctx.clip();
    ctx.fillStyle = g;
    ctx.fillRect(x, y - 1.5, len, 3);
    ctx.restore();
  }

  function wordmark(ctx, x, y, size, alpha, color) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `500 ${size}px Bricolage`;
    ctx.letterSpacing = `${-0.01 * size}px`;
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.fillText("G&A Webdesign", x, y);
    ctx.restore();
  }

  // planeFrames: Frames des Higgsfield-Loops (Papierflieger auf Schwarz), werden
  // per „screen“ in die rechte obere Ecke gelegt; Schwarz verschwindet dabei.
  function header({ W, H, crop, lines, size, planeFrames }) {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const pad = 64;
    const nLines = lines.length;
    const baseY = H - pad - 44 - (nLines - 1) * size * 1.06;
    ctx.font = `500 ${size}px Bricolage`;
    ctx.letterSpacing = `${-0.02 * size}px`;
    const lineLen = Math.max(...lines.map(l => ctx.measureText(l).width)) * 0.85;
    ctx.letterSpacing = "0px";
    const draw = (t, planeIndex = 0) => {
      background(ctx, W, H, crop);
      drawLogo(ctx, pad, 52, 56, "#FFFFFF", prog(t, 0, 1.0));
      wordmark(ctx, pad + 72, 52 + 28, 30, prog(t, 0.45, 0.6), "#FFFFFF");
      const words = headline(ctx, lines, pad - 2, baseY, size, t, 0.55);
      lightLine(ctx, pad, H - pad + 2, lineLen, prog(t, 0.55 + words * 0.11, 0.9));
      if (planeFrames) {
        // Ecke abdunkeln, damit der Flieger wie die Leistungs-Kacheln auf fast
        // Schwarz steht und sich vom Nebel abhebt.
        // Weicher Verlauf (viele Stopps, ease-out), sonst entsteht ein sichtbarer Rand.
        const R = 360, cx = W - 170, cy = 140;
        const v = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        for (let k = 0; k <= 12; k++) {
          const u = k / 12;
          v.addColorStop(u, `rgba(13,17,21,${(0.9 * Math.pow(1 - u, 2) * (1 + 2 * u)).toFixed(3)})`);
        }
        ctx.fillStyle = v;
        ctx.fillRect(cx - R, 0, W - (cx - R), cy + R);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.drawImage(planeFrames[planeIndex], W - 360, -50, 380, 380);
        ctx.restore();
      }
    };
    return { c, draw };
  }

  // frames: Liste von Zeichenaufrufen; region: Ausschnitt [x, y, w, h];
  // palette: gemeinsame Palette, damit nebeneinanderliegende Bilder nahtlos passen.
  function encodeGif(c, { frames: draws, delays, repeat, region, palette: shared, still, tolerance = 0 }) {
    const ctx = c.getContext("2d");
    const [rx, ry, W, H] = region ?? [0, 0, c.width, c.height];
    const frames = draws.map(d => { d(); return ctx.getImageData(rx, ry, W, H).data.slice(); });
    let palette = shared;
    if (!palette) {
      const n = frames.length - 1;
      const sample = new Uint8ClampedArray(frames[0].length * 3);
      sample.set(frames[0], 0);
      sample.set(frames[Math.floor(n / 2)], frames[0].length);
      sample.set(frames[n], frames[0].length * 2);
      palette = quantize(sample, 255);
    }
    const T = palette.length; // Index für "unverändert" (transparent)
    const pal = [...palette, [0, 0, 0]];
    const gif = GIFEncoder();
    let prev = null;
    // Geordnetes Dithering (Bayer 4×4) gegen Stufen im Nebel. Es hängt nur von der
    // Bildposition ab, unveränderte Flächen bleiben also von Frame zu Frame gleich.
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const dither = f => {
      const d = new Uint8ClampedArray(f);
      for (let k = 0, px = 0; k < d.length; k += 4, px++) {
        const x = (px % W) + rx, y = ((px / W) | 0) + ry;
        const o = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 10;
        d[k] += o; d[k + 1] += o; d[k + 2] += o;
      }
      return d;
    };
    frames.forEach((f, i) => {
      const idx = applyPalette(dither(f), palette);
      const delay = delays(i, frames.length);
      // Unveränderte Pixel bleiben transparent; mit tolerance auch kaum sichtbare
      // Änderungen (Videorauschen), verglichen mit dem, was gerade angezeigt wird.
      if (prev) {
        const diff = new Uint8Array(idx.length);
        for (let k = 0; k < idx.length; k++) {
          const a = palette[idx[k]], b = palette[prev[k]];
          const same = idx[k] === prev[k] || (tolerance && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= tolerance);
          if (same) diff[k] = T; else { diff[k] = idx[k]; prev[k] = idx[k]; }
        }
        gif.writeFrame(diff, W, H, { palette: pal, delay, transparent: true, transparentIndex: T, dispose: 1 });
      } else {
        gif.writeFrame(idx, W, H, { palette: pal, delay, repeat, dispose: 1 });
        prev = idx.slice();
      }
    });
    gif.finish();
    const bytes = gif.bytes();
    let s = ""; for (let k = 0; k < bytes.length; k++) s += String.fromCharCode(bytes[k]);
    (still ?? draws[draws.length - 1])();
    const sc = document.createElement("canvas");
    sc.width = W; sc.height = H;
    sc.getContext("2d").drawImage(c, rx, ry, W, H, 0, 0, W, H);
    return { gif: btoa(s), still: sc.toDataURL("image/jpeg", 0.86).split(",")[1] };
  }

  // Einmal ablaufende Animation (Zeit 0 … dur), letzter Frame bleibt stehen.
  const once = (draw, fps, dur) => {
    const n = Math.round(dur * fps);
    return {
      frames: Array.from({ length: n + 1 }, (_, i) => () => draw(i / fps)),
      delays: (i, len) => (i === len - 1 ? 60000 : Math.round(1000 / fps)),
      repeat: -1,
    };
  };

  const res = {};
  const replyCrop = [180, 60, 2400];
  const sprite = await load("data:image/png;base64," + plane);
  const planeFrames = Array.from({ length: PLANE.count }, (_, i) => {
    const f = document.createElement("canvas");
    f.width = f.height = PLANE.size;
    f.getContext("2d").drawImage(sprite, (i % PLANE.cols) * PLANE.size, ((i / PLANE.cols) | 0) * PLANE.size, PLANE.size, PLANE.size, 0, 0, PLANE.size, PLANE.size);
    return f;
  });
  // Palindrom: vorwärts und zurück, ohne die Endbilder doppelt, läuft dadurch nahtlos.
  const pingpong = [...planeFrames.keys(), ...[...planeFrames.keys()].reverse().slice(1, -1)];
  const SPLIT = 880; // links: Logo + Headline (einmal), rechts: Papierflieger (Schleife)
  for (const [lang, lines, dur] of [["de", ["Deine Nachricht", "ist angekommen."], 3.0], ["en", ["Your message", "has arrived."], 2.9]]) {
    const h = header({ W: 1200, H: 640, crop: replyCrop, lines, size: 80, planeFrames });
    const ctx = h.c.getContext("2d");
    const grab = (t, p) => { h.draw(t, p); return ctx.getImageData(0, 0, 1200, 640).data.slice(); };
    const full = 1200 * 640 * 4;
    // Die dunkle Ecke (Verlauf um die Schnittkante) zusätzlich gewichten, sonst hat
    // die Palette dort zu grobe Stufen und an x = SPLIT entsteht eine sichtbare Kante.
    h.draw(dur, 0);
    const corner = ctx.getImageData(640, 0, 560, 400).data;
    const sample = new Uint8ClampedArray(full * 3 + corner.length * 3);
    sample.set(grab(dur, 0), 0);
    sample.set(grab(dur, Math.floor(planeFrames.length / 2)), full);
    sample.set(grab(dur * 0.4, planeFrames.length - 1), full * 2);
    for (let k = 0; k < 3; k++) sample.set(corner, full * 3 + corner.length * k);
    const palette = quantize(sample, 255);
    res[`reply-${lang}`] = encodeGif(h.c, { ...once(t => h.draw(t, 0), 16, dur), region: [0, 0, SPLIT, 640], palette });
    res[`reply-${lang}-loop`] = encodeGif(h.c, {
      frames: pingpong.map(p => () => h.draw(dur, p)),
      delays: () => Math.round(1000 / PLANE.fps),
      repeat: 0,
      region: [SPLIT, 0, 1200 - SPLIT, 640],
      palette,
      tolerance: 18,
      still: () => h.draw(dur, 0),
    });
  }
  {
    const h = header({ W: 1200, H: 400, crop: [300, 520, 2400], lines: ["Neue Anfrage."], size: 76 });
    res["anfrage"] = encodeGif(h.c, once(t => h.draw(t), 20, 2.0));
  }

  // Porträt mit umlaufendem Lichtbogen (Endlosschleife, wie PortraitRing)
  {
    const S = 192, c = document.createElement("canvas");
    c.width = S; c.height = S;
    const ctx = c.getContext("2d");
    const cx = S / 2, r = 64;
    const draw = t => {
      ctx.fillStyle = "#141E23";
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = "rgba(77,190,243,0.15)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cx, r * 1.12, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(77,190,243,0.08)";
      ctx.beginPath(); ctx.arc(cx, cx, r * 1.05, 0, Math.PI * 2); ctx.stroke();
      const a0 = (t / 4) * Math.PI * 2 - Math.PI / 2;
      const g = ctx.createConicGradient(a0, cx, cx);
      g.addColorStop(0, "rgba(77,190,243,0)");
      g.addColorStop(80 / 360, "rgba(77,190,243,0.9)");
      g.addColorStop(160 / 360, "rgba(77,190,243,0)");
      g.addColorStop(1, "rgba(77,190,243,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cx, r * 1.22, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cx, r, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(portraitImg, 120, 20, 560, 560, cx - r, cx - r, r * 2, r * 2);
      ctx.restore();
    };
    res["berkant"] = encodeGif(c, {
      frames: Array.from({ length: 60 }, (_, i) => () => draw(i / 15)),
      delays: () => Math.round(1000 / 15),
      repeat: 0,
    });
  }

  // Logo-Lockup für den Footer (transparent)
  {
    const c = document.createElement("canvas");
    c.width = 400; c.height = 64;
    const ctx = c.getContext("2d");
    drawLogo(ctx, 4, 4, 56, BLUE400, 1);
    wordmark(ctx, 72, 34, 30, 1, BLUE400);
    res["logo"] = { png: c.toDataURL("image/png").split(",")[1] };
  }
  return res;
}, { hero, portrait, plane, PLANE });

for (const [name, r] of Object.entries(jobs)) {
  if (r.gif) fs.writeFileSync(path.join(out, `${name}.gif`), Buffer.from(r.gif, "base64"));
  if (r.still && name !== "berkant") fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(r.still, "base64"));
  if (r.png) fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(r.png, "base64"));
}
await browser.close();
for (const f of fs.readdirSync(out)) console.log(f, (fs.statSync(path.join(out, f)).size / 1024).toFixed(0) + " KB");
