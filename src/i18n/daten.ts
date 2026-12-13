// Sprachunabhängige Daten. Quellen:
//   [WEB] ses.islamrat.de (WordPress-Inhalte, Stand 28.09.2026)
//   [AG]  SES Academy Agenda Juni 2026
//   [PR]  Presseberichte IGMG (13.04.2026) und IslamiQ (14.04.2026) zum Auftakt; Fotos: Islamrat
//   [EG]  interner Einladungsbrief zum Auftakt (Gästeliste)
import type { ModulSlug, Sprache } from "./typ";

export type Modul = {
  slug: ModulSlug;
  art: "auftakt" | "seminar" | "workshop" | "winterschool";
  von: string; // ISO-Datum
  bis: string;
  ort: string | null; // null = Ort noch in Planung
};

// [WEB] Veranstaltungsplan
/**
 * Bewerbungsphase: geschlossen, solange nicht BEWERBUNG_OFFEN=ja gesetzt ist. Dann ist das Formular auf /bewerbung/
 * ausgeblendet und der Server nimmt keine Bewerbung an (auch nicht über ein noch offenes Formular).
 * Für eine neue Phase BEWERBUNG_OFFEN=ja beim Bauen und Starten setzen und den Satz „status“ in src/i18n/texte/*.ts
 * anpassen. Die Ende-zu-Ende-Tests mit Bewerbung (scripts/e2e-phase1.mjs) brauchen es ebenfalls.
 */
export const bewerbungOffen = process.env.BEWERBUNG_OFFEN === "ja";

export const modulplan: Modul[] = [
  {
    slug: "auftakt", art: "auftakt", von: "2026-04-11", bis: "2026-04-12", ort: "Colonia-Allee 3, 51067 Köln",
  },
  {
    slug: "verfassungen", art: "seminar", von: "2026-06-13", bis: "2026-06-14", ort: "Colonia-Allee 3, 51067 Köln",
  },
  {
    slug: "skills-workshop", art: "workshop", von: "2026-09-12", bis: "2026-09-13", ort: "Colonia-Allee 3, 51067 Köln",
  },
  {
    slug: "demokratie", art: "seminar", von: "2026-11-14", bis: "2026-11-15", ort: "Colonia-Allee 3, 51067 Köln",
  },
  {
    slug: "social-media-workshop", art: "workshop", von: "2026-12-19", bis: "2026-12-20", ort: "Colonia-Allee 3, 51067 Köln",
  },
];

export type Format = "keynote" | "panel" | "grusswort" | "videobotschaft" | "moderation" | "eroeffnung" | "studie" | "laendergruppe" | "gespraech" | "schlusswort";
export type Gast = { name: string; modul: ModulSlug; format: Format; rolle?: Partial<Record<Sprache, string>> & { de: string } };

const alle = (s: string) => ({ de: s, tr: s, en: s, fr: s, nl: s });

// Nur tatsächlich aufgetretene Gäste. Auftakt: [PR] (IGMG/IslamiQ 13./14.04., Perspektif 13.04., Folien auf den Fotos) + [EG]; Juni: [AG] + Instagram-Stories; September: Instagram-Stories
export const gaeste: Gast[] = [
  { name: "Burhan Kesici", modul: "auftakt", format: "eroeffnung", rolle: { de: "Vorsitzender des Islamrats", tr: "İslam Konseyi Başkanı", en: "Chairman of the Islamrat", fr: "Président de l’Islamrat", nl: "Voorzitter van de Islamrat" } },
  { name: "Kemal Ergün", modul: "auftakt", format: "grusswort", rolle: { de: "Vorsitzender der IGMG", tr: "IGMG Genel Başkanı", en: "Chairman of the IGMG", fr: "Président de la CIMG (IGMG)", nl: "Voorzitter van de IGMG" } },
  { name: "Humza Yousaf", modul: "auftakt", format: "keynote", rolle: { de: "Ehemaliger First Minister von Schottland", tr: "İskoçya eski Başbakanı", en: "Former First Minister of Scotland", fr: "Ancien Premier ministre d’Écosse", nl: "Voormalig premier van Schotland" } },
  { name: "Prof. Dr. Mathias Rohe", modul: "auftakt", format: "keynote", rolle: alle("Universität Erlangen-Nürnberg") },
  { name: "Hubertus Heil", modul: "auftakt", format: "videobotschaft", rolle: { de: "Bundesminister a. D.", tr: "Eski Federal Bakan", en: "Former Federal Minister", fr: "Ancien ministre fédéral", nl: "Voormalig federaal minister" } },
  { name: "Prof. Jocelyne Cesari", modul: "auftakt", format: "videobotschaft" },
  { name: "Prof. Mahmut Hakkı Akın", modul: "auftakt", format: "studie", rolle: alle("Istanbul Medeniyet University") },
  { name: "Furkan Kahraman", modul: "auftakt", format: "panel", rolle: { de: "Vorsitzender der IGMG-Jugend", tr: "IGMG Gençlik Teşkilatı Başkanı", en: "Chairman of IGMG Youth", fr: "Président de la jeunesse de la CIMG", nl: "Voorzitter IGMG Jongeren" } },
  { name: "Dr. Fatima Zibouh", modul: "auftakt", format: "panel", rolle: alle("Université de Liège") },
  { name: "Prof. Murat Erdoğan", modul: "auftakt", format: "panel", rolle: alle("Ankara University") },
  { name: "Maryam Pougetoux", modul: "auftakt", format: "panel", rolle: { de: "Ehem. Vizepräsidentin der UNEF", tr: "UNEF eski başkan yardımcısı", en: "Former Vice-President of UNEF", fr: "Ancienne vice-présidente de l’UNEF", nl: "Voormalig vicevoorzitter van UNEF" } },
  { name: "Dunia Khalil", modul: "auftakt", format: "panel", rolle: alle("Documentation Centre on Anti-Muslim Racism & Islamophobia") },
  { name: "Emran Feroz", modul: "auftakt", format: "panel", rolle: { de: "Journalist und Autor", tr: "Gazeteci ve yazar", en: "Journalist and author", fr: "Journaliste et auteur", nl: "Journalist en auteur" } },
  { name: "Melina Borčak", modul: "auftakt", format: "panel", rolle: { de: "Journalistin, Autorin und Filmemacherin", tr: "Gazeteci, yazar ve film yapımcısı", en: "Journalist, author and filmmaker", fr: "Journaliste, autrice et réalisatrice", nl: "Journalist, auteur en filmmaker" } },
  { name: "Dr. Özgür Özvatan", modul: "auftakt", format: "panel" },
  { name: "Oğuzhan Yazıcı", modul: "auftakt", format: "panel", rolle: alle("CDU") },
  { name: "Hakan Gördü", modul: "auftakt", format: "panel", rolle: alle("SÖZ") },
  { name: "Rumeysa Yazıcı", modul: "auftakt", format: "panel", rolle: alle("IGMG Frauenjugend") },
  { name: "Hande Taner", modul: "auftakt", format: "moderation", rolle: alle("FEMYSO Board of Advisors") },
  { name: "Furkan Kökcan", modul: "auftakt", format: "moderation" },
  { name: "Murat Gümüş", modul: "auftakt", format: "schlusswort", rolle: { de: "Generalsekretär des Islamrats", tr: "İslam Konseyi Genel Sekreteri", en: "Secretary General of the Islamrat", fr: "Secrétaire général de l’Islamrat", nl: "Secretaris-generaal van de Islamrat" } },
  { name: "Burhan Kesici", modul: "verfassungen", format: "eroeffnung", rolle: { de: "Vorsitzender des Islamrats", tr: "İslam Konseyi Başkanı", en: "Chairman of the Islamrat", fr: "Président de l’Islamrat", nl: "Voorzitter van de Islamrat" } },
  { name: "Farid Hafez, Ph.D.", modul: "verfassungen", format: "keynote", rolle: alle("William & Mary, USA") },
  { name: "Dr. Mustafa Cerić", modul: "verfassungen", format: "panel", rolle: { de: "Ehemaliger Reis-ul-Ulema von Bosnien", tr: "Bosna eski Reisü’l-Ulemâsı", en: "Former Reis-ul-Ulema of Bosnia", fr: "Ancien Reis-ul-Ulema de Bosnie", nl: "Voormalig Reis-ul-Ulema van Bosnië" } },
  { name: "Bünyamin Kalem", modul: "verfassungen", format: "panel", rolle: alle("IGMG Jugend") },
  { name: "Büşra Çatal", modul: "verfassungen", format: "panel", rolle: alle("IGMG Frauenjugend") },
  { name: "Jun.-Prof. Dr. Idris Nassery", modul: "verfassungen", format: "laendergruppe", rolle: alle("Universität Paderborn") },
  { name: "Selda Can", modul: "verfassungen", format: "laendergruppe", rolle: { de: "Rechtsanwältin", tr: "Avukat", en: "Lawyer", fr: "Avocate", nl: "Advocaat" } },
  { name: "Elif Zehra Kandemir", modul: "verfassungen", format: "gespraech", rolle: alle("Perspektif") },
  { name: "Burhan Kesici", modul: "skills-workshop", format: "eroeffnung", rolle: { de: "Vorsitzender des Islamrats", tr: "İslam Konseyi Başkanı", en: "Chairman of the Islamrat", fr: "Président de l’Islamrat", nl: "Voorzitter van de Islamrat" } },
  { name: "Zehra Karataş", modul: "skills-workshop", format: "eroeffnung", rolle: { de: "Vorsitzende der IGMG-Frauenjugend", tr: "IGMG Kadın Gençlik Teşkilatı Başkanı", en: "Chair of IGMG Women’s Youth", fr: "Présidente de la jeunesse féminine de la CIMG", nl: "Voorzitter IGMG Vrouwenjongeren" } },
  // Demokratie in Europa (14./15.11.2026): laut Programm und Referentenliste der Team-App; Islamrat auf X, 15./16.11.2026
  { name: "Burhan Kesici", modul: "demokratie", format: "grusswort", rolle: { de: "Vorsitzender des Islamrats", tr: "İslam Konseyi Başkanı", en: "Chairman of the Islamrat", fr: "Président de l’Islamrat", nl: "Voorzitter van de Islamrat" } },
  { name: "Furkan Kahraman", modul: "demokratie", format: "grusswort", rolle: { de: "IGMG-Jugend", tr: "IGMG Gençlik Teşkilatı", en: "IGMG Youth", fr: "Jeunesse de la CIMG", nl: "IGMG-jongeren" } },
  { name: "Ruprecht Polenz", modul: "demokratie", format: "keynote", rolle: { de: "Publizist, ehemaliger Generalsekretär der CDU", tr: "Yazar, CDU eski genel sekreteri", en: "Journalist, former CDU Secretary General", fr: "Publiciste, ancien secrétaire général de la CDU", nl: "Publicist, voormalig secretaris-generaal van de CDU" } },
  { name: "Shada Islam", modul: "demokratie", format: "keynote", rolle: { de: "EU-Analystin und Kommentatorin, Brüssel", tr: "AB analisti ve yorumcu, Brüksel", en: "EU analyst and commentator, Brussels", fr: "Analyste et commentatrice de l’UE, Bruxelles", nl: "EU-analist en commentator, Brussel" } },
  { name: "Prof. Dr. Klaus Schubert", modul: "demokratie", format: "panel", rolle: { de: "Politikwissenschaftler, Universität Münster", tr: "Siyaset bilimci, Münster Üniversitesi", en: "Political scientist, University of Münster", fr: "Politiste, université de Münster", nl: "Politicoloog, Universiteit van Münster" } },
  { name: "Ebubekir Tavacı", modul: "demokratie", format: "laendergruppe", rolle: { de: "Politikwissenschaftler, Université Paris 1 Panthéon-Sorbonne", tr: "Siyaset bilimci, Université Paris 1 Panthéon-Sorbonne", en: "Political scientist, Université Paris 1 Panthéon-Sorbonne", fr: "Politiste, Université Paris 1 Panthéon-Sorbonne", nl: "Politicoloog, Université Paris 1 Panthéon-Sorbonne" } },
  { name: "Dr. Nadim Mazarweh", modul: "demokratie", format: "laendergruppe", rolle: { de: "Politik- und Islamwissenschaftler, IGGÖ", tr: "Siyaset bilimci ve İslam bilimci, IGGÖ", en: "Political and Islamic studies scholar, IGGÖ", fr: "Politiste et islamologue, IGGÖ", nl: "Politicoloog en islamoloog, IGGÖ" } },
  { name: "Dr. Mehmet Daimagüler", modul: "demokratie", format: "gespraech", rolle: { de: "Rechtsanwalt und Publizist", tr: "Avukat ve yazar", en: "Lawyer and author", fr: "Avocat et auteur", nl: "Advocaat en auteur" } },
];

// Fotos je Modul; Auftakt [PR], Urheber: Islamrat
export type Foto = { src: string; alt: Record<Sprache, string>; breit?: boolean };

const fotosAuftakt: Foto[] = [
  { src: "/fotos/yousaf.jpg", breit: true, alt: { de: "Humza Yousaf bei seiner Keynote", tr: "Humza Yousaf açılış konuşmasında", en: "Humza Yousaf giving his keynote", fr: "Humza Yousaf lors de son discours", nl: "Humza Yousaf tijdens zijn keynote" } },
  { src: "/fotos/kesici.jpg", alt: { de: "Burhan Kesici eröffnet die Academy", tr: "Burhan Kesici akademiyi açıyor", en: "Burhan Kesici opening the Academy", fr: "Burhan Kesici ouvre l’Academy", nl: "Burhan Kesici opent de Academy" } },
  { src: "/fotos/akin.jpg", alt: { de: "Prof. Akın stellt seine Studie vor", tr: "Prof. Akın araştırmasını sunuyor", en: "Prof. Akın presenting his study", fr: "Le Prof. Akın présente son étude", nl: "Prof. Akın presenteert zijn onderzoek" } },
  { src: "/fotos/yousaf-rohe.jpg", breit: true, alt: { de: "Panel mit Humza Yousaf, Prof. Dr. Mathias Rohe und Moderatorin Hande Taner", tr: "Humza Yousaf, Prof. Dr. Mathias Rohe ve moderatör Hande Taner ile panel", en: "Panel with Humza Yousaf, Prof. Dr. Mathias Rohe and moderator Hande Taner", fr: "Table ronde avec Humza Yousaf, le Prof. Mathias Rohe et la modératrice Hande Taner", nl: "Panel met Humza Yousaf, prof. dr. Mathias Rohe en moderator Hande Taner" } },
  { src: "/fotos/panel-teilhabe.jpg", alt: { de: "Panel „Patterns of Political & Social Involvement“", tr: "„Patterns of Political & Social Involvement“ paneli", en: "Panel “Patterns of Political & Social Involvement”", fr: "Table ronde « Patterns of Political & Social Involvement »", nl: "Panel ‘Patterns of Political & Social Involvement’" } },
  { src: "/fotos/panel-lebensrealitaeten.jpg", alt: { de: "Panel „Muslim Youth in Europe – Lived Realities and Perspectives“", tr: "„Muslim Youth in Europe – Lived Realities and Perspectives“ paneli", en: "Panel “Muslim Youth in Europe – Lived Realities and Perspectives”", fr: "Table ronde « Muslim Youth in Europe – Lived Realities and Perspectives »", nl: "Panel ‘Muslim Youth in Europe – Lived Realities and Perspectives’" } },
  { src: "/fotos/saal.jpg", breit: true, alt: { de: "Rund 200 Teilnehmende im Saal", tr: "Salonda yaklaşık 200 katılımcı", en: "Around 200 participants in the hall", fr: "Environ 200 participant·e·s dans la salle", nl: "Ongeveer 200 deelnemers in de zaal" } },
  { src: "/fotos/panel.jpg", alt: { de: "Panel mit jungen Stimmen", tr: "Genç seslerle panel", en: "Panel with young voices", fr: "Table ronde avec de jeunes voix", nl: "Panel met jonge stemmen" } },
  { src: "/fotos/publikum.jpg", alt: { de: "Publikum beim Auftakt", tr: "Açılışta dinleyiciler", en: "Audience at the launch", fr: "Le public lors du lancement", nl: "Publiek bij de aftrap" } },
];

// Juni, September, November: Originalfotos des Fototeams (Google Drive „Siyaset Eğitimi / PR Komisyonu / Çekimler“),
// am 13.12.2026 ausgewählt, auf 2000 px verkleinert, Metadaten entfernt
const fotosJuni: Foto[] = [
  { src: "/fotos/juni-keynote-pult.jpg", breit: true, alt: {"de": "Farid Hafez bei seiner Keynote „Constitutions in Europe“", "tr": "Farid Hafez „Constitutions in Europe“ ana konuşmasında", "en": "Farid Hafez giving his keynote “Constitutions in Europe”", "fr": "Farid Hafez lors de son discours « Constitutions in Europe »", "nl": "Farid Hafez tijdens zijn keynote ‘Constitutions in Europe’"} },
  { src: "/fotos/juni-ceric-catal.jpg", alt: {"de": "Dr. Mustafa Cerić im Gespräch mit Moderatorin Büşra Çatal", "tr": "Dr. Mustafa Cerić, moderatör Büşra Çatal ile söyleşide", "en": "Dr. Mustafa Cerić in conversation with moderator Büşra Çatal", "fr": "Le Dr Mustafa Cerić en discussion avec la modératrice Büşra Çatal", "nl": "Dr. Mustafa Cerić in gesprek met moderator Büşra Çatal"} },
  { src: "/fotos/juni-hafez-kalem.jpg", alt: {"de": "Panel mit Farid Hafez und Moderator Bünyamin Kalem", "tr": "Farid Hafez ve moderatör Bünyamin Kalem ile panel", "en": "Panel with Farid Hafez and moderator Bünyamin Kalem", "fr": "Table ronde avec Farid Hafez et le modérateur Bünyamin Kalem", "nl": "Panel met Farid Hafez en moderator Bünyamin Kalem"} },
  { src: "/fotos/juni-keynote-hafez.jpg", breit: true, alt: {"de": "Voller Saal bei der Keynote von Farid Hafez", "tr": "Farid Hafez’in ana konuşmasında dolu salon", "en": "A full hall for Farid Hafez’s keynote", "fr": "Salle comble pour le discours de Farid Hafez", "nl": "Volle zaal bij de keynote van Farid Hafez"} },
  { src: "/fotos/juni-vortrag.jpg", alt: {"de": "Vortrag am Rednerpult vor dem Banner der SES Academy", "tr": "SES Academy afişi önünde kürsüde konuşma", "en": "Talk at the lectern in front of the SES Academy banner", "fr": "Intervention au pupitre devant la bannière de la SES Academy", "nl": "Lezing achter het spreekgestoelte voor de banner van de SES Academy"} },
  { src: "/fotos/juni-abendrunde.jpg", alt: {"de": "Gesprächsrunde am Abend", "tr": "Akşam söyleşisi", "en": "Evening discussion round", "fr": "Table ronde du soir", "nl": "Gespreksronde in de avond"} },
  { src: "/fotos/juni-gaeste-ceric.jpg", alt: {"de": "Gäste in der ersten Reihe, darunter Dr. Mustafa Cerić", "tr": "İlk sırada misafirler, aralarında Dr. Mustafa Cerić", "en": "Guests in the front row, among them Dr. Mustafa Cerić", "fr": "Les invités au premier rang, dont le Dr Mustafa Cerić", "nl": "Gasten op de eerste rij, onder wie dr. Mustafa Cerić"} },
  { src: "/fotos/juni-wortmeldung.jpg", alt: {"de": "Wortmeldung einer Teilnehmerin", "tr": "Bir katılımcının söz alması", "en": "A participant takes the floor", "fr": "Une participante prend la parole", "nl": "Een deelnemer neemt het woord"} },
  { src: "/fotos/juni-teilnehmende.jpg", alt: {"de": "Teilnehmende verfolgen die Keynote", "tr": "Katılımcılar ana konuşmayı dinliyor", "en": "Participants following the keynote", "fr": "Les participant·e·s suivent le discours", "nl": "Deelnemers volgen de keynote"} },
  { src: "/fotos/juni-saal.jpg", alt: {"de": "Voller Saal mit Gästen in der ersten Reihe", "tr": "İlk sırada misafirlerle dolu salon", "en": "A full hall with guests in the front row", "fr": "Salle comble avec les invités au premier rang", "nl": "Volle zaal met gasten op de eerste rij"} },
  { src: "/fotos/juni-gaeste.jpg", alt: {"de": "Gäste und Teilnehmende an den Tischreihen", "tr": "Masalarda misafirler ve katılımcılar", "en": "Guests and participants at the tables", "fr": "Invités et participant·e·s aux tables", "nl": "Gasten en deelnemers aan de tafels"} },
  { src: "/fotos/juni-pause.jpg", alt: {"de": "Gespräche in der Pause", "tr": "Arada sohbetler", "en": "Conversations during the break", "fr": "Échanges pendant la pause", "nl": "Gesprekken in de pauze"} },
];

const fotosSeptember: Foto[] = [
  { src: "/fotos/sept-trainer.jpg", breit: true, alt: {"de": "Der Trainer der Dr. G. Kitzmann Akademie im Skills Workshop", "tr": "Dr. G. Kitzmann Akademie eğitmeni beceri atölyesinde", "en": "The trainer from the Dr. G. Kitzmann Akademie in the skills workshop", "fr": "Le formateur de la Dr. G. Kitzmann Akademie pendant l’atelier", "nl": "De trainer van de Dr. G. Kitzmann Akademie in de skills-workshop"} },
  { src: "/fotos/sept-kesici-eroeffnung.jpg", alt: {"de": "Burhan Kesici eröffnet den Skills Workshop", "tr": "Burhan Kesici beceri atölyesini açıyor", "en": "Burhan Kesici opening the skills workshop", "fr": "Burhan Kesici ouvre l’atelier", "nl": "Burhan Kesici opent de skills-workshop"} },
  { src: "/fotos/sept-karatas-grusswort.jpg", alt: {"de": "Zehra Karataş, Vorsitzende der IGMG-Frauenjugend, bei ihrem Grußwort", "tr": "IGMG Kadın Gençlik Teşkilatı Başkanı Zehra Karataş konuşmasında", "en": "Zehra Karataş, chair of IGMG Women’s Youth, giving her opening remarks", "fr": "Zehra Karataş, présidente de la jeunesse féminine de la CIMG, lors de son allocution", "nl": "Zehra Karataş, voorzitter van IGMG Vrouwenjongeren, tijdens haar openingswoord"} },
  { src: "/fotos/sept-praesentation.jpg", breit: true, alt: {"de": "Ein Teilnehmer präsentiert vor den Flipcharts mit den Rhetorik-Regeln", "tr": "Bir katılımcı retorik kurallarının yazılı olduğu flipchartların önünde sunum yapıyor", "en": "A participant presents in front of the flipcharts with the rhetoric rules", "fr": "Un participant présente devant les tableaux avec les règles de rhétorique", "nl": "Een deelnemer presenteert voor de flip-overs met de retoricaregels"} },
  { src: "/fotos/sept-gruppenarbeit.jpg", alt: {"de": "Gruppenarbeit im Skills Workshop", "tr": "Beceri atölyesinde grup çalışması", "en": "Group work in the skills workshop", "fr": "Travail en groupe pendant l’atelier", "nl": "Groepswerk in de skills-workshop"} },
  { src: "/fotos/sept-trainer-runde.jpg", alt: {"de": "Der Trainer im Austausch mit Teilnehmerinnen", "tr": "Eğitmen katılımcılarla fikir alışverişinde", "en": "The trainer in exchange with participants", "fr": "Le formateur en échange avec des participantes", "nl": "De trainer in gesprek met deelnemers"} },
  { src: "/fotos/sept-gespraech.jpg", alt: {"de": "Diskussion in der Arbeitsgruppe", "tr": "Çalışma grubunda tartışma", "en": "Discussion in the working group", "fr": "Discussion dans le groupe de travail", "nl": "Discussie in de werkgroep"} },
  { src: "/fotos/sept-zuhoeren-reihe.jpg", alt: {"de": "Konzentriertes Zuhören", "tr": "Dikkatle dinleyen katılımcılar", "en": "Listening closely", "fr": "Écoute attentive", "nl": "Aandachtig luisteren"} },
  { src: "/fotos/sept-zuhoeren.jpg", alt: {"de": "Teilnehmerinnen in der Workshop-Runde", "tr": "Atölye halkasında katılımcılar", "en": "Participants in the workshop circle", "fr": "Participantes dans le cercle de l’atelier", "nl": "Deelnemers in de workshopkring"} },
  { src: "/fotos/sept-runde.jpg", alt: {"de": "Runde am großen Tisch vor den Fenstern", "tr": "Pencerelerin önündeki büyük masada oturum", "en": "Round at the large table by the windows", "fr": "Tour de table devant les grandes fenêtres", "nl": "Ronde aan de grote tafel bij de ramen"} },
  { src: "/fotos/sept-schreibuebung.jpg", alt: {"de": "Schreibübung im großen Workshop-Raum", "tr": "Büyük atölye salonunda yazma çalışması", "en": "Writing exercise in the main workshop room", "fr": "Exercice d’écriture dans la grande salle d’atelier", "nl": "Schrijfoefening in de grote workshopruimte"} },
  { src: "/fotos/sept-austausch.jpg", alt: {"de": "Austausch am großen Tisch", "tr": "Büyük masada fikir alışverişi", "en": "Exchange at the large table", "fr": "Échange autour de la grande table", "nl": "Uitwisseling aan de grote tafel"} },
];

// Demokratie in Europa, 14./15.11.2026
const fotosNovember: Foto[] = [
  { src: "/fotos/nov-podium-demokratie.jpg", breit: true, alt: {"de": "Podium „The Future of Democracies in Europe“ mit Ruprecht Polenz, Shada Islam und Prof. Dr. Klaus Schubert", "tr": "Ruprecht Polenz, Shada Islam ve Prof. Dr. Klaus Schubert ile „The Future of Democracies in Europe“ paneli", "en": "Panel “The Future of Democracies in Europe” with Ruprecht Polenz, Shada Islam and Prof. Dr. Klaus Schubert", "fr": "Table ronde « The Future of Democracies in Europe » avec Ruprecht Polenz, Shada Islam et le Prof. Klaus Schubert", "nl": "Panel ‘The Future of Democracies in Europe’ met Ruprecht Polenz, Shada Islam en prof. dr. Klaus Schubert"} },
  { src: "/fotos/nov-polenz.jpg", alt: {"de": "Ruprecht Polenz bei seiner Keynote", "tr": "Ruprecht Polenz ana konuşmasında", "en": "Ruprecht Polenz giving his keynote", "fr": "Ruprecht Polenz lors de son discours", "nl": "Ruprecht Polenz tijdens zijn keynote"} },
  { src: "/fotos/nov-shada-islam-keynote.jpg", alt: {"de": "Shada Islam bei ihrer Keynote", "tr": "Shada Islam ana konuşmasında", "en": "Shada Islam giving her keynote", "fr": "Shada Islam lors de son discours", "nl": "Shada Islam tijdens haar keynote"} },
  { src: "/fotos/nov-schubert-panel.jpg", alt: {"de": "Prof. Dr. Klaus Schubert auf dem Podium, daneben Shada Islam", "tr": "Prof. Dr. Klaus Schubert panelde, yanında Shada Islam", "en": "Prof. Dr. Klaus Schubert on the panel, next to Shada Islam", "fr": "Le Prof. Klaus Schubert lors de la table ronde, à côté de Shada Islam", "nl": "Prof. dr. Klaus Schubert tijdens het panel, naast Shada Islam"} },
  { src: "/fotos/nov-podium-polenz.jpg", breit: true, alt: {"de": "Ruprecht Polenz im Gespräch mit der Moderatorin, daneben Shada Islam und Prof. Dr. Klaus Schubert", "tr": "Ruprecht Polenz moderatörle söyleşide, yanında Shada Islam ve Prof. Dr. Klaus Schubert", "en": "Ruprecht Polenz in conversation with the moderator, next to Shada Islam and Prof. Dr. Klaus Schubert", "fr": "Ruprecht Polenz en discussion avec la modératrice, à côté de Shada Islam et du Prof. Klaus Schubert", "nl": "Ruprecht Polenz in gesprek met de moderator, naast Shada Islam en prof. dr. Klaus Schubert"} },
  { src: "/fotos/nov-shada-islam.jpg", alt: {"de": "Shada Islam auf dem Podium", "tr": "Shada Islam panelde", "en": "Shada Islam on the panel", "fr": "Shada Islam lors de la table ronde", "nl": "Shada Islam tijdens het panel"} },
  { src: "/fotos/nov-podium-saal.jpg", alt: {"de": "Das Podium aus Sicht der Teilnehmenden", "tr": "Katılımcıların gözünden panel", "en": "The panel from the participants’ view", "fr": "La table ronde vue depuis le public", "nl": "Het panel vanuit het oogpunt van de deelnemers"} },
  { src: "/fotos/nov-wortmeldung.jpg", alt: {"de": "Wortmeldung einer Teilnehmerin", "tr": "Bir katılımcının söz alması", "en": "A participant takes the floor", "fr": "Une participante prend la parole", "nl": "Een deelnemer neemt het woord"} },
  { src: "/fotos/nov-gaeste.jpg", alt: {"de": "Gäste in der ersten Reihe, dahinter die Teilnehmenden", "tr": "İlk sırada misafirler, arkada katılımcılar", "en": "Guests in the front row, participants behind them", "fr": "Les invités au premier rang, derrière eux les participant·e·s", "nl": "Gasten op de eerste rij, daarachter de deelnemers"} },
  { src: "/fotos/nov-publikum.jpg", alt: {"de": "Aufmerksame Zuhörerinnen in den vorderen Reihen", "tr": "Ön sıralarda dikkatle dinleyen katılımcılar", "en": "Attentive listeners in the front rows", "fr": "Auditrices attentives aux premiers rangs", "nl": "Aandachtige luisteraars op de voorste rijen"} },
  { src: "/fotos/nov-teilnehmerinnen.jpg", alt: {"de": "Teilnehmerinnen verfolgen die Keynote", "tr": "Katılımcılar ana konuşmayı dinliyor", "en": "Participants following the keynote", "fr": "Des participantes suivent le discours", "nl": "Deelnemers volgen de keynote"} },
  { src: "/fotos/nov-wortmeldung-zwei.jpg", alt: {"de": "Eine Teilnehmerin stellt ihre Frage", "tr": "Bir katılımcı sorusunu soruyor", "en": "A participant asks her question", "fr": "Une participante pose sa question", "nl": "Een deelnemer stelt haar vraag"} },
  { src: "/fotos/nov-laendergruppe-herbst.jpg", breit: true, alt: {"de": "Diskussion in der Ländergruppe mit Ebubekir Tavacı", "tr": "Ebubekir Tavacı ile ülke grubunda tartışma", "en": "Discussion in the country group with Ebubekir Tavacı", "fr": "Discussion dans le groupe pays avec Ebubekir Tavacı", "nl": "Discussie in de landengroep met Ebubekir Tavacı"} },
  { src: "/fotos/nov-tavaci.jpg", alt: {"de": "Ebubekir Tavacı in der Ländergruppe", "tr": "Ebubekir Tavacı ülke grubunda", "en": "Ebubekir Tavacı in the country group", "fr": "Ebubekir Tavacı dans le groupe pays", "nl": "Ebubekir Tavacı in de landengroep"} },
  { src: "/fotos/nov-mazarweh.jpg", alt: {"de": "Dr. Nadim Mazarweh in der Ländergruppe", "tr": "Dr. Nadim Mazarweh ülke grubunda", "en": "Dr. Nadim Mazarweh in the country group", "fr": "Le Dr Nadim Mazarweh dans le groupe pays", "nl": "Dr. Nadim Mazarweh in de landengroep"} },
  // Kampagnen-Workshop am Sonntag: Fotos des Islamrats (X, @Islamratbrd, 15.11.2026)
  { src: "/fotos/nov-workshop-flipchart.jpg", alt: { de: "Ein Team stellt im Kampagnen-Workshop seine Ergebnisse am Flipchart vor", tr: "Kampanya atölyesinde bir ekip sonuçlarını flipchart’ta sunuyor", en: "A team presents its results on the flipchart in the campaign workshop", fr: "Une équipe présente ses résultats au tableau lors de l’atelier campagne", nl: "Een team presenteert zijn resultaten op de flip-over in de campagneworkshop" } },
  { src: "/fotos/nov-workshop-argumente.jpg", alt: { de: "Präsentation im Kampagnen-Workshop: drei Argumente", tr: "Kampanya atölyesinde sunum: üç argüman", en: "Presentation in the campaign workshop: three arguments", fr: "Présentation lors de l’atelier campagne : trois arguments", nl: "Presentatie in de campagneworkshop: drie argumenten" } },
  { src: "/fotos/nov-workshop-praesentation.jpg", breit: true, alt: { de: "Kampagnen-Präsentation „Susmak onay değildir“ – Schweigen ist keine Zustimmung", tr: "„Susmak onay değildir“ kampanya sunumu", en: "Campaign presentation “Susmak onay değildir” – silence is not consent", fr: "Présentation de campagne « Susmak onay değildir » – se taire n’est pas consentir", nl: "Campagnepresentatie ‘Susmak onay değildir’ – zwijgen is geen instemming" } },
];

export const fotos: Partial<Record<ModulSlug, Foto[]>> = {
  auftakt: fotosAuftakt,
  verfassungen: fotosJuni,
  "skills-workshop": fotosSeptember,
  demokratie: fotosNovember,
};
