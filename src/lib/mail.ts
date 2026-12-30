import "server-only";

import nodemailer, { type SendMailOptions } from "nodemailer";
import MailComposer from "nodemailer/lib/mail-composer";
import { locale, type Sprache } from "@/i18n/typ";
import { DATENSCHUTZ_URL, IMPRESSUM_URL, rechtlicheTexte } from "@/lib/rechtliches";
import { bereichSprache, bereichTexte, datumsSprache } from "@/lib/bereich-texte";
import { portalTexte, sprachOder } from "@/lib/portal-texte";
import { createAdminClient } from "@/lib/supabase/admin";
import { infoMailInhalt, infoMailSprache, infoMailTitel, infoMailUntertitel, ladeInfoMail, type InfoDaten } from "@/lib/infomail";
import { mailKopf } from "@/lib/mail-kopf";
import { postfachBereit, postfachKopieAblegen } from "@/lib/postfach";
import { tagesordnungFassung } from "@/lib/modul-programm";
import { ladeTicket, modulZeitraum } from "@/lib/teilnahme";
import { kurzcodeAnzeige, qrPng } from "@/lib/tickets";
import { XLSX_TYP } from "@/lib/excel";
import { googleWalletAktiv } from "@/lib/google-wallet";
import { walletAktiv } from "@/lib/wallet";

/** Ist der Mailversand eingerichtet (SMTP-Zugangsdaten in der .env)? */
export function mailBereit() {
  return Boolean(process.env.SMTP_HOST);
}

function transport() {
  const host = process.env.SMTP_HOST;
  if (!host) throw new Error("SMTP_HOST fehlt (siehe .env.example).");
  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

/**
 * Antwort aus dem Postfach im Team-Bereich, als info@ (Wunsch 12.11.2026): reiner Text, ohne Fußzeile, mit
 * In-Reply-To/References, damit sie beim Empfänger im selben Verlauf landet. Gibt die fertige Mail zurück, damit
 * sie als Kopie in „Gesendet“ abgelegt werden kann (lib/postfach.ts).
 */
export async function sendeAntwortMail(n: { an: string; betreff: string; text: string; inReplyTo: string | null; references: string[] }): Promise<{ ok: true; roh: Buffer } | { ok: false; fehler: string }> {
  if (!mailBereit()) return { ok: false, fehler: "Mailversand nicht eingerichtet (SMTP-Zugangsdaten fehlen)." };
  const absender = process.env.SMTP_FROM_ADDRESS ?? "info@ses-academy.org";
  try {
    const roh = await new MailComposer({
      from: process.env.MAIL_FROM ?? `SES Academy <${absender}>`, to: n.an, subject: n.betreff, text: n.text, date: new Date(),
      ...(n.inReplyTo ? { inReplyTo: n.inReplyTo, references: [...n.references, n.inReplyTo] } : {}),
    }).compile().build();
    await transport().sendMail({ envelope: { from: absender, to: [n.an] }, raw: roh });
    return { ok: true, roh };
  } catch (e) {
    return { ok: false, fehler: e instanceof Error ? e.message : String(e) };
  }
}

export function seitenUrl(pfad: string): string {
  return new URL(pfad, process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").toString();
}

function html(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type Ergebnis = { ok: true } | { ok: false; fehler: string };

async function protokolliere(eintrag: { participantId: string | null; art: string; an: string; ergebnis: Ergebnis; von?: string; moduleId?: string }) {
  await createAdminClient().from("email_log").insert({
    participant_id: eintrag.participantId,
    kind: eintrag.art,
    recipient: eintrag.an,
    status: eintrag.ergebnis.ok ? "sent" : "failed",
    error: eintrag.ergebnis.ok ? null : eintrag.ergebnis.fehler,
    triggered_by: eintrag.von ?? null,
    module_id: eintrag.moduleId ?? null,
  });
}

/** Fuß jeder Mail: Datenschutz und Impressum (Seiten des Islamrats), in der Sprache der Mail. */
function mitFuss(nachricht: SendMailOptions, l: Sprache): SendMailOptions {
  const r = rechtlicheTexte(l);
  const text = typeof nachricht.text === "string" ? `${nachricht.text}\n\n--\n${r.datenschutz}: ${DATENSCHUTZ_URL}\n${r.impressum}: ${IMPRESSUM_URL}` : nachricht.text;
  const fuss = `<p style="margin:24px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#5d6b63;text-align:center;white-space:normal">`
    + `<a href="${DATENSCHUTZ_URL}" style="color:#5d6b63">${html(r.datenschutz)}</a> &middot; <a href="${IMPRESSUM_URL}" style="color:#5d6b63">${html(r.impressum)}</a></p>`;
  const inhalt = typeof nachricht.html === "string"
    ? (nachricht.html.includes("</body>") ? nachricht.html.replace("</body>", `${fuss}</body>`) : `${nachricht.html}${fuss}`)
    : nachricht.html;
  return { ...nachricht, text, html: inhalt };
}

async function senden(nachricht: SendMailOptions, l: Sprache = "de"): Promise<Ergebnis> {
  if (!mailBereit()) return { ok: false, fehler: "Mailversand nicht eingerichtet (SMTP-Zugangsdaten fehlen)." };
  try {
    await transport().sendMail({ from: process.env.MAIL_FROM ?? "SES Academy <info@ses-academy.org>", ...mitFuss(nachricht, l) });
    return { ok: true };
  } catch (e) {
    return { ok: false, fehler: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Ticket-Mail mit QR-Code, Kurzcode, Modulen und Link zur Ticket-Seite.
 * art "willkommen": „Dein SES-Konto ist bereit“ mit Hinweis auf „Mein Bereich“ und den Login per Code.
 */
export async function sendeTicketMail(participantId: string, ausgeloestVon?: string, art: "ticket" | "willkommen" = "ticket"): Promise<Ergebnis> {
  const daten = await ladeTicket({ participantId });
  const email = daten?.participant.email;
  if (!daten || !email) return { ok: false, fehler: "Keine E-Mail-Adresse hinterlegt." };
  const p = daten.participant;
  const l = sprachOder(p.preferred_language);
  const t = portalTexte[l];
  const link = seitenUrl(`/ticket/${p.link_token}/`);
  const wallet = walletAktiv() ? seitenUrl(`/ticket/${p.checkin_token}/wallet/`) : null;
  const googleWallet = googleWalletAktiv() ? seitenUrl(`/ticket/${p.checkin_token}/google-wallet/`) : null;
  const code = kurzcodeAnzeige(p.short_code ?? "");
  const aktiv = daten.module.filter((m) => !m.abgesagt && (m.status === "confirmed" || m.status === "waitlist" || m.status === "pending"));

  const modulZeilen = aktiv.map((m) => {
    const datum = modulZeitraum(m, locale[l]);
    const ort = m.ort ?? t.ortOffen;
    return { text: `• ${m.titel}: ${datum}, ${ort} (${t.status[m.status]})`, html: `<li><strong>${html(m.titel)}</strong><br>${html(datum)} · ${html(ort)} · ${html(t.status[m.status])}</li>` };
  });

  const willkommen = art === "willkommen";
  const einleitung = willkommen ? t.mailWillkommenText : t.mailTicketText;
  const login = seitenUrl("/mein-bereich/login/");
  const text = [
    t.mailAnrede(p.first_name), "", einleitung, "", `${t.kurzcode}: ${code}`, `${t.mailTicketLink}: ${link}`,
    ...(wallet ? [`${t.walletHinzufuegen}: ${wallet}`] : []),
    ...(googleWallet ? [`${t.googleWalletHinzufuegen}: ${googleWallet}`] : []),
    ...(willkommen ? [`${t.mailWillkommenLogin}: ${login}`] : []), "",
    t.moduleTitel + ":", ...modulZeilen.map((z) => z.text), "", t.mailAbmeldeHinweis, "", t.mailGruss,
  ].join("\n");

  const inhalt = `<!doctype html><html lang="${l}"><body style="margin:0;background:#f3efe4;font-family:Arial,Helvetica,sans-serif;color:#13201a">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
  <p style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#3c4a42;margin:0 0 16px">SES Academy</p>
  <p style="font-size:16px;line-height:1.6">${html(t.mailAnrede(p.first_name))}<br>${html(einleitung)}</p>
  <div style="background:#ffffff;border-radius:20px;padding:24px;text-align:center;margin:24px 0">
    <img src="cid:ticket-qr" width="240" height="240" alt="QR-Code" style="display:block;margin:0 auto">
    <p style="margin:16px 0 4px;font-size:13px;color:#3c4a42">${html(t.kurzcode)}</p>
    <p style="margin:0;font-family:Menlo,Consolas,monospace;font-size:26px;font-weight:bold;letter-spacing:.12em">${html(code)}</p>
  </div>
  <p style="text-align:center;margin:0 0 28px"><a href="${html(link)}" style="display:inline-block;background:#13201a;color:#f3efe4;text-decoration:none;padding:14px 28px;border-radius:999px;font-weight:bold">${html(t.mailTicketLink)}</a>${wallet ? `<br><a href="${html(wallet)}" style="display:inline-block;margin-top:12px;background:#000000;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:12px;font-weight:bold">${html(t.walletHinzufuegen)}</a>` : ""}${googleWallet ? `<br><a href="${html(googleWallet)}" style="display:inline-block;margin-top:12px;background:#000000;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:12px;font-weight:bold">${html(t.googleWalletHinzufuegen)}</a>` : ""}${willkommen ? `<br><a href="${html(login)}" style="display:inline-block;margin-top:12px;color:#13201a;font-weight:bold">${html(t.mailWillkommenLogin)}</a>` : ""}</p>
  <p style="font-weight:bold;margin:0 0 8px">${html(t.moduleTitel)}</p>
  <ul style="padding-left:18px;line-height:1.6;margin:0 0 24px">${modulZeilen.map((z) => z.html).join("")}</ul>
  <p style="font-size:14px;line-height:1.6;color:#3c4a42">${html(t.mailAbmeldeHinweis)}</p>
  <p style="font-size:14px;line-height:1.6;white-space:pre-line">${html(t.mailGruss)}</p>
</div></body></html>`;

  const ergebnis = await senden({
    to: email,
    subject: willkommen ? t.mailWillkommenBetreff : t.mailTicketBetreff,
    text,
    html: inhalt,
    attachments: [{ filename: "ticket-qr.png", content: await qrPng(p.checkin_token), cid: "ticket-qr" }],
  }, l);
  // Auch die Willkommensmail enthält das Ticket; sie zählt deshalb zusätzlich als Ticket-Versand
  await protokolliere({ participantId: p.id, art: willkommen ? "willkommen" : "ticket", an: email, ergebnis, von: ausgeloestVon });
  if (willkommen) await protokolliere({ participantId: p.id, art: "ticket", an: email, ergebnis, von: ausgeloestVon });
  return ergebnis;
}

/**
 * Bestätigung nach dem Abmelden von einem Modul (Ticket-Link oder „Mein Bereich“), mit dem Weg zurück. So merkt die
 * Person auch, wenn jemand anderes sie abgemeldet hat.
 */
export async function sendeAbmeldeBestaetigung(participantId: string, modulTitel: string, moduleId?: string): Promise<Ergebnis> {
  const { data: p } = await createAdminClient().from("participants").select("id, first_name, email, preferred_language, link_token").eq("id", participantId).maybeSingle();
  if (!p?.email) return { ok: false, fehler: "Keine E-Mail-Adresse hinterlegt." };
  const l = sprachOder(p.preferred_language);
  const t = portalTexte[l];
  const link = seitenUrl(`/ticket/${p.link_token}/`);
  const text = [t.mailAnrede(p.first_name), "", t.mailAbmeldungText(modulTitel), "", t.mailAbmeldungZurueck, `${t.mailTicketLink}: ${link}`, "", t.mailGruss].join("\n");
  const inhalt = `<!doctype html><html lang="${l}"><body style="margin:0;background:#f3efe4;font-family:Arial,Helvetica,sans-serif;color:#13201a">
<div style="max-width:560px;margin:0 auto;padding:32px 20px;font-size:16px;line-height:1.6">
  <p style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#3c4a42;margin:0 0 16px">SES Academy</p>
  <p>${html(t.mailAnrede(p.first_name))}<br>${html(t.mailAbmeldungText(modulTitel))}</p>
  <p>${html(t.mailAbmeldungZurueck)}</p>
  <p style="margin:24px 0"><a href="${html(link)}" style="display:inline-block;background:#13201a;color:#f3efe4;text-decoration:none;padding:14px 28px;border-radius:999px;font-weight:bold">${html(t.mailTicketLink)}</a></p>
  <p style="font-size:14px;white-space:pre-line">${html(t.mailGruss)}</p>
</div></body></html>`;
  const ergebnis = await senden({ to: p.email, subject: t.mailAbmeldungBetreff(modulTitel), text, html: inhalt }, l);
  await protokolliere({ participantId: p.id, art: "abmeldung", an: p.email, ergebnis, moduleId });
  return ergebnis;
}

/**
 * Zimmer-Mail (13.11.2026): Hotel, Zimmernummer, Zimmercode und Mitbewohner:innen einer Person für ein Modul,
 * in ihrer Sprache, mit Kopfbild wie die Info-Mail und dem Hinweis, dass die Einteilung geändert werden musste.
 * vorher: Hotel und Mitbewohner:innen laut Info-Mail; dann nennt die Mail genau, was sich für die Person geändert hat
 * (anderes Hotel, wer neu dazukommt, wer nicht mehr dabei ist) oder dass sich für sie nichts ändert.
 * Ohne eingetragenen Code wird nichts verschickt. test: an diese Adresse statt an die Person (Betreff „[Test]“, nicht protokolliert).
 */
export type ZimmerVorher = { hotel: string | null; mitbewohner: string[] };

async function zimmerMailBauen(participantId: string, moduleId: string, vorher?: ZimmerVorher, alsKopie = false): Promise<{ ok: true; id: string; an: string; sprache: Sprache; nachricht: SendMailOptions } | { ok: false; fehler: string }> {
  const db = createAdminClient();
  const [{ data: p }, { data: m }, { data: eigene }] = await Promise.all([
    db.from("participants").select("id, first_name, email, preferred_language, link_token").eq("id", participantId).maybeSingle(),
    db.from("modules").select("title, subtitle, i18n").eq("id", moduleId).maybeSingle(),
    db.from("room_assignments").select("room_id, room:rooms!inner(label, capacity, access_code), hotel:hotels!inner(module_id, name, address)")
      .eq("participant_id", participantId).eq("hotel.module_id", moduleId).limit(1),
  ]);
  const zimmer = eigene?.[0];
  if (!p?.email) return { ok: false, fehler: "Keine E-Mail-Adresse hinterlegt." };
  if (!m || !zimmer) return { ok: false, fehler: "Kein Zimmer in diesem Modul." };
  if (!zimmer.room.access_code) return { ok: false, fehler: "Für dieses Zimmer ist noch kein Code eingetragen." };
  const { data: andere } = await db.from("room_assignments").select("participant:participants!inner(first_name, last_name)")
    .eq("room_id", zimmer.room_id).neq("participant_id", participantId);
  const l = sprachOder(p.preferred_language);
  const t = portalTexte[l];
  const ue = (m.i18n as Record<string, { title?: string; subtitle?: string }> | null)?.[l];
  const modul = l !== "de" && ue?.title ? ue.title : m.title;
  const untertitel = l !== "de" && ue?.subtitle ? ue.subtitle : (m.subtitle || null);
  const mit = (andere ?? []).map((a) => `${a.participant.first_name} ${a.participant.last_name}`.trim()).sort((x, y) => x.localeCompare(y, "de"));
  // Was sich gegenüber der Info-Mail geändert hat (nur mit „vorher“)
  const liste = (namen: string[]) => namen.join(", ");
  const aenderungen: string[] = [];
  if (vorher) {
    if (vorher.hotel && vorher.hotel !== zimmer.hotel.name) aenderungen.push(t.mailZimmerHotelNeu(vorher.hotel, zimmer.hotel.name));
    const neuDabei = mit.filter((n) => !vorher.mitbewohner.includes(n));
    const weg = vorher.mitbewohner.filter((n) => !mit.includes(n));
    if (vorher.mitbewohner.length === 0 && mit.length > 0) aenderungen.push(t.mailZimmerVorherAllein(liste(mit)));
    else if (mit.length === 0 && vorher.mitbewohner.length > 0) aenderungen.push(t.mailZimmerJetztAllein(liste(vorher.mitbewohner)));
    else {
      if (neuDabei.length) aenderungen.push(t.mailZimmerNeuDabei(liste(neuDabei)));
      if (weg.length) aenderungen.push(t.mailZimmerNichtMehr(liste(weg)));
    }
  }
  const hinweisText = !vorher ? [t.mailZimmerAenderung] : aenderungen.length ? [t.mailZimmerAenderung, "", t.mailZimmerAnders, ...aenderungen.map((a) => `- ${a}`)] : [t.mailZimmerAenderung, "", t.mailZimmerGleich];
  const hinweisHtml = !vorher ? html(t.mailZimmerAenderung)
    : aenderungen.length
      ? `${html(t.mailZimmerAenderung)}<p style="margin:10px 0 4px;font-weight:bold">${html(t.mailZimmerAnders)}</p><ul style="margin:0;padding-left:20px">${aenderungen.map((a) => `<li style="margin:2px 0;font-weight:bold">${html(a)}</li>`).join("")}</ul>`
      : `${html(t.mailZimmerAenderung)}<p style="margin:10px 0 0;font-weight:bold">${html(t.mailZimmerGleich)}</p>`;
  // In der Kopie für „Gesendet“ ohne persönlichen Ticket-Link: das Postfach sieht das ganze Orga-Team
  const link = alsKopie ? seitenUrl("/ticket/…") : seitenUrl(`/ticket/${p.link_token}/`);
  const hotelZeile = [zimmer.hotel.name, zimmer.hotel.address].filter(Boolean).join(", ");
  const art = `${t.zimmerNummer(zimmer.room.label)} · ${t.zimmerArt(zimmer.room.capacity)}`;
  const text = [
    t.mailAnrede(p.first_name), t.mailZimmerIntro(modul), "", ...hinweisText, "",
    hotelZeile, art, `${t.zimmerCode}: ${zimmer.room.access_code}`, ...(mit.length ? [`${t.zimmerMit}: ${mit.join(", ")}`] : []), "",
    t.mailZimmerHinweis, `${t.mailTicketLink}: ${link}`, "", t.mailGruss,
  ].join("\n");
  const inhalt = `<!doctype html><html lang="${l}"><body style="margin:0;background:#f3efe4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#13201a">
<div style="max-width:580px;margin:0 auto;padding:28px 16px">
  <img src="cid:info-kopf" width="548" alt="SES Academy – ${html(modul)}" style="display:block;width:100%;height:auto;border:1px solid #e4e1d8;border-radius:20px;margin:0 0 18px;box-sizing:border-box">
  <p style="font-size:16px;line-height:1.6;margin:0 0 16px">${html(t.mailAnrede(p.first_name))}<br>${html(t.mailZimmerIntro(modul))}</p>
  <div style="background:${aenderungen.length ? "#fff3cd" : "#e2f4ea"};border-radius:16px;padding:14px 18px;margin:0 0 16px;font-size:15px;line-height:1.55">${hinweisHtml}</div>
  <div style="background:#ffffff;border-radius:20px;padding:20px 22px;margin:0 0 16px">
    <p style="margin:0 0 10px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#3d7a61;font-weight:bold">${html(t.zimmerTitel)}</p>
    <p style="margin:0;font-weight:bold;font-size:16px">${html(zimmer.hotel.name)}</p>
    <p style="margin:2px 0 14px;font-size:14px;color:#3c4a42">${html(zimmer.hotel.address ?? "")}</p>
    <p style="margin:0;font-size:16px">${html(art)}</p>
    <p style="margin:14px 0 2px;font-size:13px;color:#3c4a42">${html(t.zimmerCode)}</p>
    <p style="margin:0;font-family:Menlo,Consolas,monospace;font-size:30px;font-weight:bold;letter-spacing:.14em">${html(zimmer.room.access_code)}</p>
    ${mit.length ? `<p style="margin:14px 0 0;font-size:15px">${html(t.zimmerMit)}: <b>${html(mit.join(", "))}</b></p>` : ""}
  </div>
  <p style="font-size:15px;line-height:1.6;margin:0 4px 16px">${html(t.mailZimmerHinweis)}</p>
  <p style="margin:0 0 20px;text-align:center"><a href="${html(link)}" style="display:inline-block;background:#13201a;color:#f3efe4;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:bold">${html(t.mailTicketLink)}</a></p>
  <p style="font-size:14px;line-height:1.6;white-space:pre-line;margin:8px 4px">${html(t.mailGruss)}</p>
</div></body></html>`;
  return {
    ok: true, id: p.id, an: p.email, sprache: l,
    nachricht: {
      to: p.email,
      subject: t.mailZimmerBetreff(zimmer.hotel.name, zimmer.room.label),
      text,
      html: inhalt,
      attachments: [{ filename: "ses-academy.png", content: await mailKopf(modul, untertitel), cid: "info-kopf" }],
    },
  };
}

/**
 * Zimmer-Mail als Rohfassung für die Kopie in „Gesendet“: wie verschickt (mit Fuß), aber ohne den persönlichen
 * Ticket-Link (der öffnet die Ticket-Seite der Person mit Abmelden; das Postfach sieht das ganze Orga-Team).
 */
export async function zimmerMailRoh(participantId: string, moduleId: string, vorher?: ZimmerVorher, datum = new Date()): Promise<{ ok: true; roh: Buffer; an: string; text: string } | { ok: false; fehler: string }> {
  const b = await zimmerMailBauen(participantId, moduleId, vorher, true);
  if (!b.ok) return b;
  const n = mitFuss(b.nachricht, b.sprache);
  const roh = await new MailComposer({ from: process.env.MAIL_FROM ?? "SES Academy <info@ses-academy.org>", date: datum, ...n }).compile().build();
  return { ok: true, roh, an: b.an, text: typeof n.text === "string" ? n.text : "" };
}

export async function sendeZimmerMail(participantId: string, moduleId: string, ausgeloestVon?: string, test?: string, vorher?: ZimmerVorher): Promise<Ergebnis> {
  const b = await zimmerMailBauen(participantId, moduleId, vorher);
  if (!b.ok) return b;
  const ergebnis = await senden({ ...b.nachricht, to: test ?? b.an, subject: test ? `[Test] ${b.nachricht.subject}` : b.nachricht.subject }, b.sprache);
  if (!test) {
    await protokolliere({ participantId: b.id, art: "zimmer", an: b.an, ergebnis, von: ausgeloestVon, moduleId });
    // Kopie in „Gesendet“, damit man die Mail im Postfach öffnen kann (Fehler hier ändern nichts am Versand)
    if (ergebnis.ok && postfachBereit()) {
      const r = await zimmerMailRoh(participantId, moduleId, vorher);
      if (r.ok) await postfachKopieAblegen(r.roh).catch(() => undefined);
    }
  }
  return ergebnis;
}

/**
 * Willkommensmail für ein neues Teamkonto (nach der Vier-Augen-Freigabe): Rolle, ggf. Modul und Zeitraum, wie die
 * Anmeldung per E-Mail-Code funktioniert. Bisher bekam die Person gar nichts und musste vom Admin informiert werden.
 */
export async function sendeTeamWillkommen(an: { email: string; name: string; rolle: string; modul?: string | null; bis?: string | null; zweiterFaktor: boolean }, von?: string): Promise<Ergebnis> {
  const login = seitenUrl("/mein-bereich/login/");
  const vorname = an.name.split(" ")[0];
  const bis = an.bis ? new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Berlin" }).format(new Date(an.bis)) : null;
  const umfang = an.modul
    ? `nur für das Modul „${an.modul}“ (Einlass und Regieplan)${bis ? `, gültig bis ${bis} Uhr` : ""}`
    : bis ? `gültig bis ${bis} Uhr` : "ohne zeitliche Begrenzung";
  const text = [
    `Hallo ${vorname},`, "",
    `du hast jetzt einen Zugang zum Team-Bereich der SES Academy als ${an.rolle}, ${umfang}.`, "",
    "So meldest du dich an:",
    `1. ${login} öffnen`,
    `2. deine E-Mail-Adresse ${an.email} eingeben`,
    "3. den 6-stelligen Code aus der Mail eintippen, die dann kommt (ein Passwort brauchst du nicht)",
    ...(an.zweiterFaktor ? ["4. einmalig einen zweiten Faktor mit einer Authenticator-App auf dem Handy einrichten"] : []), "",
    "Kommt keine Mail an, schau bitte auch im Spam-Ordner nach oder schreib an info@ses-academy.org.", "",
    "Viele Grüße", "Dein Team der SES Academy",
  ].join("\n");
  const ergebnis = await senden({
    to: an.email,
    subject: "Dein Zugang zum Team-Bereich der SES Academy",
    text,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#13201a;max-width:560px;line-height:1.6;white-space:pre-line">${html(text)}</div>`,
  });
  await protokolliere({ participantId: null, art: "team_willkommen", an: an.email, ergebnis, von });
  return ergebnis;
}

/** Eingangsbestätigung nach dem Absenden der Bewerbung. */
export async function sendeBewerbungEingang(an: { email: string; vorname: string; sprache: string }): Promise<Ergebnis> {
  const t = portalTexte[sprachOder(an.sprache)];
  const text = [t.mailAnrede(an.vorname), "", t.mailBewerbungText, "", t.mailGruss].join("\n");
  const ergebnis = await senden({
    to: an.email,
    subject: t.mailBewerbungBetreff,
    text,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#13201a;max-width:560px;line-height:1.6;white-space:pre-line">${html(text)}</div>`,
  }, sprachOder(an.sprache));
  await protokolliere({ participantId: null, art: "application_received", an: an.email, ergebnis });
  return ergebnis;
}

const bewerbungStatusTexte = {
  de: {
    abgelehnt: {
      betreff: "Deine Bewerbung für die SES Academy",
      text: "vielen Dank für deine Bewerbung und dein Interesse an der SES Academy. Leider können wir dir in diesem Jahrgang keinen Platz anbieten. Die Zahl der Plätze ist begrenzt, und uns haben viele Bewerbungen erreicht. Für deinen weiteren Weg wünschen wir dir alles Gute.",
    },
    warteliste: {
      betreff: "Deine Bewerbung: Warteliste",
      text: "vielen Dank für deine Bewerbung für die SES Academy. Im Moment sind alle Plätze vergeben, deshalb stehst du auf unserer Warteliste. Sobald ein Platz frei wird, melden wir uns bei dir. Du musst dafür nichts weiter tun.",
    },
    fragen: "Bei Fragen antworte einfach auf diese Mail.",
  },
  tr: {
    abgelehnt: {
      betreff: "SES Academy başvurun hakkında",
      text: "SES Academy'ye başvurduğun ve gösterdiğin ilgi için çok teşekkürler. Maalesef bu dönem sana yer veremiyoruz. Kontenjanımız sınırlı ve çok sayıda başvuru aldık. Bundan sonraki yolunda sana başarılar dileriz.",
    },
    warteliste: {
      betreff: "Başvurun: bekleme listesi",
      text: "SES Academy'ye başvurduğun için çok teşekkürler. Şu anda tüm yerler dolu, bu yüzden bekleme listesindesin. Bir yer açılınca sana haber vereceğiz. Bunun için başka bir şey yapmana gerek yok.",
    },
    fragen: "Sorun olursa bu e-postayı yanıtlaman yeterli.",
  },
  fr: {
    abgelehnt: {
      betreff: "Ta candidature à la SES Academy",
      text: "merci beaucoup pour ta candidature et ton intérêt pour la SES Academy. Malheureusement, nous ne pouvons pas te proposer de place dans cette promotion. Le nombre de places est limité et nous avons reçu de nombreuses candidatures. Nous te souhaitons beaucoup de succès pour la suite.",
    },
    warteliste: {
      betreff: "Ta candidature\u00a0: liste d’attente",
      text: "merci beaucoup pour ta candidature à la SES Academy. Pour le moment, toutes les places sont prises, tu es donc sur notre liste d’attente. Dès qu’une place se libère, nous te contactons. Tu n’as rien d’autre à faire.",
    },
    fragen: "Pour toute question, réponds simplement à cet e-mail.",
  },
} as const;

/** Betreff einer Mail zu Absage bzw. Warteliste (für die Rückfrage im Team-Bereich). */
export function bewerbungStatusBetreff(status: "abgelehnt" | "warteliste", sprache: string | null) {
  return bewerbungStatusTexte[bereichSprache(sprache)][status].betreff;
}

/** Mail an Bewerbende bei Absage oder Warteliste, auf Deutsch oder Türkisch nach der Sprache der Bewerbung. */
export async function sendeBewerbungStatus(an: { email: string; vorname: string; sprache: string | null; status: "abgelehnt" | "warteliste" }, von?: string): Promise<Ergebnis> {
  const l = bereichSprache(an.sprache);
  const t = bewerbungStatusTexte[l];
  const pt = portalTexte[l];
  const text = [pt.mailAnrede(an.vorname), "", t[an.status].text, "", t.fragen, "", pt.mailGruss].join("\n");
  const ergebnis = await senden({
    to: an.email,
    subject: t[an.status].betreff,
    text,
    html: `<div lang="${l}" style="font-family:Arial,Helvetica,sans-serif;color:#13201a;max-width:560px;line-height:1.6;white-space:pre-line">${html(text)}</div>`,
  }, l);
  await protokolliere({ participantId: null, art: `bewerbung_${an.status}`, an: an.email, ergebnis, von });
  return ergebnis;
}

/** Zimmerliste ans Hotel (Excel-Datei im Anhang), förmlich, mit Absender aus dem Team. */
export async function sendeZimmerliste(an: string, inhalt: { modul: string; hotel: string; zimmer: number; gaeste: number; excel: ArrayBuffer; datei: string; absender: string }, von?: string, moduleId?: string): Promise<Ergebnis> {
  const stand = new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "Europe/Berlin" }).format(new Date());
  const text = [
    "Guten Tag,", "",
    `anbei die Zimmerliste für „${inhalt.modul}“${inhalt.hotel ? ` im ${inhalt.hotel}` : ""} als Excel-Datei: ${inhalt.zimmer} Zimmer, ${inhalt.gaeste} Gäste (Stand ${stand}).`, "",
    "Bei Fragen antworten Sie bitte einfach auf diese Mail.", "",
    "Mit freundlichen Grüßen", inhalt.absender, "SES Academy · Islamrat für die Bundesrepublik Deutschland",
  ].join("\n");
  const ergebnis = await senden({
    to: an,
    subject: `Zimmerliste ${inhalt.modul}${inhalt.hotel ? ` · ${inhalt.hotel}` : ""} (Stand ${stand})`,
    text,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#13201a;max-width:560px;line-height:1.6;white-space:pre-line">${html(text)}</div>`,
    attachments: [{ filename: inhalt.datei, content: Buffer.from(inhalt.excel), contentType: XLSX_TYP }],
  });
  await protokolliere({ participantId: null, art: "zimmerliste", an, ergebnis, von, moduleId });
  return ergebnis;
}

/** Schutz vor Mail-Flut: Wurde dieser Person in den letzten Minuten schon ein Ticket geschickt? */
export async function ticketKuerzlichGesendet(participantId: string, minuten = 10): Promise<boolean> {
  const seit = new Date(Date.now() - minuten * 60_000).toISOString();
  const { count } = await createAdminClient()
    .from("email_log")
    .select("id", { count: "exact", head: true })
    .eq("participant_id", participantId)
    .eq("kind", "ticket")
    .eq("status", "sent")
    .gte("created_at", seit);
  return (count ?? 0) > 0;
}

/** Einladung zur Feedback-Umfrage eines Moduls mit persönlichem Link (Ticket-Token als Nachweis). */
export async function sendeFeedbackMail(participantId: string, surveyId: string, ausgeloestVon?: string): Promise<Ergebnis> {
  const db = createAdminClient();
  const [{ data: p }, { data: umfrage }] = await Promise.all([
    db.from("participants").select("id, first_name, email, link_token, preferred_language").eq("id", participantId).maybeSingle(),
    db.from("feedback_surveys").select("closes_at, module:modules(title)").eq("id", surveyId).maybeSingle(),
  ]);
  if (!p?.email || !umfrage) return { ok: false, fehler: "Keine E-Mail-Adresse hinterlegt." };
  // Deutsch oder Türkisch nach Profil (wie „Mein Bereich“ und die Umfrage selbst)
  const l = bereichSprache(p.preferred_language);
  const t = bereichTexte[l];
  const pt = portalTexte[l];
  const link = seitenUrl(`/feedback/${p.link_token}/${surveyId}/`);
  const bis = new Intl.DateTimeFormat(datumsSprache[l], { day: "numeric", month: "long", timeZone: "Europe/Berlin" }).format(new Date(umfrage.closes_at));
  const titel = umfrage.module?.title ?? t.modul;
  const text = [pt.mailAnrede(p.first_name), "", t.feedbackMailText(titel), "", `${t.feedbackMailLink}: ${link}`, t.feedbackMailBis(bis), "", pt.mailGruss].join("\n");
  const ergebnis = await senden({
    to: p.email,
    subject: t.feedbackMailBetreff(titel),
    text,
    html: `<div lang="${l}" style="font-family:Arial,Helvetica,sans-serif;color:#13201a;max-width:560px;line-height:1.6">
<p>${html(pt.mailAnrede(p.first_name))}</p>
<p>${html(t.feedbackMailText(titel))}</p>
<p style="margin:28px 0"><a href="${html(link)}" style="display:inline-block;background:#13201a;color:#f3efe4;text-decoration:none;padding:14px 28px;border-radius:999px;font-weight:bold">${html(t.feedbackMailLink)}</a></p>
<p style="color:#3c4a42;font-size:14px">${html(t.feedbackMailBis(bis))}</p>
<p style="white-space:pre-line">${html(pt.mailGruss)}</p></div>`,
  }, l);
  await protokolliere({ participantId: p.id, art: "feedback", an: p.email, ergebnis, von: ausgeloestVon });
  return ergebnis;
}

/** Bestätigung nach einer Selbst-Abgabe in „Mein Bereich“. */
export async function sendeAbgabeBestaetigung(participantId: string, submissionId: string): Promise<Ergebnis> {
  const db = createAdminClient();
  const [{ data: p }, { data: s }] = await Promise.all([
    db.from("participants").select("id, first_name, email").eq("id", participantId).maybeSingle(),
    db.from("submissions").select("file_name, link, submitted_at, assignment:assignments(number, title)").eq("id", submissionId).maybeSingle(),
  ]);
  if (!p?.email || !s) return { ok: false, fehler: "Keine E-Mail-Adresse hinterlegt." };
  const wann = s.submitted_at ? new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Berlin" }).format(new Date(s.submitted_at)) : "";
  const was = s.file_name ?? s.link ?? "Abgabe";
  const text = [
    `Hallo ${p.first_name},`, "",
    `deine Abgabe zu Hausaufgabe ${s.assignment?.number}: ${s.assignment?.title} ist eingegangen${wann ? ` (${wann} Uhr)` : ""}.`,
    `Abgegeben: ${was}`, "",
    "Herzliche Grüße", "Dein SES-Academy-Team",
  ].join("\n");
  const ergebnis = await senden({
    to: p.email,
    subject: `Abgabe eingegangen: Hausaufgabe ${s.assignment?.number} – SES Academy`,
    text,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#13201a;max-width:560px;line-height:1.6;white-space:pre-line">${html(text)}</div>`,
  });
  await protokolliere({ participantId: p.id, art: "submission_received", an: p.email, ergebnis });
  return ergebnis;
}

/** Erinnerung zwei Tage vor der Frist einer Hausaufgabe, mit Link zu „Mein Bereich“. */
export async function sendeHausaufgabenErinnerung(participantId: string, assignmentId: string): Promise<Ergebnis> {
  const db = createAdminClient();
  const [{ data: p }, { data: a }] = await Promise.all([
    db.from("participants").select("id, first_name, email").eq("id", participantId).maybeSingle(),
    db.from("assignments").select("number, title, due_date").eq("id", assignmentId).maybeSingle(),
  ]);
  if (!p?.email || !a?.due_date) return { ok: false, fehler: "Keine E-Mail-Adresse oder keine Frist." };
  const frist = new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${a.due_date}T12:00:00Z`));
  const link = seitenUrl("/mein-bereich/#hausaufgaben");
  const text = [
    `Hallo ${p.first_name},`, "",
    `kurze Erinnerung: Hausaufgabe ${a.number} („${a.title}“) ist bis ${frist}, 23:59 Uhr fällig. Abgeben kannst du in „Mein Bereich“ als Datei oder Link:`,
    link, "",
    "Falls du schon abgegeben hast oder entschuldigt bist, ignoriere diese Mail einfach.", "",
    "Herzliche Grüße", "Dein SES-Academy-Team",
  ].join("\n");
  const ergebnis = await senden({
    to: p.email,
    subject: `Erinnerung: Hausaufgabe ${a.number} bis ${frist} – SES Academy`,
    text,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#13201a;max-width:560px;line-height:1.6;white-space:pre-line">${html(text)}</div>`,
  });
  await protokolliere({ participantId: p.id, art: `erinnerung_hausaufgabe_${a.number}`, an: p.email, ergebnis });
  return ergebnis;
}

/** Rundmail in einer Sprache: Betreff und Text (ohne Anrede und Gruß, die kommen hier dazu). */
export type RundmailText = { betreff: string; text: string; sprache: "de" | "tr" };

/** Text einer Rundmail mit persönlicher Anrede, Link zu „Mein Bereich“ und Gruß, auf Deutsch oder Türkisch. */
export function rundmailVoll(vorname: string, inhalt: RundmailText): string {
  const tr = inhalt.sprache === "tr";
  return [tr ? `Merhaba ${vorname},` : `Hallo ${vorname},`, "", inhalt.text, "", `Mein Bereich: ${seitenUrl("/mein-bereich/")}`, "",
    ...(tr ? ["Selamlarımızla", "SES Academy ekibi"] : ["Herzliche Grüße", "Dein SES-Academy-Team"])].join("\n");
}

/**
 * Nachricht an alle (nach Vier-Augen-Freigabe): persönliche Anrede, Text, Link zu „Mein Bereich“.
 * test = an diese Adresse statt an die Person (Testmail an sich selbst); zählt dann nicht als versendet.
 */
export async function sendeNachricht(an: { participant_id: string | null; email: string; first_name: string }, inhalt: RundmailText, antragId: string, von?: string, test = false): Promise<Ergebnis> {
  const voll = rundmailVoll(an.first_name, inhalt);
  const ergebnis = await senden({
    to: an.email,
    subject: test ? `[Test] ${inhalt.betreff}` : inhalt.betreff,
    text: voll,
    html: `<div lang="${inhalt.sprache}" style="font-family:Arial,Helvetica,sans-serif;color:#13201a;max-width:560px;line-height:1.6;white-space:pre-line">${html(voll)}</div>`,
  }, inhalt.sprache);
  if (!test) await protokolliere({ participantId: an.participant_id, art: `nachricht:${antragId}`, an: an.email, ergebnis, von });
  return ergebnis;
}

/**
 * Kopfbild der Info-Mail im Stil der Wallet-Karte: Modultitel in der Website-Schrift mit Textmarker, Sirene rechts
 * (Entscheidung Yusuf 12.11.2026). Ein Bild sieht auch im Dunkelmodus von Gmail gleich aus.
 */
export function infoMailKopf(d: InfoDaten): Promise<Buffer> {
  return mailKopf(infoMailTitel(d), infoMailUntertitel(d));
}

const tagesordnungCache = new Map<string, Buffer>();

/**
 * Tagesordnung als PDF-Anhang der Info-Mail, in der Sprache der Mail (siehe tagesordnungFassung). Gibt es keine
 * passende Fassung, geht die Mail ohne Anhang raus (das Programm steht ohnehin im Text).
 */
export async function tagesordnungAnhang(moduleId: string, sprache: string): Promise<{ filename: string; content: Buffer; contentType: string } | null> {
  const fassung = await tagesordnungFassung(moduleId, sprache);
  if (!fassung) return null;
  let inhalt = tagesordnungCache.get(fassung.storagePath);
  if (!inhalt) {
    const { data } = await createAdminClient().storage.from("dokumente").download(fassung.storagePath);
    if (!data) return null;
    inhalt = Buffer.from(await data.arrayBuffer());
    tagesordnungCache.set(fassung.storagePath, inhalt);
  }
  return { filename: fassung.fileName, content: inhalt, contentType: "application/pdf" };
}

/**
 * Tagesordnungen für die Info-Mail (Wunsch 12.11.2026): immer die türkische, dazu die in der Sprache der Mail
 * (Deutsch oder Französisch). Reihenfolge: eigene Sprache zuerst. Fehlende Fassungen fallen weg.
 */
export async function tagesordnungAnhaenge(moduleId: string, sprache: string) {
  const sprachen = [...new Set([sprache, "tr"])];
  const anhaenge = await Promise.all(sprachen.map(async (l) => ({ sprache: l, anhang: await tagesordnungAnhang(moduleId, l) })));
  return anhaenge.filter((a): a is { sprache: string; anhang: NonNullable<typeof a.anhang> } => a.anhang !== null);
}

/** Wallet-Links für die Info-Mail (wie in der Ticket-Mail), nur wenn Apple bzw. Google Wallet eingerichtet ist. */
export function infoMailWallet(p: { checkin_token: string; preferred_language: string | null }) {
  const t = portalTexte[sprachOder(p.preferred_language)];
  return {
    apple: walletAktiv() ? seitenUrl(`/ticket/${p.checkin_token}/wallet/`) : null,
    google: googleWalletAktiv() ? seitenUrl(`/ticket/${p.checkin_token}/google-wallet/`) : null,
    appleText: t.walletHinzufuegen,
    googleText: t.googleWalletHinzufuegen,
  };
}

/**
 * Info-Mail zu einem Modul: Ticket, Termin und Ort, Übernachtung mit Hotel und Zimmer, Tagesordnung in EINER Mail.
 * test = an diese Adresse statt an die Person (Vorschau im eigenen Postfach); zählt dann nicht als versendet.
 */
export async function sendeInfoMail(participantId: string, moduleId: string, ausgeloestVon?: string, test?: string): Promise<Ergebnis> {
  const d = await ladeInfoMail(participantId, moduleId);
  if (!d) return { ok: false, fehler: "Nicht für dieses Modul angemeldet." };
  const an = test ?? d.p.email;
  if (!an) return { ok: false, fehler: "Keine E-Mail-Adresse hinterlegt." };
  const pdfs = await tagesordnungAnhaenge(moduleId, infoMailSprache(d.p.preferred_language));
  const kopf = await infoMailKopf(d);
  const { betreff, text, html, sprache } = infoMailInhalt(d, seitenUrl(`/ticket/${d.p.link_token}/`), infoMailWallet(d.p), pdfs.map((x) => x.sprache));
  const ergebnis = await senden({
    to: an,
    subject: test ? `[Test] ${betreff}` : betreff,
    text,
    html,
    attachments: [
      { filename: "ses-academy.png", content: kopf, cid: "info-kopf" },
      { filename: "ticket-qr.png", content: await qrPng(d.p.checkin_token), cid: "ticket-qr" },
      ...pdfs.map((x) => x.anhang),
    ],
  }, sprache);
  if (!test) {
    // Enthält das Ticket: zählt auch als Ticket-Versand
    await protokolliere({ participantId: d.p.id, art: "info", an, ergebnis, von: ausgeloestVon, moduleId });
    await protokolliere({ participantId: d.p.id, art: "ticket", an, ergebnis, von: ausgeloestVon, moduleId });
  }
  return ergebnis;
}

/** Absage eines Moduls an eine angemeldete Person (Deutsch/Türkisch nach Profil). */
export async function sendeAbsageMail(participantId: string, modulTitel: string, ausgeloestVon?: string, moduleId?: string): Promise<Ergebnis> {
  const { data: p } = await createAdminClient().from("participants").select("id, first_name, email, preferred_language").eq("id", participantId).maybeSingle();
  if (!p?.email) return { ok: false, fehler: "Keine E-Mail-Adresse hinterlegt." };
  const tr = p.preferred_language === "tr";
  const betreff = tr ? `${modulTitel}: program iptal edildi` : `${modulTitel} fällt aus`;
  const text = tr
    ? `Merhaba ${p.first_name},\n\nmaalesef „${modulTitel}“ programı iptal edildi. Biletin bu program için geçerli değil. Yeni bir tarih belli olunca sana haber vereceğiz.\n\nSorun olursa bu e-postayı yanıtlaman yeterli.\n\nSelamlarımızla\nSES Academy ekibi`
    : `Hallo ${p.first_name},\n\nleider müssen wir „${modulTitel}“ absagen. Dein Ticket gilt für dieses Modul nicht mehr. Sobald es einen neuen Termin gibt, melden wir uns.\n\nBei Fragen antworte einfach auf diese Mail.\n\nViele Grüße\nDein Team der SES Academy`;
  const ergebnis = await senden({ to: p.email, subject: betreff, text, html: `<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;color:#13201a;background:#f3efe4;margin:0"><div style="max-width:560px;margin:0 auto;padding:28px 20px;font-size:16px;line-height:1.6;white-space:pre-line">${html(text)}</div></body></html>` }, tr ? "tr" : "de");
  await protokolliere({ participantId: p.id, art: "absage", an: p.email, ergebnis, von: ausgeloestVon, moduleId });
  return ergebnis;
}
