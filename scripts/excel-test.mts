// Prüft die Excel-Dateien (src/lib/excel.ts): npm run test:excel. Mit Pfad als Argument wird die Beispieldatei dort gespeichert.
import { writeFileSync } from "node:fs";
import JSZip from "jszip";
import { excelDatei, type Tabelle } from "../src/lib/excel";
import { leseExport } from "./xlsx-lesen.mjs";

let fehler = 0;
const ok = (label: string, wahr: boolean) => { console.log(`${wahr ? "ok " : "FEHLER"}  ${label}`); if (!wahr) fehler++; };

const mitte = "mitte" as const;
const beispiel: Tabelle = {
  titel: "Teilnehmende · Social-Media-Workshop", untertitel: "40 Personen · Stand 30.12.26, 21:07", blatt: "Teilnehmende: Test/1",
  spalten: [
    { kopf: "Name" }, { kopf: "Herkunft" }, { kopf: "Telefon", art: "telefon" }, { kopf: "E-Mail" }, { kopf: "Region" }, { kopf: "Verantwortlich" }, { kopf: "GT/KGT", art: mitte },
    { kopf: "Social-Media-Workshop: Anmeldung", art: mitte }, { kopf: "Social-Media-Workshop: Zusage", art: mitte }, { kopf: "Social-Media-Workshop: Übernachtung", art: mitte },
    { kopf: "Auftakt (11./12. Juli)", art: mitte }, { kopf: "auftakt (11./12. Juli)", art: mitte },
    { kopf: "Letzter Kontakt" }, { kopf: "Tag", art: "datum" }, { kopf: "Quote %", art: "dezimal" }, { kopf: "Notiz", art: "lang" }, { kopf: "Aktiv", art: mitte },
  ],
  zeilen: Array.from({ length: 40 }, (_, i) => [
    i === 0 ? "=1+1" : i === 1 ? "A & B <C> \"D\"\u0001" : `Vorname${i} Beispiel-Nachname`, "Jahrgang", i % 3 ? "+49 176 00000000" : "4917700000000", `person${i}.beispiel@example.test`, i % 2 ? "Württemberg" : "Köln",
    "Muster Verantwortlich", i % 2 ? "KGT" : "GT", "angemeldet", i % 4 ? { wert: "zugesagt", ton: "gut" } : { wert: "abgesagt", ton: "neutral" }, i % 2 ? "18./19.12., 19./20.12." : "keine Angabe",
    i % 5 ? { wert: "alle Tage da", ton: "gut" } : { wert: "nicht da", ton: "schlecht" }, i % 7 ? { wert: "abgesagt oder entschuldigt", ton: "neutral" } : { wert: "1 von 2 Tagen da", ton: "warnung" },
    i % 6 ? "" : "28.12.26, 18:30 (Muster)", "2026-12-19", 71.4, i % 6 ? null : "Meldet sich nach der Klausurphase noch einmal, möchte beim nächsten Modul auf jeden Fall wieder dabei sein.", "ja",
  ]),
};
const buf = Buffer.from(await excelDatei(beispiel));
if (process.argv[2]) writeFileSync(process.argv[2], buf);
const x = await leseExport(buf);
ok("Titel und alle Zeilen", x.titel === beispiel.titel && x.zeilen.length === 40);
ok("Telefon bleibt Text", x.zeilen[0][2] === "4917700000000" && x.zeilen[1][2] === "+49 176 00000000");
ok("Formel bleibt Text", x.zeilen[0][0] === "=1+1" && !(await (await JSZip.loadAsync(buf)).file("xl/worksheets/sheet1.xml")!.async("string")).includes("<f>"));
ok("Sonderzeichen", x.zeilen[1][0] === "A & B <C> \"D\"");
ok("Doppelte Köpfe werden eindeutig", new Set(x.kopf.map((k: string) => k.toLowerCase())).size === beispiel.spalten.length);
ok("Datum als Excel-Datum", x.zeilen[0][13] === 46375);
ok("Zahl als Zahl", x.zeilen[0][14] === 71.4);
const leer = await leseExport(Buffer.from(await excelDatei({ ...beispiel, zeilen: [] })));
ok("Leere Liste ergibt gültige Datei", leer.zeilen.length === 1 && leer.kopf[0] === "Name");
process.exit(fehler ? 1 : 0);
