import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePageMeta } from "../../hooks/usePageMeta";
import { Card } from "../Card";
import { PrimaryButton, TertiaryButton } from "../Button";
import { FadeIn, FadeInGroup } from "../FadeIn";
import { Blocks, Check, Minus, Server, Wrench } from "lucide-react";
import { TechIcon, hasTechIcon } from "../TechIcon";
import { Link } from "react-router-dom";
import { FAQSection } from "../FAQSection";
import { CheckItem } from "../CheckItem";
import logoUrl from "../../../imports/Logo_GA_Webdesign.svg";
import { ServiceList } from "../ServiceList";
import { useCopy, useLocalePath } from "../../../i18n";

// ─── Tooltip ──────────────────────────────────────────────────────────────────
function InfoTooltip({ text, onGradient = false }: { text: string; onGradient?: boolean }) {
  const moreLabel = useCopy({ de: "Mehr erfahren", en: "Learn more" });
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [pinned, setPinned] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  function getPos() {
    if (!btnRef.current) return null;
    const rect = btnRef.current.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top };
  }

  function handleEnter() {
    if (!pinned) setPos(getPos());
  }

  function handleLeave() {
    if (!pinned) setPos(null);
  }

  function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    if (pinned) {
      setPinned(false);
      setPos(null);
    } else {
      setPinned(true);
      setPos(getPos());
    }
  }

  // Close pinned tooltip when tapping/clicking anywhere else
  useEffect(() => {
    if (!pinned) return;
    function dismiss() {
      setPinned(false);
      setPos(null);
    }
    const id = setTimeout(() => {
      document.addEventListener("pointerdown", dismiss, { once: true });
    }, 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [pinned]);

  return (
    <span className="inline-flex items-center align-middle">
      <button
        ref={btnRef}
        type="button"
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onClick={handleClick}
        className="ml-0.5 inline-flex items-center justify-center rounded-full select-none shrink-0 transition-all duration-200"
        style={
          onGradient
            ? {
                width: 15,
                height: 15,
                background: "rgba(255,255,255,0.25)",
                border: "1px solid rgba(255,255,255,0.55)",
                color: "#fff",
                fontSize: 9,
                fontWeight: 700,
                lineHeight: 1,
                cursor: "default",
              }
            : {
                width: 15,
                height: 15,
                background: "rgb(var(--blue-400-rgb) / 0.12)",
                border: "1px solid rgb(var(--blue-400-rgb) / 0.28)",
                color: "var(--blue-400)",
                fontSize: 9,
                fontWeight: 700,
                lineHeight: 1,
                cursor: "default",
              }
        }
        aria-label={moreLabel}
      >
        i
      </button>
      {/* Portal: umgeht Stacking-Contexts der Karten, damit der Tooltip über der Navbar liegt */}
      {pos &&
        createPortal(
          <span
            role="tooltip"
            className="z-[9999] w-56 rounded-xl px-3 py-2.5 text-[12px] text-ink-200 leading-relaxed pointer-events-none"
            style={{
              position: "fixed",
              left: pos.x,
              top: pos.y - 8,
              transform: "translateX(-50%) translateY(-100%)",
              background: "rgb(var(--ink-950-rgb) / 0.97)",
              border: "1px solid rgb(var(--blue-400-rgb) / 0.18)",
              backdropFilter: "blur(12px)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
            }}
          >
            {text}
          </span>,
          document.body
        )}
    </span>
  );
}

// ─── Webseite-Preiskarte (dunkel, groß) ────────────────────────────────────────
type FeatureGroup = { label: string; points: string[] };

const websiteFeatureGroups: { de: FeatureGroup[]; en: FeatureGroup[] } = {
  de: [
  {
    label: "Design",
    points: [
      "Individuelles Design",
      "Mobil-optimiert & schön auf allen Geräten",
      "Auf deine Marke angepasst",
      "Barrierefrei nach WCAG 2.2 AA",
    ],
  },
  {
    label: "Technik",
    points: [
      "Schnelle Ladezeiten & modernste Technologie",
      "SEO- & GEO-Grundlage (Meta-Tags, Schema, Sitemap, llms.txt)",
      "DSGVO-konform, SSL, Impressum & Datenschutz",
      "Funktionen auf deine Bedürfnisse zugeschnitten",
    ],
  },
  {
    label: "Deployment",
    points: [
      "Domain-Setup & Hosting",
      "DSGVO-konform eingerichtet & live geschaltet",
      "Fertig auf deiner Wunsch-Domain",
      "Persönlicher Support auch nach dem Launch",
    ],
  },
  ],
  en: [
  {
    label: "Design",
    points: [
      "Custom design",
      "Mobile-optimized & great on every device",
      "Tailored to your brand",
      "Accessible to WCAG 2.2 AA",
    ],
  },
  {
    label: "Tech",
    points: [
      "Fast load times & the latest technology",
      "SEO & GEO basics (meta tags, schema, sitemap, llms.txt)",
      "GDPR-compliant, SSL, legal notice & privacy policy",
      "Features tailored to your needs",
    ],
  },
  {
    label: "Deployment",
    points: [
      "Domain setup & hosting",
      "GDPR-compliant setup & go-live",
      "Ready on the domain of your choice",
      "Personal support after launch too",
    ],
  },
  ],
};

const WEBSITE_CARD_COPY = {
  de: {
    title: "Deine Webseite",
    tagline: "Komplett. Fertig. Persönlich.",
    price: "auf Anfrage",
    priceNote: "Individuelles Angebot nach Erstgespräch & Anforderungsanalyse",
    moreNote: "Das gehört bei uns zu jeder Webseite. Was du darüber hinaus brauchst, bauen wir dir dazu – von SEO und GEO über ein CMS bis zum Online-Shop.",
    moreLink: "Alle Leistungen ansehen",
    cta: "Erstgespräch vereinbaren",
  },
  en: {
    title: "Your website",
    tagline: "Complete. Ready. Personal.",
    price: "on request",
    priceNote: "Custom quote after an intro call & requirements analysis",
    moreNote: "This comes with every website we build. Whatever else you need, we'll build it in – from SEO and GEO to a CMS or an online store.",
    moreLink: "See all services",
    cta: "Book an intro call",
  },
};

function WebseitePreisCard({ contactTo }: { contactTo: string }) {
  const t = useCopy(WEBSITE_CARD_COPY);
  const featureGroups = useCopy(websiteFeatureGroups);
  const outerRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = outerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    el.style.background = `radial-gradient(520px circle at ${mx}px ${my}px, rgb(var(--blue-400-rgb) / 0.55), rgb(var(--blue-400-rgb) / 0.06) 70%)`;
    if (spotRef.current) {
      spotRef.current.style.background = `radial-gradient(600px circle at ${mx}px ${my}px, rgb(var(--blue-400-rgb) / 0.07), transparent 70%)`;
      spotRef.current.style.opacity = "1";
    }
  }

  function handleLeave() {
    const el = outerRef.current;
    if (!el) return;
    el.style.background = "rgb(var(--blue-400-rgb) / 0.14)";
    if (spotRef.current) spotRef.current.style.opacity = "0";
  }

  return (
    <div
      ref={outerRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="h-full rounded-2xl"
      style={{ background: "rgb(var(--blue-400-rgb) / 0.14)", padding: "1px" }}
    >
      <div
        className="relative overflow-hidden flex flex-col h-full rounded-2xl p-7 xl:p-9 2xl:p-11"
        style={{
          background: "linear-gradient(145deg, rgba(12,22,30,0.99) 0%, rgba(7,14,20,1) 100%)",
        }}
      >
        {/* Spotlight overlay */}
        <div
          ref={spotRef}
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ opacity: 0, transition: "opacity 0.3s" }}
        />

        {/* Content */}
        <div className="relative flex flex-col flex-1">
          {/* Header */}
          <div className="mb-6">
            <h3 className="text-white text-[26px] xl:text-[30px] 2xl:text-[34px] tracking-tight leading-tight mb-1">
              {t.title}
            </h3>
            <p className="text-ink-300 text-[14px] 2xl:text-[15px]">{t.tagline}</p>
          </div>

          {/* Preis */}
          <div className="mb-6">
            <div className="flex items-baseline gap-2">
              <span
                className="text-[42px] xl:text-[50px] font-normal tracking-tight text-blue-400"
              >
                {t.price}
              </span>
            </div>
            <p className="text-ink-400 text-[12px] mt-0.5">{t.priceNote}</p>
          </div>

          <div className="h-px mb-6" style={{ background: "rgb(var(--blue-400-rgb) / 0.1)" }} />

          {/* Features – gestaffelt nach Design / Technik / Deployment */}
          <div className="space-y-4 mb-6">
            {featureGroups.map((group) => (
              <div key={group.label}>
                <p className="text-[10px] tracking-[0.18em] font-medium text-ink-400 mb-2">
                  {group.label}
                </p>
                <ul className="space-y-2">
                  {group.points.map((p) => (
                    <CheckItem key={p} className="text-ink-200 text-[13px] xl:text-[14px]">
                      {p}
                    </CheckItem>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Mehr als der Standard: Verweis auf die Leistungen oben */}
          <p
            className="mb-6 pt-5 text-ink-300 text-[13px] xl:text-[14px] leading-relaxed"
            style={{ borderTop: "1px solid rgb(var(--blue-400-rgb) / 0.1)" }}
          >
            {t.moreNote}{" "}
            <a
              href="#webseite"
              className="text-blue-200 underline decoration-blue-400/40 underline-offset-4 transition-colors duration-200 hover:text-blue-100 hover:decoration-blue-100"
            >
              {t.moreLink}
            </a>
          </p>

          {/* CTA */}
          <div className="mt-auto">
            <PrimaryButton
              to={contactTo}
              className="w-full justify-center !rounded-xl py-3.5 text-[14px] xl:text-[15px] font-semibold"
            >
              {t.cta}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Hosting-Karte ─────────────────────────────────────────────────────────────
// Ohne Preise: Die Karte zählt auf, was zum Betrieb der Seite gehört.
const HOSTING_COPY = {
  de: {
    title: "Hosting & Domain",
    body: "Wir kümmern uns um alles – Hosting, Domain, Datenbank und Einrichtung. Du musst dich um nichts kümmern.",
    items: [
      "Hosting deiner Webseite, monatlich kündbar",
      "Beschaffung & Einrichtung deiner Wunschdomain",
      "Einbindung deiner vorhandenen Domain",
      "Datenbank, wenn deine Seite eine braucht",
      "SSL-Verschlüsselung (HTTPS)",
      "Regelmäßige Prüfung der Erreichbarkeit",
    ],
  },
  en: {
    title: "Hosting & domain",
    body: "We take care of everything – hosting, your domain, a database and the setup. You don't have to worry about a thing.",
    items: [
      "Hosting for your website, cancel monthly",
      "Registering & setting up the domain you want",
      "Connecting your existing domain",
      "A database, if your site needs one",
      "SSL encryption (HTTPS)",
      "Regular uptime checks",
    ],
  },
};

function HostingCard() {
  const t = useCopy(HOSTING_COPY);
  return (
    <Card>
      <div className="flex items-center gap-2 mb-3">
        <div
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg"
          style={{ background: "rgb(var(--blue-400-rgb) / 0.1)", border: "1px solid rgb(var(--blue-400-rgb) / 0.18)" }}
        >
          <Server size={16} style={{ color: "var(--blue-400)" }} />
        </div>
        <h3 className="text-white text-[17px] xl:text-[19px] 2xl:text-[21px] font-medium">{t.title}</h3>
      </div>
      <p className="text-ink-300 text-[13px] 2xl:text-[14px] leading-relaxed mb-5">
        {t.body}
      </p>
      <ul className="space-y-1.5">
        {t.items.map((item) => (
          <CheckItem key={item} className="text-ink-300 text-[12px] xl:text-[13px]">
            {item}
          </CheckItem>
        ))}
      </ul>
    </Card>
  );
}

// ─── Wartung-Karte ─────────────────────────────────────────────────────────────
// Keine festen Pakete: Die Karte zeigt das Leistungsspektrum, das Paket wird
// pro Kunde zusammengestellt (mit oder ohne CMS).
type WartungGroup = {
  title: string;
  items: { label: string; tip?: string }[];
};

const WARTUNG_COPY = {
  de: {
    title: "Wartung",
    body: "Damit deine Webseite dauerhaft sicher und aktuell bleibt. Ob mit oder ohne CMS: Wir stellen dein Wartungspaket individuell zusammen – aus den Leistungen, die deine Seite wirklich braucht.",
    groups: [
      {
        title: "Technik & Sicherheit",
        items: [
          { label: "Überwachung deiner Webseite" },
          { label: "Meldung und Beratung bei Problemen" },
          { label: "Sicherheits- & Datenschutzupdates" },
          { label: "Technische Instandhaltung" },
          { label: "Barrierefreiheit (WCAG) erhalten" },
        ],
      },
      {
        title: "Inhalte",
        items: [
          {
            label: "Inhaltsanpassungen",
            tip: "Texte, Bilder oder kleine Inhalte auf deiner Webseite werden auf Wunsch aktualisiert oder angepasst.",
          },
          {
            label: "Inhaltserweiterungen",
            tip: "Eine komplett neue Sektion oder ein neues Element wird deiner Webseite hinzugefügt – z. B. eine neue Unterseite, ein neues Formular oder ein Galerie-Bereich.",
          },
        ],
      },
    ] as WartungGroup[],
    note: "Was dein Paket umfasst und wie oft wir Inhalte für dich pflegen, legen wir gemeinsam fest.",
    cta: "Wartung anfragen",
  },
  en: {
    title: "Maintenance",
    body: "Keeps your website secure and up to date for the long haul. With or without a CMS, we put together a maintenance plan around you – made up of the services your site actually needs.",
    groups: [
      {
        title: "Tech & security",
        items: [
          { label: "Monitoring your website" },
          { label: "Alerts and advice when problems come up" },
          { label: "Security & privacy updates" },
          { label: "Technical upkeep" },
          { label: "Ongoing accessibility (WCAG)" },
        ],
      },
      {
        title: "Content",
        items: [
          {
            label: "Content updates",
            tip: "We'll update or tweak text, images or small bits of content on your website whenever you ask.",
          },
          {
            label: "Content additions",
            tip: "We add a brand-new section or element to your website – like a new subpage, a new form or a gallery.",
          },
        ],
      },
    ] as WartungGroup[],
    note: "We'll agree together on what your plan covers and how often we update your content.",
    cta: "Ask about maintenance",
  },
};

function WartungCard({ contactTo }: { contactTo: string }) {
  const t = useCopy(WARTUNG_COPY);

  return (
    <Card>
      <div className="flex items-center gap-2 mb-3">
        <div
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg"
          style={{ background: "rgb(var(--blue-400-rgb) / 0.1)", border: "1px solid rgb(var(--blue-400-rgb) / 0.18)" }}
        >
          <Wrench size={16} style={{ color: "var(--blue-400)" }} />
        </div>
        <h3 className="text-white text-[17px] xl:text-[19px] 2xl:text-[21px] font-medium">{t.title}</h3>
      </div>
      <p className="text-ink-300 text-[13px] 2xl:text-[14px] leading-relaxed mb-6">
        {t.body}
      </p>

      {/* Leistungsspektrum in zwei Gruppen */}
      <div className="divide-y" style={{ borderColor: "rgb(var(--blue-400-rgb) / 0.07)" }}>
        {t.groups.map((group) => (
          <div key={group.title} className="py-4 first:pt-0 last:pb-0">
            <h4 className="mb-2.5 text-[15px] xl:text-[16px] font-semibold text-white">{group.title}</h4>
            <ul className="space-y-1.5">
              {group.items.map((item) => (
                <CheckItem key={item.label} className="text-ink-300 text-[12px] xl:text-[13px]">
                  {item.label}
                  {item.tip && <>{"\u00A0"}<InfoTooltip text={item.tip} /></>}
                </CheckItem>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Individuell statt Paketstufen */}
      <div
        className="mt-5 pt-5 flex flex-col gap-3"
        style={{ borderTop: "1px solid rgb(var(--blue-400-rgb) / 0.1)" }}
      >
        <p className="text-ink-300 text-[13px] xl:text-[14px] leading-relaxed">{t.note}</p>
        <div>
          <TertiaryButton to={contactTo}>{t.cta}</TertiaryButton>
        </div>
      </div>
    </Card>
  );
}

// ─── Konzept: individuell statt Baukasten ──────────────────────────────────────
const STACK = ["Astro", "Next.js", "React", "TypeScript", "Tailwind CSS", "Headless CMS"];

type VergleichRow = { topic: string; ours: string; wp: string; wpGood?: boolean };

const VERGLEICH: { de: VergleichRow[]; en: VergleichRow[] } = {
  de: [
  {
    topic: "Ladezeit",
    ours: "Fertige Seiten, die sofort ausgeliefert werden – ohne Datenbankabfrage bei jedem Aufruf.",
    wp: "Viel ungenutzter Code aus Vorlagen und Erweiterungen wird bei jedem Besuch mitgeladen.",
  },
  {
    topic: "Sicherheit",
    ours: "Keine Plugins, kein öffentlicher Admin-Login – kaum Angriffsfläche.",
    wp: "Plugins, Erweiterungen und Login-Seiten sind häufige Einfallstore für Angriffe.",
  },
  {
    topic: "Wartung",
    ours: "Kein ständiges Update-Karussell. Was einmal läuft, läuft.",
    wp: "Erweiterungen und Vorlagen brauchen laufend Updates – oder du bist an Plattform und Abo gebunden.",
  },
  {
    topic: "Design",
    ours: "Jedes Detail frei gestaltet, genau passend zu deiner Marke.",
    wp: "Die Vorlage gibt Raster und Grenzen vor, individuelle Wünsche gehen oft nur über Umwege.",
  },
  {
    topic: "Google",
    ours: "Schlanker Code und sehr gute Core Web Vitals – eine starke Basis für SEO.",
    wp: "Überladene Vorlagen und Page-Builder können die Seite bremsen – und damit das Ranking.",
  },
  {
    topic: "Inhalte pflegen",
    ours: "Auf Wunsch mit maßgeschneidertem CMS – nur die Felder, die du wirklich brauchst.",
    wp: "Einfach zu bedienen. Das ist die echte Stärke von Baukästen.",
    wpGood: true,
  },
  ],
  en: [
  {
    topic: "Load time",
    ours: "Prebuilt pages that are served instantly – with no database query on every visit.",
    wp: "Lots of unused code from templates and plugins gets loaded on every visit.",
  },
  {
    topic: "Security",
    ours: "Without plugins or a public admin login, there's barely anything to attack.",
    wp: "Plugins, extensions and login pages are common entry points for attacks.",
  },
  {
    topic: "Maintenance",
    ours: "No endless cycle of updates. Once it runs, it keeps running.",
    wp: "Plugins and templates need constant updates – or you're locked into a platform and subscription.",
  },
  {
    topic: "Design",
    ours: "Every detail designed freely to fit your brand exactly.",
    wp: "The template sets the grid and the limits. Custom requests often take workarounds.",
  },
  {
    topic: "Google",
    ours: "Lean code and excellent Core Web Vitals – a strong foundation for SEO.",
    wp: "Bloated templates and page builders can slow your site down – and your ranking with it.",
  },
  {
    topic: "Editing content",
    ours: "A custom CMS if you want one – with only the fields you actually need.",
    wp: "Easy to use. That's where site builders really shine.",
    wpGood: true,
  },
  ],
};

const KONZEPT_COPY = {
  de: {
    titleA: "Handgebaut",
    titleB: "statt Baukasten.",
    body: "Wir nutzen keine fertige Vorlage aus dem Baukasten, sondern programmieren jede Webseite individuell – mit Astro oder Next.js. Das Ergebnis: schneller, sicherer und genau so, wie du es dir vorstellst.",
    stackLabel: "Unsere Technologien",
    colOurs: "G&A Webdesign",
    colBuilder: "Baukastensysteme",
  },
  en: {
    titleA: "Hand-built",
    titleB: "instead of a site builder.",
    body: "Instead of a ready-made site builder template, we code every website from scratch with Astro or Next.js. The result: faster, more secure and exactly how you picture it.",
    stackLabel: "Our tech stack",
    colOurs: "G&A Webdesign",
    colBuilder: "Site builders",
  },
};

function KonzeptSection() {
  const t = useCopy(KONZEPT_COPY);
  const rows = useCopy(VERGLEICH);
  return (
    <section aria-labelledby="konzept-heading" className="mt-24 2xl:mt-32">
      <FadeInGroup className="grid gap-12 lg:gap-16 2xl:gap-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start">
        <FadeIn className="lg:sticky lg:top-32">
          <h2
            id="konzept-heading"
            className="text-white text-[clamp(26px,4vw,52px)] tracking-tight leading-[1.08] text-balance"
          >
            {t.titleA}{" "}
            <span
              className="text-blue-400"
            >
              {t.titleB}
            </span>
          </h2>
          <p className="mt-5 text-ink-300 text-[15px] xl:text-[16px] 2xl:text-[18px] leading-relaxed max-w-md 2xl:max-w-lg">
            {t.body}
          </p>
          <ul className="mt-7 flex flex-wrap gap-2" aria-label={t.stackLabel}>
            {STACK.map((tech) => (
              <li
                key={tech}
                className="inline-flex items-center gap-2 rounded-full border border-blue-400/[0.18] bg-blue-400/[0.07] py-1 pl-2.5 pr-3.5 text-[12px] xl:text-[13px] 2xl:text-[14px] text-brand-light"
              >
                {hasTechIcon(tech) ? (
                  <TechIcon name={tech} className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                ) : (
                  <Blocks size={14} strokeWidth={1.75} aria-hidden className="shrink-0 text-blue-400" />
                )}
                {tech}
              </li>
            ))}
          </ul>
        </FadeIn>

        <FadeIn delay={0.1}>
          <div
            className="relative overflow-hidden rounded-2xl [--pad:24px] [--c1:120px] xl:[--pad:32px] xl:[--c1:140px]"
            style={{
              background: "linear-gradient(135deg, rgb(var(--ink-900-rgb) / 0.97) 0%, rgb(var(--ink-950-rgb) / 0.99) 100%)",
              border: "1px solid rgb(var(--blue-400-rgb) / 0.1)",
            }}
          >
            {/* Leuchtband hinter unserer Spalte (ab sm). Lage aus Innenabstand,
                erster Spalte und gap-6 (24px) berechnet, 12px Überstand je Seite. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 hidden sm:block left-[calc(var(--pad)+var(--c1)+12px)] w-[calc((100%-2*var(--pad)-var(--c1)-48px)/2+24px)]"
              style={{
                background:
                  "linear-gradient(180deg, rgb(var(--blue-400-rgb) / 0.13) 0%, rgb(var(--blue-400-rgb) / 0.05) 100%)",
                borderLeft: "1px solid rgb(var(--blue-400-rgb) / 0.22)",
                borderRight: "1px solid rgb(var(--blue-400-rgb) / 0.22)",
              }}
            >
              <div className="h-0.5 w-full bg-blue-400" />
            </div>

            {/* Spaltenköpfe – ab sm, mobil trägt jede Zeile ihre eigenen Labels */}
            <div
              aria-hidden
              className="relative hidden sm:grid grid-cols-[var(--c1)_1fr_1fr] gap-6 px-[var(--pad)] pt-6 xl:pt-7 pb-4 items-end"
              style={{ borderBottom: "1px solid rgb(var(--blue-400-rgb) / 0.1)" }}
            >
              <span />
              <span className="inline-flex items-center gap-2.5 text-white text-[15px] xl:text-[17px] font-semibold tracking-tight">
                <img src={logoUrl} alt="" className="h-6 w-auto shrink-0" />
                {t.colOurs}
              </span>
              <span className="text-ink-400 text-[11px] xl:text-[12px] tracking-[0.18em] font-medium">{t.colBuilder}</span>
            </div>

            <ul className="relative">
              {rows.map((row) => (
                <li
                  key={row.topic}
                  className="grid gap-3 sm:gap-6 sm:grid-cols-[var(--c1)_1fr_1fr] px-[var(--pad)] py-5 xl:py-6 border-t first:border-t-0"
                  style={{ borderColor: "rgb(var(--blue-400-rgb) / 0.07)" }}
                >
                  <h3 className="text-white text-[15px] xl:text-[16px] 2xl:text-[17px] font-medium leading-normal">
                    {row.topic}
                  </h3>
                  <p className="flex items-start gap-2.5 text-white text-[14px] 2xl:text-[15px] leading-normal max-sm:rounded-xl max-sm:border max-sm:border-blue-400/20 max-sm:bg-blue-400/[0.08] max-sm:p-3">
                    <span className="flex shrink-0 items-center" style={{ height: "1.5em" }} aria-hidden>
                      <Check size={16} strokeWidth={3} className="text-brand" />
                    </span>
                    <span>
                      <span className="sm:sr-only flex items-center gap-2 mb-1.5 text-brand text-[13px] font-semibold">
                        <img src={logoUrl} alt="" className="h-6 w-auto shrink-0" />
                        {t.colOurs}
                      </span>
                      {row.ours}
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5 text-ink-400 text-[14px] 2xl:text-[15px] leading-normal max-sm:px-3">
                    <span className="flex shrink-0 items-center" style={{ height: "1.5em" }} aria-hidden>
                      {row.wpGood ? (
                        <Check size={15} strokeWidth={2.5} className="text-ink-300" />
                      ) : (
                        <Minus size={15} strokeWidth={2.5} className="text-ink-400" />
                      )}
                    </span>
                    <span>
                      <span className="sm:sr-only text-ink-400 text-[11px] tracking-[0.14em] block mb-0.5">
                        {t.colBuilder}
                      </span>
                      {row.wp}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </FadeIn>
      </FadeInGroup>
    </section>
  );
}

// ─── Preise Section ─────────────────────────────────────────────────────────────
const PREISE_COPY = {
  de: {
    titleA: "Dein Angebot.",
    titleB: "Maßgeschneidert.",
    body: "Jede Webseite braucht etwas anderes. Deshalb stellen wir Webseite, Hosting und Wartung so zusammen, wie es zu dir passt – und du siehst vorab im Angebot, was es kostet.",
  },
  en: {
    titleA: "Your quote.",
    titleB: "Tailor-made.",
    body: "Every website needs something different. That's why we put together your website, hosting and maintenance in the way that suits you – and you'll see what it costs upfront in your quote.",
  },
};

function PreiseSection({ contactTo }: { contactTo: string }) {
  const t = useCopy(PREISE_COPY);
  return (
    <section id="preise" className="mt-24 2xl:mt-32 scroll-mt-32">
      <FadeIn>
        <h2 className="text-white text-[clamp(26px,4vw,52px)] tracking-tight leading-tight max-w-2xl 2xl:max-w-3xl mb-3">
          {t.titleA}{" "}
          <span
            className="text-blue-400"
          >
            {t.titleB}
          </span>
        </h2>
        <p className="text-ink-300 text-[15px] xl:text-[16px] 2xl:text-[17px] leading-relaxed max-w-xl 2xl:max-w-2xl">
          {t.body}
        </p>
      </FadeIn>

      <div className="mt-10 2xl:mt-14 grid grid-cols-1 lg:grid-cols-2 gap-6 2xl:gap-8 items-start">
        {/* Webseite Card (links, groß) */}
        <FadeIn delay={0} className="h-full">
          <WebseitePreisCard contactTo={contactTo} />
        </FadeIn>

        {/* Rechte Spalte: Hosting + Wartung */}
        <div className="flex flex-col gap-6 2xl:gap-8">
          <FadeIn delay={0.08}>
            <HostingCard />
          </FadeIn>
          <FadeIn delay={0.16}>
            <WartungCard contactTo={contactTo} />
          </FadeIn>
        </div>
      </div>

    </section>
  );
}

const PAGE_COPY = {
  de: {
    metaTitle: "Leistungen – Webdesign, SEO & GEO aus dem Schwarzwald | G&A Webdesign",
    metaDescription: "Individuelle Webseiten mit Astro oder Next.js, dazu SEO, GEO für ChatGPT & KI-Suche, Google & ChatGPT Ads, Corporate Design, Social Media, KI-Chatbots, CMS, Hosting und Wartung. Alles aus einer Hand.",
    h1Accent: "Deine Webseite",
    h1Rest: "– fertig, ohne Stress.",
    intro: "Du bekommst alles aus einer Hand: von der Gestaltung über die Technik bis dahin, dass dich deine Kunden bei Google und in KI-Suchen finden. Öffne eine Leistung, um zu sehen, was genau dahintersteckt.",
    introProjects: "Wie das in der Praxis aussieht, zeigen",
    introProjectsLink: "unsere Projekte",
    extrasTitle: "Du brauchst noch etwas anderes?",
    extrasBody: "Kein Problem – sag uns, was du brauchst, und wir finden gemeinsam eine Lösung.",
    extrasCta: "Erzähl uns davon",
    ctaTitle: "Wie läuft die Zusammenarbeit ab?",
    ctaBody: "Von der ersten Anfrage bis zur fertigen Webseite – in 7 transparenten Schritten.",
    ctaButton: "Ablauf ansehen",
  },
  en: {
    metaTitle: "Services – Web Design, SEO & GEO from the Black Forest | G&A Webdesign",
    metaDescription: "Custom websites built with Astro or Next.js, plus SEO, GEO for ChatGPT & AI search, Google & ChatGPT ads, corporate design, social media, AI chatbots, CMS, hosting and maintenance. All from one team.",
    h1Accent: "Your website",
    h1Rest: "– done, without the stress.",
    intro: "You get everything from one team: from design and development to making sure customers find you on Google and in AI search. Open a service to see exactly what's involved.",
    introProjects: "You can see what that looks like in practice in",
    introProjectsLink: "our projects",
    extrasTitle: "Need something else?",
    extrasBody: "No problem – tell us what you need and we'll figure it out together.",
    extrasCta: "Tell us about it",
    ctaTitle: "What's it like to work with us?",
    ctaBody: "From your first inquiry to a finished website – in 7 transparent steps.",
    ctaButton: "See the process",
  },
};

export function Leistungen() {
  const t = useCopy(PAGE_COPY);
  const lp = useLocalePath();
  usePageMeta({
    title: t.metaTitle,
    description: t.metaDescription,
  });
  return (
    <main id="main-content" className="mx-auto max-w-6xl xl:max-w-7xl 2xl:max-w-[1440px] px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 pt-36 sm:pt-44 lg:pt-52 xl:pt-60 2xl:pt-72 pb-12 xl:pb-20 2xl:pb-28">
      <FadeIn>
        <h1 className="text-white text-[clamp(36px,6vw,84px)] tracking-tight leading-[1.05] max-w-4xl 2xl:max-w-5xl">
          <span
            className="text-blue-400"
          >
            {t.h1Accent}
          </span>{" "}
          {t.h1Rest}
        </h1>
        <p className="mt-6 max-w-2xl 2xl:max-w-3xl text-[16px] xl:text-[18px] 2xl:text-[20px] text-ink-300 leading-relaxed">
          {t.intro}{" "}
          {t.introProjects}{" "}
          <Link
            to={lp("/projekte")}
            className="text-blue-200 underline decoration-blue-400/40 underline-offset-4 transition-colors duration-200 hover:text-blue-100 hover:decoration-blue-100"
          >
            {t.introProjectsLink}
          </Link>
          .
        </p>
      </FadeIn>

      {/* Alle Leistungen, aufklappbar */}
      <div className="mt-20 2xl:mt-28">
        <ServiceList />
      </div>

      {/* Etwas anderes? */}
      <FadeIn>
        <div className="mt-20 2xl:mt-28">
          <h2 className="text-white text-[clamp(22px,2.6vw,34px)] tracking-tight">{t.extrasTitle}</h2>
          <p className="mt-2 mb-4 text-ink-300 text-[15px] xl:text-[16px] leading-relaxed max-w-xl">{t.extrasBody}</p>
          <TertiaryButton to={lp("/kontakt")}>{t.extrasCta}</TertiaryButton>
        </div>
      </FadeIn>

      {/* Konzept: warum individuell statt Baukasten */}
      <KonzeptSection />

      {/* Preise */}
      <PreiseSection contactTo={lp("/kontakt")} />

      {/* FAQ */}
      <FAQSection />

      {/* CTA → Ablauf */}
      <FadeIn>
        <div className="mt-16 2xl:mt-24 text-center">
          <h2 className="text-white text-[28px] xl:text-[34px] 2xl:text-[42px] mb-3">
            {t.ctaTitle}
          </h2>
          <p className="text-ink-300 text-[15px] xl:text-[16px] 2xl:text-[18px] mb-8 max-w-xl 2xl:max-w-2xl mx-auto">
            {t.ctaBody}
          </p>
          <PrimaryButton to={lp("/ablauf")}>
            {t.ctaButton}
          </PrimaryButton>
        </div>
      </FadeIn>
    </main>
  );
}