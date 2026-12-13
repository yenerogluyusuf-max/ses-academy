import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BewerbungsFormular } from "./BewerbungsFormular";
import { ModulAnmeldung } from "./ModulAnmeldung";
import { StimmenListe, YoutubeKlick, type Karte } from "./Stimmen";
import { beitraege, type Beitrag } from "@/i18n/stimmen";
import { Faq } from "./Faq";
import { Naechstes, NaechstesSticker, ProgrammListe, type Eintrag } from "./Programm";
import { bewerbungOffen, fotos, gaeste, modulplan } from "@/i18n/daten";
import { locale, pfad, sprachen, texte, zeitraum, zeitraumKurz, type ModulSlug, type Sprache, type Texte } from "@/i18n";
import { Pfeil } from "./Pfeil";
import { HeroBilder, type HeroBild } from "./HeroBilder";

const SITE = "https://ses.islamrat.de";

/** Build-Datum; Rückblicke erscheinen für Module, die zum Build-Zeitpunkt vorbei sind. */
const heute = () => new Date().toISOString().slice(0, 10);

export function eintraege(l: Sprache): Eintrag[] {
  const t = texte[l];
  return modulplan.map((m) => ({
    ...m,
    titel: t.seminare[m.slug].titel,
    teaser: t.seminare[m.slug].text[0],
    datum: zeitraum(l, m.von, m.bis),
    ortText: m.ort ?? `${t.seminar.ort}: ${t.seminar.ortOffen}`,
    artText: t.programm.art[m.art],
    href: pfad(l, `/seminar/${m.slug}`),
  }));
}

export function metaFuer(l: Sprache, rest = "", titel?: string, beschreibung?: string): Metadata {
  const t = texte[l];
  const languages = Object.fromEntries(sprachen.map((s) => [s, pfad(s, rest)]));
  return {
    metadataBase: new URL(SITE),
    title: titel ? `${titel} | SES Academy` : t.meta.titel,
    description: beschreibung ?? t.meta.beschreibung,
    alternates: { canonical: pfad(l, rest), languages: { ...languages, "x-default": pfad("de", rest) } },
    openGraph: {
      title: titel ?? t.meta.titel,
      description: beschreibung ?? t.meta.beschreibung,
      type: "website",
      siteName: "SES Academy",
      images: [{ url: "/fotos/og.jpg", width: 1200, height: 630 }],
    },
    icons: { icon: [{ url: "/favicon.png", type: "image/png" }] },
  };
}

function Kicker({ children, hell = false }: { children: React.ReactNode; hell?: boolean }) {
  return (
    <p className={`flex items-center gap-3 text-xs font-semibold tracking-[0.2em] uppercase ${hell ? "text-signal" : "text-sage"}`}>
      <span className={`h-px w-8 ${hell ? "bg-signal" : "bg-sage"}`} aria-hidden />
      {children}
    </p>
  );
}

const h2 = "font-display mt-5 text-[clamp(2.4rem,6vw,4.8rem)] leading-[0.95] font-extrabold";

function GaesteListe({ l, t, slug }: { l: Sprache; t: Texte; slug?: ModulSlug }) {
  const liste = slug ? gaeste.filter((g) => g.modul === slug) : gaeste;
  return (
    <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {liste.map((g) => (
        <li key={g.name + g.modul} className="border-t border-line py-4">
          <p className="text-xs font-semibold tracking-[0.15em] text-sage uppercase">{t.formate[g.format]}</p>
          <p className="font-display mt-1 text-xl font-bold">{g.name}</p>
          {g.rolle && <p className="text-ink-soft">{g.rolle[l] ?? g.rolle.de}</p>}
        </li>
      ))}
    </ul>
  );
}

/**
 * Bilder für das Startbild: zuerst das bisherige Auftakt-Foto, danach je Modul ein bis zwei Fotos, neueste zuerst.
 * Bildunterschrift „Modul · Monat Jahr · Ort“ in der Sprache der Seite.
 */
/**
 * Startbild = Aushängeschild (Wunsch Yusuf 16.11.2026: „die besten Bilder, Humza Yousaf etc.“). Nur scharfe Aufnahmen
 * mit starken Motiven, als eigene Hochformat-Ausschnitte (public/fotos/start-*.jpg, 4:5 wie der Rahmen) aus den
 * größten verfügbaren Originalen – keine kleinen Instagram-Ausschnitte mehr, die beim Vergrößern unscharf werden.
 * Bei bekannten Gästen steht der Name in der Bildzeile.
 */
// position: Ankerpunkt für den querformatigen Rahmen auf Tablets (5:4), damit Gesichter im Bild bleiben.
const heroAuswahl: { src: string; slug: ModulSlug; altVon: string; position: string; wer?: Record<Sprache, string> }[] = [
  {
    src: "/fotos/start-yousaf.jpg", slug: "auftakt", altVon: "/fotos/yousaf.jpg", position: "object-[50%_18%]",
    wer: { de: "Humza Yousaf, ehem. First Minister von Schottland", tr: "Humza Yousaf, İskoçya eski Başbakanı", en: "Humza Yousaf, former First Minister of Scotland", fr: "Humza Yousaf, ancien Premier ministre d’Écosse", nl: "Humza Yousaf, oud-premier van Schotland" },
  },
  {
    src: "/fotos/start-podium.jpg", slug: "demokratie", altVon: "/fotos/nov-podium-demokratie.jpg", position: "object-[50%_55%]",
    wer: { de: "Ruprecht Polenz und Shada Islam", tr: "Ruprecht Polenz ve Shada Islam", en: "Ruprecht Polenz and Shada Islam", fr: "Ruprecht Polenz et Shada Islam", nl: "Ruprecht Polenz en Shada Islam" },
  },
  {
    src: "/fotos/start-workshop.jpg", slug: "demokratie", altVon: "/fotos/nov-workshop-flipchart.jpg", position: "object-[50%_45%]",
    wer: { de: "Gruppenarbeit", tr: "Grup çalışması", en: "Group work", fr: "Travail en groupe", nl: "Groepswerk" },
  },
  {
    src: "/fotos/start-kesici.jpg", slug: "auftakt", altVon: "/fotos/kesici.jpg", position: "object-[50%_25%]",
    wer: { de: "Burhan Kesici, Vorsitzender des Islamrats", tr: "Burhan Kesici, İslam Konseyi Başkanı", en: "Burhan Kesici, Chairman of the Islamrat", fr: "Burhan Kesici, président de l’Islamrat", nl: "Burhan Kesici, voorzitter van de Islamrat" },
  },
  { src: "/fotos/start-publikum.jpg", slug: "auftakt", altVon: "/fotos/publikum.jpg", position: "object-[50%_40%]" },
  { src: "/fotos/start-panel.jpg", slug: "auftakt", altVon: "/fotos/hero.jpg", position: "object-[50%_62%]" },
];

/** Der volle Auftakt-Titel ist für die Bildzeile zu lang. */
const auftaktKurz: Record<Sprache, string> = { de: "Auftakt", tr: "Açılış", en: "Launch", fr: "Lancement", nl: "Aftrap" };

function heroBilder(l: Sprache): HeroBild[] {
  const t = texte[l];
  const monat = new Intl.DateTimeFormat(locale[l], { month: "long", year: "numeric", timeZone: "Europe/Berlin" });
  const zeile = (slug: ModulSlug, wer?: string) => {
    const m = modulplan.find((x) => x.slug === slug);
    const titel = slug === "auftakt" ? auftaktKurz[l] : t.seminare[slug].titel.split(" – ")[0];
    const wann = m ? monat.format(new Date(`${m.von}T12:00:00Z`)) : null;
    // mit Namen: „Humza Yousaf, … · Auftakt · April 2026“; ohne: „Auftakt · April 2026 · Köln“
    return (wer ? [wer, titel, wann] : [titel, wann, m?.ort ? "Köln" : null]).filter(Boolean).join(" · ");
  };
  return heroAuswahl.map((b) => {
    const alt = b.altVon === "/fotos/hero.jpg" ? t.hero.fotoAlt : fotos[b.slug]?.find((x) => x.src === b.altVon)?.alt[l] ?? "";
    return { src: b.src, alt, text: zeile(b.slug, b.wer?.[l]), position: b.position };
  });
}

export function Startseite({ l }: { l: Sprache }) {
  const t = texte[l];
  const e = eintraege(l);
  const h = t.hero;

  return (
    <>
      {/* HERO */}
      <section>
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-8 pb-14 sm:px-6 sm:pt-14 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-14 lg:px-10 lg:pb-20">
          <div>
            <h1 className="ohne-trennung font-display text-[clamp(3.1rem,6.2vw,5rem)] leading-[0.88] font-extrabold">
              <span className="sr-only">SES Academy – </span>
              {h.zeilen[0]}
              <br />
              {h.zeilen[1]}
              <br />
              <span className="marker">{h.zeilen[2]}</span>
            </h1>
            <p className="font-serif mt-8 text-2xl italic">{h.claim}</p>
            <p className="mt-4 max-w-xl text-lg text-ink-soft">{h.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={pfad(l, "/bewerbung/")} className="rounded-full bg-ink px-7 py-4 font-semibold text-paper transition hover:bg-forest">
                {t.bewerbungSeite.nav} <Pfeil className="ml-1.5" />
              </a>
              <a href="#programm" className="rounded-full px-7 py-4 font-semibold ring-1 ring-ink/25 transition hover:bg-paper-deep">
                {h.ctaProgramm}
              </a>
            </div>
          </div>

          <div className="relative">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-paper-deep sm:aspect-[5/4] lg:aspect-[4/5]">
              <HeroBilder bilder={heroBilder(l)} />
            </div>
            <NaechstesSticker
              eintraege={e}
              kicker={t.naechstes.kicker}
              inKoeln={t.naechstes.inKoeln}
              kurzDaten={modulplan.map((m) => zeitraumKurz(l, m.von, m.bis))}
            />
          </div>
        </div>

        <div className="overflow-hidden border-y border-ink bg-ink py-4 text-paper" aria-hidden>
          <div className="laufband flex w-max gap-10 whitespace-nowrap">
            {[...t.laufband, ...t.laufband].map((w, i) => (
              <span key={i} className="font-display flex items-center gap-10 text-2xl font-bold sm:text-3xl">
                {w}
                <span className="text-signal">✺</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ECKDATEN */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10">
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [h.laufzeitLabel, h.laufzeit],
            [h.ortLabel, h.ort],
            [h.alterLabel, h.alter],
            [h.kostenLabel, h.kosten],
          ].map(([k, v]) => (
            <div key={k} className="border-l-2 border-ink pl-5">
              <dt className="text-sm text-ink-soft">{k}</dt>
              <dd className="font-display mt-1 text-2xl leading-tight font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Naechstes eintraege={e} t={t} />

      {/* KOMPETENZEN */}
      <section id="kompetenzen" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-10">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.35fr]">
            <div>
              <Kicker>{t.kompetenzen.kicker}</Kicker>
              <h2 className={h2}>{t.kompetenzen.titel}</h2>
              <p className="mt-6 max-w-md text-lg text-ink-soft">{t.kompetenzen.intro}</p>
              <div className="relative mt-10 hidden aspect-[4/3] w-full max-w-sm lg:block">
                <Image src="/brand/megafon.png" alt="" fill sizes="384px" className="object-contain" />
              </div>
            </div>
            <ol className="divide-y divide-line border-y border-line">
              {t.kompetenzen.liste.map((k, i) => (
                <li key={k.name} className="group grid grid-cols-[2.5rem_1fr] gap-x-4 py-7">
                  <span className="font-display pt-2 text-sm font-bold text-ink/35">0{i + 1}</span>
                  <div>
                    <p className="font-display text-4xl font-extrabold transition-colors group-hover:text-sage sm:text-5xl">{k.name}</p>
                    <p className="mt-3 text-lg font-semibold">{k.kurz}</p>
                    <p className="mt-1 text-ink-soft">{k.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* PROGRAMM */}
      <section id="programm" className="scroll-mt-20 bg-paper-deep/50">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-10">
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
            <div>
              <Kicker>{t.programm.kicker}</Kicker>
              <h2 className={h2}>{t.programm.titel}</h2>
            </div>
            <p className="text-lg text-ink-soft">{t.programm.intro}</p>
          </div>
          <div className="mt-12">
            <ProgrammListe eintraege={e} t={t} />
          </div>
        </div>
      </section>

      {/* ÜBER + ABLAUF */}
      <section className="bg-forest text-paper">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-10">
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <Kicker hell>{t.ueber.kicker}</Kicker>
              <h2 className={h2}>{t.ueber.titel}</h2>
              <p className="mt-6 text-lg text-paper/80">{t.ueber.text}</p>
            </div>
            <div className="rounded-[2rem] bg-signal p-8 text-ink sm:p-10">
              <p className="font-display text-3xl leading-tight font-extrabold">{t.ueber.fuerWenTitel}</p>
              <p className="mt-4 text-lg">{t.ueber.fuerWenText}</p>
              <p className="font-serif mt-6 text-2xl italic">{t.ueber.fuerWenZusatz}</p>
            </div>
          </div>
          <p className="font-display mt-20 text-2xl font-bold">{t.ueber.ablaufTitel}</p>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.ueber.ablauf.map((a, i) => (
              <li key={a.titel} className="rounded-3xl bg-forest-2 p-7">
                <p className="font-display text-sm font-bold text-signal">0{i + 1}</p>
                <p className="font-display mt-6 text-2xl font-bold">{a.titel}</p>
                <p className="mt-2 text-paper/75">{a.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* RÜCKBLICK */}
      <section id="rueckblick" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-10">
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
            <div>
              <Kicker>{t.rueckblick.kicker}</Kicker>
              <h2 className={h2}>{t.rueckblick.titel}</h2>
            </div>
            <p className="text-lg text-ink-soft">{t.rueckblick.text}</p>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4">
            {(fotos.auftakt ?? []).slice(0, 6).map((f) => (
              <figure key={f.src} className={`relative overflow-hidden rounded-3xl bg-paper-deep ${f.breit ? "col-span-2 aspect-[16/10]" : "aspect-square md:aspect-auto"}`}>
                <Image src={f.src} alt={f.alt[l]} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover transition duration-700 hover:scale-105" />
              </figure>
            ))}
          </div>
          <ul className="mt-6 grid gap-3 md:grid-cols-3">
            {e
              .filter((m) => m.bis < heute())
              .map((m) => {
                const cover = fotos[m.slug]?.[0];
                return (
                  <li key={m.slug}>
                    <Link href={m.href} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white/60 ring-1 ring-line transition hover:bg-white">
                      <div className="relative aspect-[16/9] bg-forest">
                        {cover ? (
                          <Image src={cover.src} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
                        ) : (
                          <div className="muster absolute inset-0 opacity-25" aria-hidden />
                        )}
                        <span className="absolute top-4 left-4 rounded-full bg-paper px-3 py-1 text-xs font-semibold">{m.artText}</span>
                      </div>
                      <div className="flex flex-1 flex-col p-6">
                        <p className="text-sm text-ink-soft">{m.datum}</p>
                        <p className="font-display mt-2 text-xl leading-tight font-bold">{m.titel}</p>
                        <p className="mt-auto pt-5 text-sm font-semibold">
                          {t.berichte.module[m.slug] ? <>{t.berichte.kicker} <Pfeil className="ml-1" /></> : t.berichte.folgt}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
          </ul>
          <p className="font-display mt-16 text-2xl font-bold">{t.rueckblick.gaesteTitel}</p>
          <div className="mt-6">
            <GaesteListe l={l} t={t} />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_2fr] lg:px-10">
          <div>
            <Kicker>{t.faq.kicker}</Kicker>
            <h2 className={h2}>{t.faq.titel}</h2>
          </div>
          <Faq t={t.faq} />
        </div>
      </section>

      <Kontakt l={l} t={t} />
    </>
  );
}

function Kontakt({ l, t }: { l: Sprache; t: Texte }) {
  return (
    <section id="kontakt" className="scroll-mt-20 px-4 pb-24 sm:px-6 lg:px-10">
      <div className="mx-auto grid max-w-7xl gap-8 rounded-[2rem] bg-ink p-8 text-paper sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:items-center lg:p-16">
        <div>
          <p className="font-display text-[clamp(2.2rem,5vw,4rem)] leading-[0.95] font-extrabold">{t.kontakt.titel}</p>
          <p className="mt-4 text-lg text-paper/75">{t.kontakt.text}</p>
          <p className="mt-6 max-w-xl text-paper/60">
            <strong className="text-paper">{t.bewerbung.titel}</strong> {t.bewerbungSeite.status}
          </p>
          <a href={pfad(l, "/bewerbung/")} className="mt-6 inline-block rounded-full px-6 py-3 font-semibold ring-1 ring-paper/30 transition hover:bg-paper hover:text-ink">
            {t.bewerbungSeite.nav} <Pfeil className="ml-1.5" />
          </a>
        </div>
        <a
          href="mailto:info@ses-academy.org?subject=SES%20Academy"
          className="font-display group flex items-center justify-between gap-4 rounded-3xl bg-signal p-6 text-2xl font-bold text-ink transition hover:bg-paper sm:text-3xl"
        >
          <span>
            {t.kontakt.cta}
            <span className="mt-1 block font-sans text-base font-medium">info@ses-academy.org</span>
          </span>
          <Pfeil className="text-3xl" />
        </a>
      </div>
    </section>
  );
}

export function Seminarseite({ l, slug }: { l: Sprache; slug: ModulSlug }) {
  const t = texte[l];
  const e = eintraege(l);
  const i = e.findIndex((m) => m.slug === slug);
  const m = e[i];
  const vorher = e[i - 1];
  const nachher = e[i + 1];
  const hatGaeste = gaeste.some((g) => g.modul === slug);

  return (
    <>
      <article>
        <header className="mx-auto max-w-7xl px-4 pt-10 pb-12 sm:px-6 sm:pt-16 lg:px-10">
          <Link href={`${pfad(l)}#programm`} className="text-sm font-semibold text-ink-soft hover:text-ink">
            <Pfeil richtung="links" className="mr-1.5" />{t.seminar.zurueck}
          </Link>
          <p className="mt-10 w-fit rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-paper">
            {t.programm.modul} {String(i + 1).padStart(2, "0")} · {m.artText}
          </p>
          <h1 className="font-display mt-6 max-w-5xl text-[clamp(2.4rem,6.5vw,5.5rem)] leading-[0.95] font-extrabold">{m.titel}</h1>
          <dl className="mt-10 grid max-w-3xl gap-6 sm:grid-cols-2">
            <div className="border-l-2 border-ink pl-5">
              <dt className="text-sm text-ink-soft">{t.seminar.datum}</dt>
              <dd className="font-display mt-1 text-2xl font-bold">{m.datum}</dd>
            </div>
            <div className="border-l-2 border-ink pl-5">
              <dt className="text-sm text-ink-soft">{t.seminar.ort}</dt>
              <dd className="font-display mt-1 text-2xl font-bold">{m.ort ?? t.seminar.ortOffen}</dd>
            </div>
          </dl>
        </header>

        <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-10">
          <div className="max-w-3xl space-y-5 text-xl leading-relaxed">
            {t.seminare[slug].text.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>

        <ModulAnmeldung l={l} slug={slug} felder={t.bewerbungSeite.felder} rechtlich={{ impressum: t.footer.impressum, datenschutz: t.footer.datenschutz }} />

        {(t.berichte.module[slug] || m.bis < heute()) && (
          <section className="bg-paper-deep/50">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10">
              <Kicker>{t.berichte.kicker}</Kicker>
              {t.berichte.module[slug] ? (() => {
                const b = t.berichte.module[slug]!;
                // Große Einleitung nur bei kurzem erstem Absatz (neue Berichte); ältere, lange Berichte bleiben Fließtext
                const gross = b.absaetze[0].length <= 300;
                const [einleitung, ...rest] = gross ? b.absaetze : ["", ...b.absaetze];
                return (
                  <>
                    {gross && <p className="font-serif mt-6 max-w-4xl text-[1.6rem] leading-snug text-ink sm:text-[1.85rem]">{einleitung}</p>}
                    {b.zahlen && (
                      <dl className="mt-10 grid grid-cols-2 gap-6 lg:grid-cols-4">
                        {b.zahlen.map((z) => (
                          <div key={z.text} className="border-l-2 border-forest pl-5">
                            <dd className="font-display text-4xl leading-none font-extrabold">{z.wert}</dd>
                            <dt className="mt-1.5 text-sm text-ink-soft">{z.text}</dt>
                          </div>
                        ))}
                      </dl>
                    )}
                    <div className={`${gross ? "mt-12" : "mt-8"} grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14`}>
                      <div className="space-y-8">
                        {b.abschnitte
                          ? b.abschnitte.map((x) => (
                              <div key={x.titel}>
                                <h3 className="text-xs font-semibold tracking-[0.18em] text-sage uppercase">{x.titel}</h3>
                                <p className="mt-2 text-lg leading-relaxed">{x.text}</p>
                              </div>
                            ))
                          : <div className="space-y-5 text-lg leading-relaxed">{rest.map((x) => <p key={x}>{x}</p>)}</div>}
                      </div>
                      {b.zitate && (
                        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
                          {b.zitate.map((z) => (
                            <figure key={z.text} className="rounded-3xl bg-forest p-7 text-paper">
                              <span aria-hidden className="font-serif block text-6xl leading-none text-signal">“</span>
                              <blockquote className="font-serif -mt-3 text-2xl leading-snug italic">{z.text.replace(/^[„“"«‘»\s]+|[“”"»’«\s]+$/g, "")}</blockquote>
                              <figcaption className="mt-5 border-t border-white/15 pt-4 text-sm">
                                <span className="font-semibold text-signal">{z.wer}</span>
                                <span className="block text-paper/60">{z.quelle}</span>
                              </figcaption>
                            </figure>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                );
              })() : (
                <p className="font-display mt-6 text-2xl font-bold">{t.berichte.folgt}</p>
              )}
            </div>
          </section>
        )}

        {fotos[slug] && (
          <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10">
            <p className="font-display text-2xl font-bold">{t.seminar.eindruecke}</p>
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
              {fotos[slug]!.map((f) => (
                <figure key={f.src} className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-paper-deep">
                  <Image src={f.src} alt={f.alt[l]} fill sizes="(min-width:768px) 33vw, 50vw" className="object-cover" />
                </figure>
              ))}
            </div>
          </section>
        )}

        {hatGaeste && (
          <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-10">
            <p className="font-display text-2xl font-bold">{t.seminar.gaeste}</p>
            <div className="mt-6">
              <GaesteListe l={l} t={t} slug={slug} />
            </div>
          </section>
        )}

        <nav className="mx-auto grid max-w-7xl gap-3 px-4 pb-24 sm:grid-cols-2 sm:px-6 lg:px-10" aria-label={t.programm.titel}>
          {vorher ? (
            <Link href={vorher.href} className="rounded-3xl bg-white/50 p-6 ring-1 ring-line hover:bg-white">
              <p className="text-sm text-ink-soft"><Pfeil richtung="links" className="mr-1.5" />{t.seminar.vorher}</p>
              <p className="font-display mt-2 text-xl font-bold">{vorher.titel}</p>
            </Link>
          ) : (
            <span />
          )}
          {nachher && (
            <Link href={nachher.href} className="rounded-3xl bg-white/50 p-6 text-right ring-1 ring-line hover:bg-white">
              <p className="text-sm text-ink-soft">{t.seminar.nachher}<Pfeil className="ml-1.5" /></p>
              <p className="font-display mt-2 text-xl font-bold">{nachher.titel}</p>
            </Link>
          )}
        </nav>
      </article>
      <Kontakt l={l} t={t} />
    </>
  );
}

export function Bewerbungsseite({ l }: { l: Sprache }) {
  const t = texte[l];
  const b = t.bewerbungSeite;
  return (
    <>
      <section className="mx-auto grid max-w-7xl gap-10 px-4 pt-10 pb-16 sm:px-6 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:px-10">
        <div>
          <Kicker>{b.kicker}</Kicker>
          <h1 className="ohne-trennung font-display mt-6 text-[clamp(3.4rem,11vw,9rem)] leading-[0.86] font-extrabold">
            {b.titel[0]}
            <br />
            <span className="marker">{b.titel[1]}</span>
          </h1>
          <p className="mt-8 max-w-xl text-xl text-ink-soft">{b.intro}</p>
        </div>
        <div className="rounded-[2rem] bg-signal p-7 sm:p-9">
          <p className="font-display text-2xl leading-tight font-extrabold">{t.bewerbung.titel}</p>
          <p className="mt-3 text-lg">{b.status}</p>
        </div>
      </section>

      <section className="bg-forest text-paper">
        <div className="mx-auto grid max-w-7xl gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-10">
          <div>
            <p className="font-display text-3xl font-extrabold">{b.voraussetzungenTitel}</p>
            <ul className="mt-6 space-y-4">
              {b.voraussetzungen.map((v) => (
                <li key={v} className="flex gap-4 text-lg text-paper/85">
                  <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-signal text-sm font-bold text-ink" aria-hidden>✓</span>
                  {v}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-display text-3xl font-extrabold">{b.ablaufTitel}</p>
            <ol className="mt-6 space-y-3">
              {b.ablauf.map((a, i) => (
                <li key={a.titel} className="rounded-3xl bg-forest-2 p-6">
                  <p className="font-display text-sm font-bold text-signal">0{i + 1}</p>
                  <p className="font-display mt-2 text-2xl font-bold">{a.titel}</p>
                  <p className="mt-1 text-paper/75">{a.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="formular" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-20 sm:px-6">
        <h2 className="font-display text-[clamp(2.2rem,5vw,3.8rem)] leading-none font-extrabold">{b.formTitel}</h2>
        <div className="mt-10">
          {bewerbungOffen
            ? <BewerbungsFormular t={b} l={l} rechtlich={{ impressum: t.footer.impressum, datenschutz: t.footer.datenschutz }} />
            : <p className="rounded-3xl bg-white/80 p-8 text-lg ring-1 ring-line">{b.geschlossen}</p>}
        </div>
      </section>
    </>
  );
}

/** extra: freigegebene Beiträge aus „Beitrag einreichen“ (Datenbank, siehe lib/stimmen-db.ts). */
export function stimmenKarten(l: Sprache, extra: Beitrag[] = []): Karte[] {
  const t = texte[l];
  const df = new Intl.DateTimeFormat(locale[l], { day: "numeric", month: "long", year: "numeric" });
  return [...beitraege, ...extra].sort((a, b) => b.datum.localeCompare(a.datum)).map((b) => ({
    ...b,
    href: pfad(l, `/stimmen/${b.slug}/`),
    modulTitel: b.modul ? t.seminare[b.modul].titel : undefined,
    datumText: df.format(new Date(`${b.datum}T12:00:00Z`)),
  }));
}

export function Stimmenseite({ l, extra = [] }: { l: Sprache; extra?: Beitrag[] }) {
  const t = texte[l].stimmen;
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pt-10 pb-12 sm:px-6 sm:pt-16 lg:px-10">
        <Kicker>{t.kicker}</Kicker>
        <h1 className="ohne-trennung font-display mt-6 text-[clamp(3rem,9vw,7.5rem)] leading-[0.88] font-extrabold">
          {t.titel[0]}
          <br />
          <span className="marker">{t.titel[1]}</span>
        </h1>
        <p className="mt-8 max-w-2xl text-xl text-ink-soft">{t.intro}</p>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-10">
        <StimmenListe karten={stimmenKarten(l, extra)} t={t} />
        <p className="mt-10 text-sm text-ink-soft">{t.hinweis}</p>
      </section>
    </>
  );
}

/** Logos der Medien, in denen Teilnehmende veröffentlichen (Originaldatei vom Medium, transparent). Schlüssel = extern.medium. */
const medienLogos: Record<string, { src: string; breite: number; hoehe: number }> = {
  Perspektif: { src: "/medien/perspektif.png", breite: 371, hoehe: 96 }, // von perspektif.eu/img/logo.png, 16.11.2026
};

export function Beitragsseite({ l, slug, extra = [] }: { l: Sprache; slug: string; extra?: Beitrag[] }) {
  const t = texte[l].stimmen;
  const k = stimmenKarten(l, extra).find((b) => b.slug === slug)!;
  return (
    <article className="mx-auto max-w-3xl px-4 pt-10 pb-24 sm:px-6 sm:pt-16">
      <Link href={pfad(l, "/stimmen/")} className="text-sm font-semibold text-ink-soft hover:text-ink">
        <Pfeil richtung="links" className="mr-1.5" />{t.zurueck}
      </Link>
      <div className="mt-10 flex flex-wrap items-center gap-2 text-xs font-semibold">
        {k.muster && <span className="rounded-full bg-signal px-2.5 py-1 uppercase">{t.muster}</span>}
        <span className="rounded-full bg-ink px-2.5 py-1 text-paper">{t.typ[k.typ]}</span>
        <span className="text-ink-soft">{t.laender[k.land]}</span>
      </div>
      <h1 lang={k.sprache} className="font-display mt-6 text-[clamp(2.4rem,6vw,4.5rem)] leading-[0.95] font-extrabold">{k.titel}</h1>
      <p className="mt-6 text-ink-soft">
        <span className="font-semibold text-ink">{k.autor.name}</span>
        {k.autor.alter ? `, ${k.autor.alter}` : ""}
        {k.autor.stadt ? ` · ${k.autor.stadt}` : ""} · {k.datumText}
        {k.anlass && (
          <>
            <br />
            {t.anlass}: <span lang={k.sprache}>{k.anlass}</span>
          </>
        )}
        {k.extern && (
          <>
            <br />
            {t.erschienenIn}: <span className="font-semibold text-ink">{k.extern.medium}</span>
          </>
        )}
        {k.modul && (
          <>
            <br />
            <Link href={pfad(l, `/seminar/${k.modul}/`)} className="underline underline-offset-4">{k.modulTitel}</Link>
          </>
        )}
      </p>
      {k.youtube && (
        <div className="mt-10">
          <YoutubeKlick id={k.youtube} titel={k.titel} t={t} />
        </div>
      )}
      {k.bild && (
        <div className="relative mt-10 aspect-[4/3] overflow-hidden rounded-3xl bg-paper-deep">
          <Image src={k.bild} alt="" fill sizes="768px" className="object-contain" />
        </div>
      )}
      <div lang={k.sprache} className="mt-10 space-y-5 text-xl leading-relaxed">
        {k.text.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      {k.extern && (() => {
        const logo = medienLogos[k.extern.medium];
        return logo ? (
          // Mit Logo des Mediums (Wunsch Yusuf 16.11.2026): heller Knopf, damit das Logo in Originalfarbe wirkt
          <a
            href={k.extern.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-10 inline-flex items-center gap-4 rounded-full bg-white py-3.5 pr-6 pl-7 font-semibold text-ink ring-1 ring-line transition hover:ring-ink"
          >
            {k.typ === "artikel" ? t.zumArtikel : t.zumOriginal}
            <span aria-hidden className="h-6 w-px bg-line" />
            <Image src={logo.src} alt={k.extern.medium} width={logo.breite} height={logo.hoehe} className="h-6 w-auto" />
            <Pfeil richtung="extern" />
          </a>
        ) : (
          <a
            href={k.extern.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-10 inline-flex rounded-full bg-ink px-7 py-4 font-semibold text-paper transition hover:bg-forest"
          >
            {k.typ === "artikel" ? t.zumArtikel : t.zumOriginal} · {k.extern.medium}
            <Pfeil richtung="extern" className="ml-2" />
          </a>
        );
      })()}
      <p className="mt-12 border-t border-line pt-6 text-sm text-ink-soft">{t.hinweis}</p>
    </article>
  );
}

const pressefotos = ["/fotos/yousaf.jpg", "/fotos/yousaf-rohe.jpg", "/fotos/saal.jpg", "/fotos/panel-lebensrealitaeten.jpg"];

export function Presseseite({ l }: { l: Sprache }) {
  const t = texte[l];
  const p = t.presse;
  const auswahl = ["Humza Yousaf", "Prof. Dr. Mathias Rohe", "Hubertus Heil", "Prof. Jocelyne Cesari", "Farid Hafez, Ph.D.", "Dr. Mustafa Cerić", "Dr. Mehmet Daimagüler"];
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pt-10 pb-14 sm:px-6 sm:pt-16 lg:px-10">
        <Kicker>{p.kicker}</Kicker>
        <h1 className="font-display mt-6 max-w-4xl text-[clamp(2.8rem,8vw,6.5rem)] leading-[0.9] font-extrabold">{p.titel}</h1>
        <p className="mt-8 max-w-2xl text-xl text-ink-soft">{p.intro}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={`/presse/SES-Academy-${l}.pdf`} download className="rounded-full bg-ink px-7 py-4 font-semibold text-paper transition hover:bg-forest">
            <Pfeil richtung="runter" className="mr-2" />{p.onepager}
          </a>
          <a href="/brand/ses-logo.png" download="SES-Academy-Logo.png" className="rounded-full px-7 py-4 font-semibold ring-1 ring-ink/25 transition hover:bg-paper-deep">
            <Pfeil richtung="runter" className="mr-2" />{p.logo}
          </a>
        </div>
      </section>

      <section className="bg-forest text-paper">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-10">
          <div>
            <p className="font-display text-3xl font-extrabold">{p.kurzTitel}</p>
            <div className="mt-6 space-y-4 text-lg text-paper/85">
              {p.kurz.map((k) => (
                <p key={k}>{k}</p>
              ))}
            </div>
          </div>
          <div>
            <p className="font-display text-3xl font-extrabold">{p.faktenTitel}</p>
            <dl className="mt-6 divide-y divide-paper/15 border-y border-paper/15">
              {p.fakten.map(([k, v]) => (
                <div key={k} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-6">
                  <dt className="text-sm font-semibold text-signal">{k}</dt>
                  <dd className="text-paper/85">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
        <p className="font-display text-3xl font-extrabold">{p.gaesteTitel}</p>
        <ul className="mt-6 flex flex-wrap gap-2">
          {gaeste
            .filter((g) => auswahl.includes(g.name))
            .map((g) => (
              <li key={g.name} className="rounded-full bg-white/60 px-4 py-2 ring-1 ring-line">
                <span className="font-semibold">{g.name}</span>
                {g.rolle && <span className="text-ink-soft"> · {g.rolle[l] ?? g.rolle.de}</span>}
              </li>
            ))}
        </ul>

        <p className="font-display mt-16 text-3xl font-extrabold">{p.fotos}</p>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {pressefotos.map((src) => (
            <li key={src}>
              <a href={src} download className="group block">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-paper-deep">
                  <Image src={src} alt="" fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover transition group-hover:scale-105" />
                </span>
                <span className="mt-2 block text-sm text-ink-soft"><Pfeil richtung="runter" className="mr-1.5" />{p.fotoCredit}</span>
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-16 grid gap-6 rounded-[2rem] bg-signal p-8 sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-sm font-semibold">{p.kontaktTitel}</p>
            <p className="font-display mt-2 text-3xl font-extrabold">Murat Gümüş</p>
            <p>{p.kontaktRolle}</p>
          </div>
          <div className="text-lg">
            <a href="mailto:info@ses-academy.org" className="block font-semibold underline underline-offset-4">info@ses-academy.org</a>
            <a href="tel:+492219422402210" className="block">+49 221 942 240-210</a>
          </div>
        </div>
      </section>
    </>
  );
}
