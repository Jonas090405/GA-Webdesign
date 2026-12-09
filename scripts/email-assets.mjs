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

const html = `<!doctype html><html><head><style>
@font-face{font-family:Bricolage;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:200 800}
body{margin:0;background:#0D1115}
</style></head><body><script>${gifenc}</script></body></html>`;

const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.load('500 40px Bricolage'));

const jobs = await page.evaluate(async ({ hero, portrait }) => {
  const { GIFEncoder, quantize, applyPalette } = window.gifenc;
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

  // Briefmarke: helles Papier mit Zähnung, tiefblauer Druck, Logo in Blau 400.
  function makeStamp() {
    const w = 128, h = 156, r = 5, step = 16;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.fillStyle = INK100;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "destination-out";
    const holes = (x0, y0, x1, y1) => {
      const len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / step);
      for (let i = 0; i <= n; i++) {
        ctx.beginPath();
        ctx.arc(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    holes(0, 0, w, 0); holes(0, h, w, h); holes(0, 0, 0, h); holes(w, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    const m = 13;
    const g = ctx.createLinearGradient(0, m, 0, h - m);
    g.addColorStop(0, "#0A3A52");
    g.addColorStop(1, "#06212F");
    ctx.fillStyle = g;
    ctx.fillRect(m, m, w - 2 * m, h - 2 * m);
    ctx.strokeStyle = "rgba(77,190,243,0.35)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(m + 6, m + 6, w - 2 * m - 12, h - 2 * m - 12);
    drawLogo(ctx, (w - 54) / 2, (h - 56) / 2, 56, BLUE400, 1);
    return c;
  }
  const STAMP = makeStamp();

  // Stempel: Doppelring mit Haken, daneben die Wellenlinien der Entwertung.
  function postmark(ctx, cx, cy, t, t0) {
    const ring = prog(t, t0, 0.55), check = prog(t, t0 + 0.3, 0.45), waves = prog(t, t0 + 0.15, 0.7);
    if (ring <= 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.strokeStyle = "rgba(77,190,243,0.92)";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    for (const rr of [40, 32]) {
      ctx.beginPath();
      ctx.arc(0, 0, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ring);
      ctx.stroke();
    }
    if (check > 0) {
      const pts = [[-12, 1], [-3, 10], [14, -9]];
      const seg1 = Math.hypot(9, 9), seg2 = Math.hypot(17, 19), L = seg1 + seg2;
      ctx.setLineDash([L, L]);
      ctx.lineDashOffset = L * (1 - check);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (waves > 0) {
      const x0 = -48, x1 = -170;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 - (x0 - x1) * waves, -40, (x0 - x1) * waves + 2, 80);
      ctx.clip();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "rgba(77,190,243,0.5)";
      for (const oy of [-15, 0, 15]) {
        ctx.beginPath();
        for (let x = x0; x >= x1; x -= 2) {
          const y = oy + Math.sin((x / 34) * Math.PI * 2) * 4.5;
          x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Marke landet wie aufgedrückt: kommt groß und unscharf, setzt mit Schatten auf.
  function stampDrop(ctx, x, y, t, t0) {
    const p = (t - t0) / 0.5;
    if (p <= 0) return;
    const e = ease(p);
    const s = 1 + 0.45 * (1 - e);
    const rot = (-16 + 10 * e) * (Math.PI / 180);
    ctx.save();
    ctx.globalAlpha = Math.min(1, p * 2.5);
    ctx.translate(x + STAMP.width / 2, y + STAMP.height / 2);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowOffsetY = 6 + 18 * (1 - e);
    ctx.shadowBlur = 18 + 30 * (1 - e);
    ctx.filter = `blur(${(1 - e) * 5}px)`;
    ctx.drawImage(STAMP, -STAMP.width / 2, -STAMP.height / 2);
    ctx.restore();
  }

  function header({ W, H, crop, lines, size, stamp }) {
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
    return {
      c,
      draw(t) {
        background(ctx, W, H, crop);
        drawLogo(ctx, pad, 52, 56, "#FFFFFF", prog(t, 0, 1.0));
        wordmark(ctx, pad + 72, 52 + 28, 30, prog(t, 0.45, 0.6), "#FFFFFF");
        const words = headline(ctx, lines, pad - 2, baseY, size, t, 0.55);
        const lineStart = 0.55 + words * 0.11;
        lightLine(ctx, pad, H - pad + 2, lineLen, prog(t, lineStart, 0.9));
        if (stamp) {
          const sx = W - pad - STAMP.width, sy = 48;
          stampDrop(ctx, sx, sy, t, lineStart + 0.25);
          postmark(ctx, sx + 6, sy + 116, t, lineStart + 0.7);
        }
      },
    };
  }

  function encodeGif(scene, { fps, dur, hold, repeat }) {
    const { c, draw } = scene;
    const ctx = c.getContext("2d");
    const n = Math.round(dur * fps);
    const frames = [];
    for (let i = 0; i <= n; i++) {
      draw(i / fps);
      frames.push(ctx.getImageData(0, 0, c.width, c.height).data.slice());
    }
    // Eine Palette für alle Frames, aus Anfang, Mitte und Ende
    const sample = new Uint8ClampedArray(frames[0].length * 3);
    sample.set(frames[0], 0);
    sample.set(frames[Math.floor(n / 2)], frames[0].length);
    sample.set(frames[n], frames[0].length * 2);
    const palette = quantize(sample, 255);
    const T = palette.length; // Index für "unverändert" (transparent)
    palette.push([0, 0, 0]);
    const gif = GIFEncoder();
    let prev = null;
    // Geordnetes Dithering (Bayer 4×4) gegen Stufen im Nebel. Es hängt nur von der
    // Pixelposition ab, unveränderte Flächen bleiben also von Frame zu Frame gleich.
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const W = c.width;
    const dither = f => {
      const d = new Uint8ClampedArray(f);
      for (let k = 0, px = 0; k < d.length; k += 4, px++) {
        const x = px % W, y = (px / W) | 0;
        const o = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 10;
        d[k] += o; d[k + 1] += o; d[k + 2] += o;
      }
      return d;
    };
    frames.forEach((f, i) => {
      const idx = applyPalette(dither(f), palette.slice(0, T));
      const delay = i === n ? hold : Math.round(1000 / fps);
      if (prev) {
        const diff = new Uint8Array(idx.length);
        for (let k = 0; k < idx.length; k++) diff[k] = idx[k] === prev[k] ? T : idx[k];
        gif.writeFrame(diff, c.width, c.height, { palette, delay, transparent: true, transparentIndex: T, dispose: 1 });
      } else {
        gif.writeFrame(idx, c.width, c.height, { palette, delay, repeat, dispose: 1 });
      }
      prev = idx;
    });
    gif.finish();
    const bytes = gif.bytes();
    let s = ""; for (let k = 0; k < bytes.length; k++) s += String.fromCharCode(bytes[k]);
    draw(dur);
    return { gif: btoa(s), still: c.toDataURL("image/jpeg", 0.86).split(",")[1] };
  }

  const res = {};
  const replyCrop = [180, 60, 2400];
  res["reply-de"] = encodeGif(header({ W: 1200, H: 640, crop: replyCrop, lines: ["Deine Nachricht", "ist angekommen."], size: 80, stamp: true }), { fps: 16, dur: 3.3, hold: 60000, repeat: -1 });
  res["reply-en"] = encodeGif(header({ W: 1200, H: 640, crop: replyCrop, lines: ["Your message", "has arrived."], size: 80, stamp: true }), { fps: 16, dur: 3.2, hold: 60000, repeat: -1 });
  res["anfrage"] = encodeGif(header({ W: 1200, H: 400, crop: [300, 520, 2400], lines: ["Neue Anfrage."], size: 76 }), { fps: 20, dur: 2.0, hold: 60000, repeat: -1 });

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
    res["berkant"] = encodeGif({ c, draw }, { fps: 15, dur: 4 - 1 / 15, hold: Math.round(1000 / 15), repeat: 0 });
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
}, { hero, portrait });

for (const [name, r] of Object.entries(jobs)) {
  if (r.gif) fs.writeFileSync(path.join(out, `${name}.gif`), Buffer.from(r.gif, "base64"));
  if (r.still && name !== "berkant") fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(r.still, "base64"));
  if (r.png) fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(r.png, "base64"));
}
await browser.close();
for (const f of fs.readdirSync(out)) console.log(f, (fs.statSync(path.join(out, f)).size / 1024).toFixed(0) + " KB");
