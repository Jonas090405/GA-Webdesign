// Vercel Function: POST /api/contact
// Nimmt das Kontaktformular entgegen und verschickt über Resend
//   1. die Anfrage an uns (Antworten gehen per Reply-To direkt an den Absender)
//   2. eine Eingangsbestätigung an den Absender (best effort)
//
// Umgebungsvariablen (Vercel → Project Settings → Environment Variables):
//   RESEND_API_KEY      Pflicht. Resend-Key mit Sendezugriff auf ga-webdesign.de
//   CONTACT_TO_EMAIL    Optional. Empfänger, mehrere mit Komma getrennt
//   CONTACT_FROM_EMAIL  Optional. Absender, muss auf ga-webdesign.de liegen

declare const process: { env: Record<string, string | undefined> };

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_TO = "Berkant@ga-webdesign.de";
const DEFAULT_FROM = "G&A Webdesign <kontakt@ga-webdesign.de>";
const REPLY_TO = "Berkant@ga-webdesign.de";
const PHONE = "+49 176 3464 9177";
const SITE = "https://ga-webdesign.de";

const LIMITS = { name: 100, email: 254, phone: 30, message: 5000, subject: 120 };

// Einfache Drosselung pro Instanz: höchstens 5 Anfragen je IP in 10 Minuten.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter(t => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > RATE_MAX;
}

type Payload = {
  name: string;
  email: string;
  phone: string;
  message: string;
  subject: string;
  language: "de" | "en";
  website: string; // Honeypot
};

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function parse(body: unknown): Payload | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const p: Payload = {
    name: str(b.name, LIMITS.name),
    email: str(b.email, LIMITS.email),
    phone: str(b.phone, LIMITS.phone),
    message: str(b.message, LIMITS.message),
    subject: str(b.subject, LIMITS.subject) || "Anfrage über die Website",
    language: b.language === "en" ? "en" : "de",
    website: str(b.website, 200),
  };
  if (p.name.length < 2) return null;
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(p.email)) return null;
  if (p.phone && !/^[\+\d\s\-\(\)\/]{6,20}$/.test(p.phone)) return null;
  if (p.message.length < 20) return null;
  return p;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Kopfzeilen dürfen keine Zeilenumbrüche enthalten.
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ");

async function sendEmail(apiKey: string, email: Record<string, unknown>): Promise<Response> {
  return fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(email),
  });
}

// ─── E-Mail-Gestaltung ────────────────────────────────────────────────────────
// Dunkle Markenwelt (Schwarzwald bei Nacht) wie auf der Website, Farben aus BRAND.md.
// Kopfbilder sind GIFs aus public/email (Logo zeichnet sich, Headline entsteht
// Wort für Wort) und laufen damit auch in Gmail und Outlook-App. Outlook für
// Windows zeigt per Conditional Comment das fertige JPG. Die Live-Texte steigen
// in Apple Mail per CSS-Animation auf, alle anderen Clients zeigen sie direkt.
// Bilder neu erzeugen: node scripts/email-assets.mjs

const ASSETS = `${SITE}/email`;
// Nach neuem `node scripts/email-assets.mjs` hochzählen, sonst zeigen Gmail & Co. die alten Bilder aus dem Cache.
const V = "?v=4";
const C = {
  ink950: "#0D1115",
  ink850: "#141E23",
  ink100: "#D3E0E8",
  ink300: "#8EA3B1",
  ink400: "#7A8F9E",
  line: "#1E3440", // Blau 400 / 12 % auf Ink 850, als Vollfarbe für Outlook
  blue200: "#ADDFF9",
  blue400: "#4DBEF3",
  blue800: "#00567C",
};
const FONT_HEAD = "'Bricolage Grotesque',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const FONT_BODY = "'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

function layout(opts: { lang: string; title: string; preheader: string; body: string }): string {
  return `<!doctype html>
<html lang="${opts.lang}" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(opts.title)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
@font-face{font-family:'Bricolage Grotesque';font-weight:200 800;font-display:swap;src:url(${ASSETS}/bricolage.woff2) format('woff2')}
@font-face{font-family:'Inter';font-weight:100 900;font-display:swap;src:url(${ASSETS}/inter.woff2) format('woff2')}
:root{color-scheme:dark;supported-color-schemes:dark}
body{margin:0!important;padding:0!important;background:${C.ink950}}
a{color:${C.blue400}}
::selection{background:${C.blue400};color:${C.ink950}}
.btn:hover{background:#006999!important}
.ghost:hover{border-color:${C.blue400}!important}
@media (max-width:620px){
  .px{padding-left:24px!important;padding-right:24px!important}
  .stack{display:block!important;width:100%!important}
  .stack-gap{padding-top:16px!important;padding-left:0!important}
  .h1{font-size:28px!important}
  .bc{display:inline-block!important}
}
</style>
<style>
@media (prefers-reduced-motion:no-preference){
  @keyframes rise{from{opacity:0;transform:translateY(10px);filter:blur(6px)}to{opacity:1;transform:none;filter:blur(0)}}
  .rise{animation:rise .9s cubic-bezier(.22,1,.36,1) both}
  .d1{animation-delay:1.1s}.d2{animation-delay:1.25s}.d3{animation-delay:1.4s}.d4{animation-delay:1.55s}.d5{animation-delay:1.7s}
}
</style>
</head>
<body style="margin:0;padding:0;background:${C.ink950}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(opts.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ink950}" bgcolor="${C.ink950}">
<tr><td align="center" style="padding:0">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
${opts.body}
</table>
</td></tr>
</table>
</body>
</html>`;
}

function heroImg(src: string, width: number, height: number, alt: string): string {
  return `<img src="${ASSETS}/${src}${V}" width="${width}" height="${height}" alt="${esc(alt)}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0;outline:none;text-decoration:none;color:#FFFFFF;font-family:${FONT_HEAD};font-size:28px;font-weight:500;background:${C.ink950}">`;
}
// GIF für alle, fertiges JPG für Outlook unter Windows (spielt keine GIFs ab).
const gifOrJpg = (name: string, width: number, height: number, alt: string) =>
  `<!--[if mso]>${heroImg(`${name}.jpg`, width, height, alt)}<![endif]-->
<!--[if !mso]><!-->${heroImg(`${name}.gif`, width, height, alt)}<!--<![endif]-->`;

function heroImage(name: string, height: number, alt: string): string {
  return `<tr><td style="padding:0;line-height:0;font-size:0">
${gifOrJpg(name, 600, height, alt)}
</td></tr>`;
}

// Kopf der Bestätigung in zwei Teilen: links Logo + Headline (läuft einmal ab),
// rechts der Papierflieger aus Higgsfield (Endlosschleife).
function heroSplit(name: string, alt: string): string {
  const cell = "padding:0;line-height:0;font-size:0;vertical-align:top";
  return `<tr><td style="padding:0;line-height:0;font-size:0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="440" style="width:73.333%;${cell}">${gifOrJpg(name, 440, 320, alt)}</td>
<td width="160" style="width:26.667%;${cell}">${gifOrJpg(`${name}-loop`, 160, 320, "")}</td>
</tr></table>
</td></tr>`;
}

function button(href: string, label: string, primary: boolean): string {
  const style = primary
    ? `background:${C.blue800};color:#FFFFFF;border:1px solid ${C.blue800}`
    : `background:transparent;color:${C.blue200};border:1px solid #2A4B5C`;
  return `<a href="${href}" class="${primary ? "btn" : "ghost"}" style="${style};display:inline-block;white-space:nowrap;padding:13px 22px;border-radius:999px;font-family:${FONT_BODY};font-size:15px;font-weight:600;line-height:1;text-decoration:none;mso-padding-alt:0">${label}</a>`;
}

function footer(lines: string[]): string {
  return `<tr><td class="px" style="padding:40px 40px 48px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid ${C.line};padding-top:28px">
<a href="${SITE}" style="text-decoration:none"><img src="${ASSETS}/logo.png${V}" width="150" height="24" alt="G&amp;A Webdesign" style="display:block;border:0;height:24px;width:150px;color:${C.blue400};font-family:${FONT_HEAD};font-size:16px"></a>
${lines.map(l => `<p style="margin:14px 0 0;font-family:${FONT_BODY};font-size:12px;line-height:1.6;color:${C.ink400}">${l}</p>`).join("\n")}
</td></tr></table>
</td></tr>`;
}

const ADDRESS = "G&amp;A Webdesign GbR · Leopoldstraße 1 · 78112 St. Georgen im Schwarzwald";
const footLinks = (site: string, imprint: string, privacy: string) =>
  [
    [SITE, site],
    [`${SITE}/impressum`, imprint],
    [`${SITE}/datenschutz`, privacy],
  ]
    .map(([href, label]) => `<a href="${href}" style="color:${C.ink300};text-decoration:underline;text-underline-offset:2px">${label}</a>`)
    .join(" &nbsp;·&nbsp; ");

// ─── E-Mail an uns ────────────────────────────────────────────────────────────

const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "49")}`;

function notification(p: Payload) {
  const received = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
  const origin = p.subject.replace(/^Anfrage\s+/i, "");
  const lang = p.language === "en" ? "Englisch" : "Deutsch";
  const replySubject = p.language === "en" ? "Your request at G&A Webdesign" : "Deine Anfrage bei G&A Webdesign";
  // „Antworten“ öffnet eine fertige Antwort: Anrede mit Vornamen, Platz zum Schreiben,
  // darunter die Anfrage als Zitat. Gekürzt, weil manche Mailprogramme lange mailto-Links abschneiden.
  const first = safeName(p.name);
  const day = new Intl.DateTimeFormat(p.language === "en" ? "en-GB" : "de-DE", {
    timeZone: "Europe/Berlin",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const quoted = (p.message.length > 1500 ? `${p.message.slice(0, 1500).trimEnd()} …` : p.message)
    .split(/\r?\n/)
    .map(l => `> ${l}`)
    .join("\r\n");
  const replyBody = [
    p.language === "en" ? (first ? `Hi ${first},` : "Hi,") : first ? `Hallo ${first},` : "Hallo,",
    "",
    "",
    "",
    p.language === "en" ? `Your message from ${day}:` : `Deine Nachricht vom ${day}:`,
    quoted,
  ].join("\r\n");
  const mailto = `mailto:${encodeURIComponent(p.email).replace("%40", "@")}?subject=${encodeURIComponent(replySubject)}&body=${encodeURIComponent(replyBody)}`;

  const rows: [string, string][] = [
    ["E-Mail", `<a href="mailto:${esc(p.email)}" style="color:${C.blue400};text-decoration:none">${esc(p.email)}</a>`],
    ["Telefon", p.phone ? `<a href="tel:${esc(p.phone.replace(/[^\d+]/g, ""))}" style="color:${C.blue400};text-decoration:none">${esc(p.phone)}</a>` : `<span style="color:${C.ink400}">nicht angegeben</span>`],
    ["Sprache", lang],
  ];

  const buttons = [
    button(mailto, "Antworten", true),
    p.phone ? button(`tel:${esc(p.phone.replace(/[^\d+]/g, ""))}`, "Anrufen", false) : "",
    p.phone ? button(waLink(p.phone), "WhatsApp", false) : "",
  ]
    .filter(Boolean)
    .map(b => `<td class="bc" style="padding:0 10px 10px 0">${b}</td>`)
    .join("");

  const body = `${heroImage("anfrage", 200, "Neue Anfrage.")}
<tr><td class="px" style="padding:8px 40px 0">
<h1 class="h1 rise d1" style="margin:0;font-family:${FONT_HEAD};font-size:32px;line-height:1.15;font-weight:500;letter-spacing:-0.02em;color:#FFFFFF">${esc(p.name)}</h1>
<p class="rise d1" style="margin:8px 0 0;font-family:${FONT_BODY};font-size:14px;line-height:1.5;color:${C.ink400}">${esc(origin)} · ${esc(received)} Uhr</p>
</td></tr>
<tr><td class="px rise d2" style="padding:24px 40px 0">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${buttons}</tr></table>
</td></tr>
<tr><td class="px rise d3" style="padding:22px 40px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:${FONT_BODY};font-size:15px;line-height:1.5">
${rows
  .map(
    ([k, v]) =>
      `<tr><td width="96" style="padding:12px 0;border-top:1px solid ${C.line};color:${C.ink400};vertical-align:top">${k}</td><td style="padding:12px 0;border-top:1px solid ${C.line};color:${C.ink100}">${v}</td></tr>`,
  )
  .join("\n")}
</table>
</td></tr>
<tr><td class="px rise d4" style="padding:28px 40px 0">
<p style="margin:0 0 12px;font-family:${FONT_BODY};font-size:13px;line-height:1.4;font-weight:600;color:${C.ink300}">Nachricht</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ink850};border:1px solid ${C.line};border-radius:16px" bgcolor="${C.ink850}">
<tr><td style="padding:22px 24px;font-family:${FONT_BODY};font-size:16px;line-height:1.65;color:${C.ink100};white-space:pre-wrap;word-break:break-word">${esc(p.message)}</td></tr>
</table>
</td></tr>
${footer([`Gesendet über das Kontaktformular auf ga-webdesign.de. Antworten auf diese Mail gehen direkt an ${esc(p.name)}.`])}`;

  const html = layout({ lang: "de", title: `Neue Anfrage: ${p.name}`, preheader: p.message.slice(0, 140), body });
  const text = [
    "Neue Anfrage über ga-webdesign.de",
    "",
    `Name: ${p.name}`,
    `E-Mail: ${p.email}`,
    `Telefon: ${p.phone || "–"}`,
    `Herkunft: ${p.subject}`,
    `Sprache: ${lang}`,
    `Eingang: ${received} Uhr`,
    "",
    "Nachricht:",
    p.message,
  ].join("\n");
  return { html, text };
}

// ─── Eingangsbestätigung an den Absender ─────────────────────────────────────
// Enthält bewusst keine frei eingegebene Nachricht, damit das Formular nicht
// als Spam-Schleuder an fremde Adressen taugt. Den Namen nur, wenn er harmlos aussieht.

const WHATSAPP = waLink(PHONE);
const TEL = `tel:${PHONE.replace(/\s/g, "")}`;

const AUTO_REPLY = {
  de: {
    subject: "Deine Nachricht ist angekommen – G&A Webdesign",
    alt: "Deine Nachricht ist angekommen.",
    preheader: "Wir schauen uns deine Anfrage an und melden uns so schnell wie möglich bei dir.",
    hello: (n: string) => (n ? `Hallo ${n},` : "Hallo,"),
    body: [
      "danke, dass du dich bei uns meldest. Wir schauen uns deine Anfrage in Ruhe an und melden uns so schnell wie möglich bei dir.",
      "Bis dahin musst du nichts weiter tun.",
    ],
    contactRole: "Dein Ansprechpartner bei G&amp;A Webdesign",
    contactText: "Eilt es? Dann ruf mich an oder schreib mir auf WhatsApp.",
    whatsapp: "Auf WhatsApp schreiben",
    bye: "Viele Grüße aus dem Schwarzwald",
    team: "Berkant &amp; Jonas",
    site: "Website",
    imprint: "Impressum",
    privacy: "Datenschutz",
    note: "Diese E-Mail wurde automatisch verschickt, weil jemand über ga-webdesign.de eine Anfrage mit dieser Adresse gesendet hat.",
    waText: "Hallo Berkant, ich habe euch gerade über die Website geschrieben.",
  },
  en: {
    subject: "Your message has arrived – G&A Webdesign",
    alt: "Your message has arrived.",
    preheader: "We'll look at your request and get back to you as soon as we can.",
    hello: (n: string) => (n ? `Hi ${n},` : "Hi,"),
    body: [
      "thanks for getting in touch. We'll take a proper look at your request and get back to you as soon as we can.",
      "There's nothing else you need to do in the meantime.",
    ],
    contactRole: "Your contact at G&amp;A Webdesign",
    contactText: "In a hurry? Give me a call or message me on WhatsApp.",
    whatsapp: "Message on WhatsApp",
    bye: "Best regards from the Black Forest",
    team: "Berkant &amp; Jonas",
    site: "Website",
    imprint: "Legal notice",
    privacy: "Privacy",
    note: "This email was sent automatically because someone submitted a request with this address on ga-webdesign.de.",
    waText: "Hi Berkant, I just sent you a message through your website.",
  },
};

// Vorname für die Anrede; leer, wenn der Name nach Link oder Adresse aussieht.
function safeName(name: string): string {
  if (name.length > 60 || /https?:|www\.|@|\.[a-z]{2,}\b|[<>]/i.test(name)) return "";
  return name.split(/\s+/)[0];
}

function autoReply(p: Payload) {
  const t = AUTO_REPLY[p.language];
  const hello = t.hello(safeName(p.name));
  const p16 = `font-family:${FONT_BODY};font-size:16px;line-height:1.65;color:${C.ink300}`;
  const wa = `${WHATSAPP}?text=${encodeURIComponent(t.waText)}`;

  const body = `${heroSplit(`reply-${p.language}`, t.alt)}
<tr><td class="px" style="padding:8px 40px 0">
<p class="rise d1" style="margin:0 0 16px;font-family:${FONT_BODY};font-size:17px;line-height:1.6;color:${C.ink100}">${esc(hello)}</p>
${t.body.map((line, i) => `<p class="rise d${i + 2}" style="margin:0 0 16px;${p16}">${esc(line)}</p>`).join("\n")}
</td></tr>
<tr><td class="px rise d4" style="padding:20px 40px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ink850};border:1px solid ${C.line};border-radius:20px" bgcolor="${C.ink850}">
<tr><td style="padding:24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td class="stack" width="96" valign="top" style="width:96px;padding:0">
<img src="${ASSETS}/berkant.gif${V}" width="96" height="96" alt="Berkant Agyar" style="display:block;width:96px;height:96px;border:0;border-radius:48px">
</td>
<td class="stack stack-gap" valign="middle" style="padding:0 0 0 20px">
<p style="margin:0;font-family:${FONT_HEAD};font-size:21px;line-height:1.2;font-weight:500;letter-spacing:-0.01em;color:#FFFFFF">Berkant Agyar</p>
<p style="margin:4px 0 0;font-family:${FONT_BODY};font-size:14px;line-height:1.5;color:${C.ink400}">${t.contactRole}</p>
<p style="margin:12px 0 0;font-family:${FONT_BODY};font-size:15px;line-height:1.55;color:${C.ink300}">${t.contactText}</p>
</td>
</tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px"><tr>
<td class="bc" style="padding:0 10px 10px 0">${button(wa, t.whatsapp, true)}</td>
<td class="bc" style="padding:0 10px 10px 0">${button(TEL, PHONE.replace(/ /g, "&nbsp;"), false)}</td>
</tr></table>
</td></tr>
</table>
</td></tr>
<tr><td class="px rise d5" style="padding:32px 40px 0">
<p style="margin:0;${p16}">${t.bye}</p>
<p style="margin:4px 0 0;font-family:${FONT_HEAD};font-size:19px;line-height:1.3;font-weight:500;color:#FFFFFF">${t.team}</p>
</td></tr>
${footer([ADDRESS, footLinks(t.site, t.imprint, t.privacy), esc(t.note)])}`;

  const html = layout({ lang: p.language, title: t.alt, preheader: t.preheader, body });
  const text = [
    hello,
    "",
    ...t.body.flatMap(l => [l, ""]),
    t.contactText,
    `Berkant Agyar · ${PHONE} · ${WHATSAPP}`,
    "",
    t.bye,
    "Berkant & Jonas",
    "",
    "G&A Webdesign GbR · Leopoldstraße 1 · 78112 St. Georgen im Schwarzwald",
    SITE,
    "",
    t.note,
  ].join("\n");
  return { subject: t.subject, html, text };
}

// ─── Handler ──────────────────────────────────────────────────────────────────

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export async function POST(request: Request): Promise<Response> {
  // Nur Aufrufe von der eigenen Seite annehmen
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    if (!origin || !host || new URL(origin).host !== host) return json(403, { error: "forbidden" });
  } catch {
    return json(403, { error: "forbidden" });
  }

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) return json(429, { error: "rate_limited" });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "invalid_json" });
  }

  const p = parse(body);
  if (!p) return json(400, { error: "invalid_input" });

  // Honeypot gefüllt: Bot. Erfolg vortäuschen, nichts senden.
  if (p.website) return json(200, { ok: true });

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("RESEND_API_KEY fehlt");
    return json(500, { error: "not_configured" });
  }
  const from = process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM;
  const to = (process.env.CONTACT_TO_EMAIL || DEFAULT_TO)
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);

  const n = notification(p);
  const res = await sendEmail(apiKey, {
    from,
    to,
    reply_to: p.email,
    subject: oneLine(`${p.subject}: ${p.name}`),
    html: n.html,
    text: n.text,
  });
  if (!res.ok) {
    console.error("Resend-Fehler (Anfrage):", res.status, await res.text());
    return json(502, { error: "send_failed" });
  }

  const a = autoReply(p);
  const ack = await sendEmail(apiKey, {
    from,
    to: [p.email],
    reply_to: REPLY_TO,
    subject: a.subject,
    html: a.html,
    text: a.text,
  }).catch(err => {
    console.warn("Resend-Fehler (Bestätigung):", err);
    return null;
  });
  if (ack && !ack.ok) console.warn("Resend-Fehler (Bestätigung):", ack.status, await ack.text());

  return json(200, { ok: true });
}

export function GET(): Response {
  return json(405, { error: "method_not_allowed" });
}
