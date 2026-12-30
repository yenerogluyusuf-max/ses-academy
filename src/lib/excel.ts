import JSZip from "jszip";

/**
 * Einheitliche Excel-Dateien (.xlsx) für alle Downloads und Anhänge: Titelzeile, Kopfzeile mit Filterknöpfen, feste
 * Kopfzeile beim Scrollen, Spaltenbreite nach Inhalt, farbige Statusfelder, druckfertig im Querformat.
 * Neue Exporte immer hierüber bauen, nicht als CSV (CSV kann keine Gestaltung speichern und Excel verstümmelt Telefonnummern).
 */

export type Ton = "gut" | "warnung" | "schlecht" | "neutral";
export type Zelle = string | number | null | undefined | { wert: string | number | null | undefined; ton?: Ton };
/** datum: Wert als „2026-12-19“ (wird echtes Excel-Datum); telefon: bleibt immer Text; lang: bricht um (Notizen). */
export type Spalte = { kopf: string; art?: "text" | "zahl" | "dezimal" | "datum" | "telefon" | "mitte" | "lang" };
export type Tabelle = {
  titel: string;
  untertitel?: string;
  /** Name des Blatts unten in Excel */
  blatt: string;
  spalten: Spalte[];
  zeilen: Zelle[][];
  /** So viele Spalten links bleiben beim Scrollen stehen (Standard 1). */
  fest?: number;
  /** Zeilen (Index), vor denen eine kräftigere Linie steht, z. B. je Zimmer. */
  trenner?: Set<number>;
};

export const XLSX_TYP = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Farben der Website (globals.css), als ARGB
const FARBE = { forest: "FF173226", ink: "FF13201A", kopf: "FFE9E3D3", linie: "FFD9D6CC", weiss: "FFFFFFFF", mint: "FFD5E8DD" };
const TOENE: Record<Ton, { grund: string; schrift: string }> = {
  gut: { grund: "FFE2F4EA", schrift: "FF1F5C43" },
  warnung: { grund: "FFFDF3C8", schrift: "FF6B5200" },
  schlecht: { grund: "FFFBE4E1", schrift: "FF8C1D18" },
  neutral: { grund: "FFEFEDE6", schrift: "FF3C4A42" },
};

const KOPFZEILE = 3;
const MAX_BREITE = 48;

/** XML-sicher; Steuerzeichen, die in XML verboten sind, fallen weg. */
const xml = (s: string) =>
  s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function buchstabe(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

const datumZahl = (iso: string) => Math.round(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 86_400_000) + 25_569;
const istDatum = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v);

/** Zeilen, die ein Text bei dieser Breite braucht (Umbruch an Leerzeichen und nach Bindestrichen). */
function zeilenzahl(text: string, breite: number): number {
  let n = 0;
  for (const absatz of text.split("\n")) {
    let rest = 0;
    n++;
    for (const wort of absatz.split(/(?<=[\s-])/)) {
      const l = wort.trimEnd().length;
      if (rest && rest + l > breite) { n++; rest = 0; }
      if (l > breite) n += Math.ceil(l / breite) - 1;
      rest += wort.length;
    }
  }
  return n;
}

/** Tabellenköpfe müssen in Excel eindeutig und nicht leer sein (Groß/klein zählt nicht). */
function eindeutig(koepfe: string[]): string[] {
  const da = new Set<string>();
  return koepfe.map((k) => {
    const basis = k.replace(/\s+/g, " ").trim() || "Spalte";
    let name = basis;
    for (let i = 2; da.has(name.toLowerCase()); i++) name = `${basis} ${i}`;
    da.add(name.toLowerCase());
    return name;
  });
}

/** Sammelt Zellformate; jede Kombination kommt einmal in styles.xml. */
function formate() {
  const liste: string[] = [];
  const schriften = [
    `<font><sz val="11"/><color rgb="${FARBE.ink}"/><name val="Calibri"/><family val="2"/></font>`,
    `<font><b/><sz val="16"/><color rgb="${FARBE.weiss}"/><name val="Calibri"/><family val="2"/></font>`,
    `<font><sz val="11"/><color rgb="${FARBE.mint}"/><name val="Calibri"/><family val="2"/></font>`,
    `<font><b/><sz val="11"/><color rgb="${FARBE.ink}"/><name val="Calibri"/><family val="2"/></font>`,
    ...Object.values(TOENE).map((t) => `<font><sz val="11"/><color rgb="${t.schrift}"/><name val="Calibri"/><family val="2"/></font>`),
  ];
  const voll = (c: string) => `<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`;
  const flaechen = [
    `<fill><patternFill patternType="none"/></fill>`, `<fill><patternFill patternType="gray125"/></fill>`,
    voll(FARBE.forest), voll(FARBE.kopf), ...Object.values(TOENE).map((t) => voll(t.grund)),
  ];
  const seite = (n: string, stil?: string, farbe?: string) => (stil ? `<${n} style="${stil}"><color rgb="${farbe}"/></${n}>` : `<${n}/>`);
  const rahmen = [
    `<border><left/><right/><top/><bottom/><diagonal/></border>`,
    `<border>${seite("left", "thin", FARBE.linie)}${seite("right", "thin", FARBE.linie)}${seite("top")}${seite("bottom", "thin", FARBE.linie)}<diagonal/></border>`,
    `<border>${seite("left", "thin", FARBE.linie)}${seite("right", "thin", FARBE.linie)}${seite("top")}${seite("bottom", "medium", FARBE.forest)}<diagonal/></border>`,
    `<border>${seite("left", "thin", FARBE.linie)}${seite("right", "thin", FARBE.linie)}${seite("top", "thin", FARBE.forest)}${seite("bottom", "thin", FARBE.linie)}<diagonal/></border>`,
  ];
  const nimm = (o: { schrift?: number; flaeche?: number; rahmen?: number; zahl?: number; h?: string; umbruch?: boolean; einzug?: boolean; v?: string }) => {
    const x = `<xf numFmtId="${o.zahl ?? 0}" fontId="${o.schrift ?? 0}" fillId="${o.flaeche ?? 0}" borderId="${o.rahmen ?? 0}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">`
      + `<alignment${o.h ? ` horizontal="${o.h}"` : ""} vertical="${o.v ?? "center"}"${o.umbruch ? ` wrapText="1"` : ""}${o.einzug ? ` indent="1"` : ""}/></xf>`;
    const i = liste.indexOf(x);
    return i >= 0 ? i : liste.push(x) - 1;
  };
  nimm({ v: "bottom" }); // Format 0 = Standard für leere Zellen
  const fertig = () => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd\\.mm\\.yyyy"/><numFmt numFmtId="165" formatCode="0.0"/></numFmts>`
    + `<fonts count="${schriften.length}">${schriften.join("")}</fonts><fills count="${flaechen.length}">${flaechen.join("")}</fills><borders count="${rahmen.length}">${rahmen.join("")}</borders>`
    + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${liste.length}">${liste.join("")}</cellXfs>`
    + `<cellStyles count="1"><cellStyle name="Standard" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return { nimm, fertig };
}

const ZAHLFORMAT: Partial<Record<NonNullable<Spalte["art"]>, number>> = { datum: 164, dezimal: 165, telefon: 49 };
const MITTIG = new Set<Spalte["art"]>(["zahl", "dezimal", "datum", "mitte"]);

/** Baut die fertige .xlsx-Datei. */
export async function excelDatei(t: Tabelle): Promise<ArrayBuffer> {
  const spalten = t.spalten;
  const n = spalten.length;
  const koepfe = eindeutig(spalten.map((s) => s.kopf));
  const daten = (t.zeilen.length ? t.zeilen : [Array<Zelle>(n).fill(null)]).map((z) =>
    spalten.map((_, i) => {
      const c = z[i];
      const { wert, ton } = c !== null && typeof c === "object" ? c : { wert: c, ton: undefined };
      return { wert: typeof wert === "string" ? wert.replace(/\r\n?/g, "\n").trim().slice(0, 32_000) : wert, ton };
    }));

  // Breite nach Inhalt; Köpfe dürfen umbrechen, brauchen aber Platz für den Filterknopf
  const laenge = (i: number, v: string | number | null | undefined) =>
    v === null || v === undefined ? 0 : spalten[i].art === "datum" ? 10 : Math.max(...String(v).split("\n").map((x) => x.length));
  const breiten = spalten.map((s, i) => {
    const inhalt = daten.reduce((m, z) => Math.max(m, laenge(i, z[i].wert)), 0) * 1.1 + 3;
    const wort = Math.max(...koepfe[i].split(/(?<=[\s-])/).map((w) => w.trim().length)) * 1.15 + 5;
    return Math.round(Math.min(Math.max(inhalt, wort, koepfe[i].length / 2.5 + 5, 9), MAX_BREITE) * 10) / 10;
  });
  const umbruch = spalten.map((s, i) => s.art === "lang" || daten.some((z) => laenge(i, z[i].wert) * 1.1 + 3 > MAX_BREITE || String(z[i].wert ?? "").includes("\n")));

  const texte = new Map<string, number>();
  let verweise = 0;
  const zelle = (ref: string, stil: number, wert: string | number | null | undefined) => {
    if (wert === null || wert === undefined || wert === "" || (typeof wert === "number" && !Number.isFinite(wert))) return `<c r="${ref}" s="${stil}"/>`;
    if (typeof wert === "number") return `<c r="${ref}" s="${stil}"><v>${wert}</v></c>`;
    // Texte immer als Text (shared string): „=…“ oder „+49…“ wird nie als Formel oder Zahl gelesen
    verweise++;
    if (!texte.has(wert)) texte.set(wert, texte.size);
    return `<c r="${ref}" s="${stil}" t="s"><v>${texte.get(wert)}</v></c>`;
  };

  const f = formate();
  const band = f.nimm({ schrift: 1, flaeche: 2, einzug: true, h: "left" });
  const unterband = f.nimm({ schrift: 2, flaeche: 2, einzug: true, h: "left", v: "top" });
  const ueber = (nr: number, hoehe: number, stil: number, text: string) =>
    `<row r="${nr}" ht="${hoehe}" customHeight="1">${spalten.map((_, i) => zelle(`${buchstabe(i)}${nr}`, stil, i === 0 ? text : null)).join("")}</row>`;
  const kopfHoehe = Math.max(...koepfe.map((k, i) => zeilenzahl(k, (breiten[i] - 4) / 1.1))) * 15 + 10;

  const toene = Object.keys(TOENE) as Ton[];
  const reihen = [
    ueber(1, 32, band, t.titel),
    ueber(2, 24, unterband, t.untertitel ?? ""),
    `<row r="${KOPFZEILE}" ht="${kopfHoehe}" customHeight="1">${koepfe.map((k, i) =>
      zelle(`${buchstabe(i)}${KOPFZEILE}`, f.nimm({ schrift: 3, flaeche: 3, rahmen: 2, umbruch: true, h: MITTIG.has(spalten[i].art) ? "center" : "left" }), k)).join("")}</row>`,
    ...daten.map((z, r) => {
      const nr = KOPFZEILE + 1 + r;
      const zeilen = Math.max(1, ...z.map((c, i) => (umbruch[i] && c.wert ? zeilenzahl(String(c.wert), (breiten[i] - 2) / 1.1) : 1)));
      const hoehe = Math.min(zeilen * 15 + 5, 400);
      return `<row r="${nr}" ht="${hoehe}" customHeight="1">${z.map((c, i) => {
        const art = spalten[i].art;
        const ton = c.ton && c.wert ? toene.indexOf(c.ton) : -1;
        const stil = f.nimm({
          schrift: ton >= 0 ? 4 + ton : i === 0 ? 3 : 0, flaeche: ton >= 0 ? 4 + ton : 0, rahmen: t.trenner?.has(r) ? 3 : 1,
          zahl: art && ZAHLFORMAT[art], umbruch: umbruch[i], h: MITTIG.has(art) ? "center" : "left",
        });
        return zelle(`${buchstabe(i)}${nr}`, stil, art === "datum" && istDatum(c.wert) ? datumZahl(c.wert) : c.wert);
      }).join("")}</row>`;
    }),
  ];

  const letzte = buchstabe(n - 1);
  const ende = KOPFZEILE + daten.length;
  const bereich = `A${KOPFZEILE}:${letzte}${ende}`;
  const fest = Math.min(Math.max(t.fest ?? 1, 0), n - 1);
  const ecke = `${buchstabe(fest)}${KOPFZEILE + 1}`;
  const blatt = t.blatt.replace(/[\\/?*[\]:]/g, " ").replace(/\s+/g, " ").trim().replace(/^'+|'+$/g, "").slice(0, 31).trim() || "Liste";
  const NS = `xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"`;
  const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const KOPF = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
  const telefon = spalten.flatMap((s, i) => (s.art === "telefon" ? [`${buchstabe(i)}${KOPFZEILE + 1}:${buchstabe(i)}${ende}`] : []));

  const sheet = `${KOPF}<worksheet ${NS} xmlns:r="${REL}"><sheetPr><tabColor rgb="${FARBE.forest}"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${letzte}${ende}"/>`
    + `<sheetViews><sheetView showGridLines="0" tabSelected="1" workbookViewId="0"><pane${fest ? ` xSplit="${fest}"` : ""} ySplit="${KOPFZEILE}" topLeftCell="${ecke}" activePane="${fest ? "bottomRight" : "bottomLeft"}" state="frozen"/>`
    + `<selection pane="${fest ? "bottomRight" : "bottomLeft"}" activeCell="${ecke}" sqref="${ecke}"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>`
    + `<cols>${breiten.map((b, i) => `<col min="${i + 1}" max="${i + 1}" width="${b}" customWidth="1"/>`).join("")}</cols>`
    + `<sheetData>${reihen.join("")}</sheetData>`
    + `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>`
    + `<headerFooter><oddFooter>&amp;LSES Academy&amp;R&amp;P / &amp;N</oddFooter></headerFooter>`
    + (telefon.length ? `<ignoredErrors><ignoredError sqref="${telefon.join(" ")}" numberStoredAsText="1"/></ignoredErrors>` : "")
    + `<tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>`;

  const zip = new JSZip();
  zip.file("[Content_Types].xml", `${KOPF}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`
    + [["workbook.xml", "sheet.main"], ["worksheets/sheet1.xml", "worksheet"], ["styles.xml", "styles"], ["sharedStrings.xml", "sharedStrings"], ["tables/table1.xml", "table"]]
      .map(([p, typ]) => `<Override PartName="/xl/${p}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${typ}+xml"/>`).join("") + `</Types>`);
  const beziehungen = (l: [string, string][]) => `${KOPF}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${l.map(([typ, ziel], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${typ}" Target="${ziel}"/>`).join("")}</Relationships>`;
  zip.file("_rels/.rels", beziehungen([["officeDocument", "xl/workbook.xml"]]));
  zip.file("xl/_rels/workbook.xml.rels", beziehungen([["worksheet", "worksheets/sheet1.xml"], ["styles", "styles.xml"], ["sharedStrings", "sharedStrings.xml"]]));
  zip.file("xl/worksheets/_rels/sheet1.xml.rels", beziehungen([["table", "../tables/table1.xml"]]));
  zip.file("xl/workbook.xml", `${KOPF}<workbook ${NS} xmlns:r="${REL}"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="${xml(blatt)}" sheetId="1" r:id="rId1"/></sheets>`
    + `<definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'${xml(blatt.replace(/'/g, "''"))}'!$${KOPFZEILE}:$${KOPFZEILE}</definedName></definedNames></workbook>`);
  zip.file("xl/worksheets/sheet1.xml", sheet);
  zip.file("xl/styles.xml", f.fertig());
  zip.file("xl/sharedStrings.xml", `${KOPF}<sst ${NS} count="${verweise}" uniqueCount="${texte.size}">${[...texte.keys()].map((s) => `<si><t xml:space="preserve">${xml(s)}</t></si>`).join("")}</sst>`);
  zip.file("xl/tables/table1.xml", `${KOPF}<table ${NS} id="1" name="Liste" displayName="Liste" ref="${bereich}" totalsRowShown="0"><autoFilter ref="${bereich}"/>`
    + `<tableColumns count="${n}">${koepfe.map((k, i) => `<tableColumn id="${i + 1}" name="${xml(k)}"/>`).join("")}</tableColumns><tableStyleInfo showFirstColumn="0" showLastColumn="0" showRowStripes="0" showColumnStripes="0"/></table>`);
  return zip.generateAsync({ type: "arraybuffer", compression: "DEFLATE" });
}

/** Download-Antwort; der Dateiname darf Umlaute enthalten (filename* nach RFC 5987). */
export async function excelAntwort(tabelle: Tabelle, dateiname: string): Promise<Response> {
  const ascii = dateiname.normalize("NFKD").replace(/[^\w .-]/g, "_");
  return new Response(await excelDatei(tabelle), {
    headers: {
      "content-type": XLSX_TYP,
      "content-disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(dateiname)}`,
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}
