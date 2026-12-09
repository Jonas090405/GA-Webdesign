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

// ─── E-Mail an uns ────────────────────────────────────────────────────────────

function notification(p: Payload) {
  const rows: [string, string][] = [
    ["Name", p.name],
    ["E-Mail", p.email],
    ["Telefon", p.phone || "–"],
    ["Herkunft", p.subject],
    ["Sprache", p.language.toUpperCase()],
  ];
  const html = `<!doctype html><html lang="de"><body style="margin:0;padding:24px;background:#F5F7F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0D1115">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #D3E0E8">
<tr><td style="padding:28px 32px 8px">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#006999">Neue Anfrage</p>
<h1 style="margin:0;font-size:22px;line-height:1.3">${esc(p.name)}</h1>
</td></tr>
<tr><td style="padding:16px 32px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.5">
${rows
  .map(
    ([k, v]) =>
      `<tr><td style="padding:6px 0;width:110px;color:#55687A;vertical-align:top">${k}</td><td style="padding:6px 0">${
        k === "E-Mail" ? `<a href="mailto:${esc(v)}" style="color:#006999">${esc(v)}</a>` : esc(v)
      }</td></tr>`,
  )
  .join("\n")}
</table>
</td></tr>
<tr><td style="padding:8px 32px 32px">
<p style="margin:0 0 8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#55687A">Nachricht</p>
<div style="font-size:15px;line-height:1.6;white-space:pre-wrap;padding:16px;background:#F5F7F8;border-radius:8px">${esc(p.message)}</div>
<p style="margin:20px 0 0;font-size:13px;color:#55687A">Direkt auf diese E-Mail antworten, um ${esc(p.name)} zu schreiben.</p>
</td></tr>
</table></body></html>`;
  const text = [
    "Neue Anfrage über ga-webdesign.de",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "Nachricht:",
    p.message,
  ].join("\n");
  return { html, text };
}

// ─── Eingangsbestätigung an den Absender ─────────────────────────────────────
// Enthält bewusst keine frei eingegebene Nachricht, damit das Formular nicht
// als Spam-Schleuder an fremde Adressen taugt. Den Namen nur, wenn er harmlos aussieht.

const AUTO_REPLY = {
  de: {
    subject: "Danke für deine Anfrage – G&A Webdesign",
    hello: (n: string) => (n ? `Hallo ${n},` : "Hallo,"),
    body: [
      "danke für deine Nachricht. Wir haben deine Anfrage erhalten und melden uns so schnell wie möglich bei dir.",
      `Wenn es eilt, erreichst du Berkant direkt unter ${PHONE}, auch per WhatsApp.`,
    ],
    bye: "Viele Grüße",
    note: "Diese E-Mail wurde automatisch verschickt, weil jemand über ga-webdesign.de eine Anfrage mit dieser Adresse gesendet hat.",
  },
  en: {
    subject: "Thanks for your request – G&A Webdesign",
    hello: (n: string) => (n ? `Hi ${n},` : "Hi,"),
    body: [
      "thanks for your message. We've received your request and will get back to you as soon as we can.",
      `If it's urgent, you can reach Berkant directly at ${PHONE}, on WhatsApp too.`,
    ],
    bye: "Best regards",
    note: "This email was sent automatically because someone submitted a request with this address on ga-webdesign.de.",
  },
};

function safeName(name: string): string {
  if (name.length > 60 || /https?:|www\.|@|\.[a-z]{2,}\b|[<>]/i.test(name)) return "";
  return name;
}

function autoReply(p: Payload) {
  const t = AUTO_REPLY[p.language];
  const hello = t.hello(safeName(p.name));
  const html = `<!doctype html><html lang="${p.language}"><body style="margin:0;padding:24px;background:#F5F7F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0D1115">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #D3E0E8">
<tr><td style="padding:32px 32px 8px;font-size:15px;line-height:1.6">
<p style="margin:0 0 16px">${esc(hello)}</p>
${t.body.map(line => `<p style="margin:0 0 16px">${esc(line)}</p>`).join("\n")}
<p style="margin:24px 0 0">${t.bye}<br><strong>G&amp;A Webdesign</strong></p>
</td></tr>
<tr><td style="padding:24px 32px 28px">
<p style="margin:0;padding-top:16px;border-top:1px solid #D3E0E8;font-size:12px;line-height:1.5;color:#55687A">
G&amp;A Webdesign GbR · <a href="${SITE}" style="color:#006999">ga-webdesign.de</a><br>${esc(t.note)}
</p>
</td></tr>
</table></body></html>`;
  const text = [hello, "", ...t.body.flatMap(l => [l, ""]), t.bye, "G&A Webdesign", "", SITE, "", t.note].join("\n");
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
