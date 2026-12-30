import JSZip from "jszip";

const klar = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

/** Liest eine Datei aus src/lib/excel.ts für die Tests: Kopfzeile (Zeile 3), Datenzeilen und aller Text. */
export async function leseExport(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const teil = (p) => zip.file(p).async("string");
  const texte = [...(await teil("xl/sharedStrings.xml")).matchAll(/<si><t[^>]*>([\s\S]*?)<\/t><\/si>/g)].map((m) => klar(m[1]));
  const reihen = [...(await teil("xl/worksheets/sheet1.xml")).matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)].map((r) =>
    [...r[1].matchAll(/<c r="[A-Z]+\d+" s="\d+"(?: t="(s)")?(?:\/>|><v>([^<]*)<\/v><\/c>)/g)].map((c) => (c[2] === undefined ? "" : c[1] ? texte[Number(c[2])] : Number(c[2]))));
  return { titel: reihen[0][0], kopf: reihen[2], zeilen: reihen.slice(3), text: texte.join("\n") };
}
