import { darf, requireStaff } from "@/lib/auth";
import { ort, regionName } from "@/lib/orte";
import { excelAntwort, type Spalte, type Ton } from "@/lib/excel";
import { herkunft, ladeListe, leseFilter, punkt, termine } from "@/lib/teilnehmende-liste";
import { teamLocale, type TeamSprache } from "@/lib/team-sprache";
import { teamTexte } from "@/lib/team-texte";
import { nachtName } from "@/lib/uebernachtung";

// Spaltenköpfe und erzeugte Werte in der Sprache des Teamkontos; Spalten und Reihenfolge wie bisher.
const de = {
  datei: "Teilnehmende",
  stand: (anzahl: number, wann: string) => `${anzahl} ${anzahl === 1 ? "Person" : "Personen"} · Stand ${wann}`,
  kopf: {
    name: "Name", herkunft: "Herkunft", telefon: "Telefon", email: "E-Mail", region: "Region", sorumlu: "Verantwortlich", gt: "GT/KGT",
    anmeldung: "Anmeldung", zusage: "Zusage", uebernachtung: "Übernachtung", letzterKontakt: "Letzter Kontakt", ergebnis: "Ergebnis", notiz: "Notiz", aktiv: "Aktiv",
  },
  modulSpalte: (modul: string, spalte: string) => `${modul}: ${spalte}`,
  jahrgang: "Jahrgang",
  nichtAngemeldet: "nicht angemeldet",
  keineAngabe: "keine Angabe",
  nein: "nein",
  ergebnis: { erreicht: "erreicht", nicht_erreicht: "nicht erreicht", rueckruf: "Rückruf" } as Record<string, string>,
  notiz: "Notiz",
  ja: "ja",
  ausgeschieden: "ausgeschieden",
};

const T: Record<TeamSprache, typeof de> = {
  de,
  tr: {
    datei: "Katılımcılar",
    stand: (anzahl, wann) => `${anzahl} kişi · ${wann} itibarıyla`,
    kopf: {
      name: "Ad Soyad", herkunft: "Katılım türü", telefon: "Telefon", email: "E-posta", region: "Bölge", sorumlu: "Sorumlu", gt: "GT/KGT",
      anmeldung: "Kayıt", zusage: "Katılım cevabı", uebernachtung: "Konaklama", letzterKontakt: "Son iletişim", ergebnis: "Sonuç", notiz: "Not", aktiv: "Aktif",
    },
    modulSpalte: (modul, spalte) => `${modul}: ${spalte}`,
    jahrgang: "Dönem",
    nichtAngemeldet: "kayıtlı değil",
    keineAngabe: "bilgi yok",
    nein: "hayır",
    ergebnis: { erreicht: "ulaşıldı", nicht_erreicht: "ulaşılamadı", rueckruf: "geri aranacak" },
    notiz: "Not",
    ja: "evet",
    ausgeschieden: "ayrıldı",
  },
  fr: {
    datei: "Participants",
    stand: (anzahl, wann) => `${anzahl} ${anzahl === 1 ? "personne" : "personnes"} · état au ${wann}`,
    kopf: {
      name: "Nom", herkunft: "Type de participant", telefon: "Téléphone", email: "E-mail", region: "Région", sorumlu: "Responsable", gt: "GT/KGT",
      anmeldung: "Inscription", zusage: "Réponse", uebernachtung: "Hébergement", letzterKontakt: "Dernier contact", ergebnis: "Résultat", notiz: "Note", aktiv: "Actif",
    },
    modulSpalte: (modul, spalte) => `${modul} : ${spalte}`,
    jahrgang: "Promotion",
    nichtAngemeldet: "non inscrit·e",
    keineAngabe: "non renseigné",
    nein: "non",
    ergebnis: { erreicht: "joint·e", nicht_erreicht: "injoignable", rueckruf: "à rappeler" },
    notiz: "Note",
    ja: "oui",
    ausgeschieden: "a quitté le programme",
  },
};

const wannFormate = Object.fromEntries((Object.keys(teamLocale) as TeamSprache[]).map((l) =>
  [l, new Intl.DateTimeFormat(teamLocale[l], { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Berlin" })])) as Record<TeamSprache, Intl.DateTimeFormat>;
const heute = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" });

// Farben der Statusfelder wie die Punkte in der Liste (punkt() in teilnehmende-liste.ts)
const punktTon: Record<string, Ton> = { "bg-mint": "gut", "bg-yellow-300": "gut", "bg-orange-400": "warnung", "bg-rot": "schlecht" };
const rsvpTon: Record<string, Ton> = { zugesagt: "gut", abgesagt: "neutral" };
const kontaktTon: Record<string, Ton> = { erreicht: "gut", nicht_erreicht: "schlecht", rueckruf: "warnung" };

/**
 * Die (gefilterte) Teilnehmendenliste als gestaltete Excel-Datei (lib/excel.ts), ab Orga-Team. Gleiche Filter und
 * gleiche Rechte wie die Liste: E-Mail-Adressen nur für Admin/Vorstand (get_people), auf ein Modul begrenzte
 * Team-Zugänge kommen nicht hierher (requireStaff ohne modulBezogen, get_people verlangt has_orga_access()).
 */
export async function GET(request: Request) {
  const staff = await requireStaff("orga");
  const l = staff.sprache;
  const t = T[l];
  const k = t.kopf;
  const anmeldung: Record<string, string> = teamTexte[l].anmeldung;
  const rsvp: Record<string, string> = teamTexte[l].rsvp;
  const wann = wannFormate[l];
  const alles = darf.alles(staff.role);
  const { modulListe, modul, jetzt, alle, liste } = await ladeListe(leseFilter(new URL(request.url).searchParams), alles);
  const mitZusagen = new Set(alle.flatMap((p) => p.modules.filter((r) => r.r).map((r) => r.m)));

  const spalten: Spalte[] = [
    { kopf: k.name }, { kopf: k.herkunft }, { kopf: k.telefon, art: "telefon" }, ...(alles ? [{ kopf: k.email }] : []), { kopf: k.region }, { kopf: k.sorumlu }, { kopf: k.gt, art: "mitte" as const },
    ...(modul ? [k.anmeldung, k.zusage, k.uebernachtung].map((x) => ({ kopf: t.modulSpalte(modul.title, x), art: "mitte" as const })) : []),
    ...modulListe.map((m) => ({ kopf: `${m.title} (${termine(m.tage, l)})`, art: "mitte" as const })),
    { kopf: k.letzterKontakt }, { kopf: k.ergebnis, art: "mitte" }, { kopf: k.notiz, art: "lang" }, { kopf: k.aktiv, art: "mitte" },
  ];
  const zeilen = liste.map((p) => [
    p.name, herkunft(p, l) ?? t.jahrgang, p.phone, ...(alles ? [p.email] : []), regionName(p.region, l), p.mentor_name, p.branch,
    ...(modul ? [
      p.registration_status ? anmeldung[p.registration_status] ?? p.registration_status : t.nichtAngemeldet,
      // Deutsch wie bisher der gespeicherte Wert (zugesagt/abgesagt), sonst übersetzt
      p.rsvp ? { wert: l === "de" ? p.rsvp : rsvp[p.rsvp] ?? p.rsvp, ton: rsvpTon[p.rsvp] } : "",
      !p.registration_status ? "" : !p.stay_answered ? t.keineAngabe : p.nights?.length ? p.nights.map(nachtName).join(", ") : t.nein,
    ] : []),
    ...modulListe.map((m) => {
      const x = punkt(p.modules.find((r) => r.m === m.id), m.tage.length, m.tage[m.tage.length - 1].ends_at < jetzt, mitZusagen.has(m.id), l);
      return x && { wert: x.text, ton: punktTon[x.farbe] ?? "neutral" };
    }),
    p.last_at ? `${wann.format(new Date(p.last_at))}${p.last_by ? ` (${p.last_by})` : ""}` : "",
    p.last_outcome ? { wert: t.ergebnis[p.last_outcome] ?? p.last_outcome, ton: kontaktTon[p.last_outcome] } : p.last_channel === "notiz" ? t.notiz : "",
    p.last_note, p.active ? t.ja : t.ausgeschieden,
  ]);
  const datei = `${t.datei}${modul ? ` ${modul.title}` : ""} ${heute.format(new Date())}.xlsx`;
  return excelAntwort({
    titel: `${t.datei}${modul ? ` · ${modul.title}` : ""}`, untertitel: t.stand(liste.length, wann.format(new Date())), blatt: t.datei, spalten, zeilen,
  }, datei);
}
