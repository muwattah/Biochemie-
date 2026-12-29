# Biochemie Atlas

Statische Nederlandstalige studieomgeving, gebouwd voor de aangeleverde 20 PDF-cursusbestanden. Geen backend, geen externe dependencies. Open `dist/index.html`, of serveer de map `dist/` met een statische server.

- `dist/course.js`: hoofdstukken, lessen, cursusdia-verwijzingen en kennistoetsen.
- `dist/app.js`: navigatie, toetsing, flashcards, metabole schema's, cases, zoeken en lokale voortgang.
- `dist/style.css`: responsieve stijl en toegankelijkheid.

De lessen zijn een cursusgerichte, didactische synthese; de originele pdf's zijn niet opgenomen, om cursusmateriaal en patiëntgegevens niet verder te verspreiden. Geen medische besluitvorming of gevalideerd klinisch protocol.

Voortgang wordt lokaal in de browser opgeslagen. Voor een volgende publicatie op GitHub Pages kan `dist/` rechtstreeks als publicatiebron of buildartefact worden gebruikt.

## Inhoudelijke hercontrole (11 december 2026)

De bron voor deze studieomgeving is de oorspronkelijke cursus, niet externe klinische richtlijnen. De audit omvat de inhoud van de website: alle 81 lesonderdelen en hun kennischecks, de 20 examentabellen, 9 metabole schema's plus de tabel van metabole toestanden, en 8 fictieve casussen. De tekst van de gekoppelde dia's en geselecteerde oorspronkelijke figuren/tabellen zijn naast de website gelegd. De audit is geen letterlijke transcriptie van alle 875 dia's en geen onafhankelijke medische validatie van de cursus.

| Hoofdstuk | Aandachtspunten bij hercontrole |
|---|---|
| 01 | Eindcompetenties, kennis versus herkenning van structuren, examenmodaliteiten (12–15). |
| 02 | Reactiemechanismen, enzymklassen, kinetiek en inhibitie; illustratieve mechanismen (25, 73, 88–107). |
| 03 | GLUT-verdeling (7), reacties en opbrengst (18, 23–24, 33), regulatie (35–38), RBC en PGK (40). |
| 04 | PDH, cyclus, cofactoren, oxidatieve fosforylering; afwijkende brongetallen blijven gemarkeerd (41–49). |
| 05 | Bypasses, energie en regeling (12–24); energievergelijking op dia 21 verschilt van H04 dia 42. |
| 06 | HMS, twee NADPH per G6P (10), glutathion, G6PD (14–18). |
| 07 | Opbouw, afbraak, GSD VI naast I, II, III en V (29–32), regeling (38–40). |
| 08 | Leloirroute; terminologie essentiële fructosemie en mechanisme aldolase B (26–27). |
| 09 | Acylgroeptransport over de binnenmembraan (8), β-oxidatiestappen, ketogenese en SCOT (26–31). |
| 10 | ACC-regulatie en tegenstrijdige bronbeschrijvingen (30–33), vetzuursynthese en TAG-leerdoelen (53–57). |
| 11 | Cholesterolsynthese, transport, LDL-schatting (32), onderscheid informatief/te kennen (23, 38, 45–46). |
| 12 | Membraanlipiden en sfingolipidosen, leerdoelen en overerving (10, 14–19). |
| 13 | Aminozuureigenschappen, stikstofbalans, structuur en modificaties (3–27). |
| 14 | Ureumcyclus (7–8, 14–15), ketogene aminozuren (31), differentiële cursuspatronen (49–50). |
| 15 | Purines, pyrimidines, CPS I/II en folaat (3–16, 29–33). |
| 16 | Fibrilline versus collageen (6, 10), synthese, GAG en opstapeling. |
| 17 | Insulinetekort en insulineresistentie; GCK-MODY (16), leerdoelen (14–15). |
| 18 | Ethanolredox, toxische alcoholen, biotransformatie. |
| 19 | Contractie, ATP en glycogenolyse bij spieractiviteit (20), inspanning en adaptatie. |
| 20 | Metabole toestanden, interorgaansamenhang, stressrespons (3–24). |

De kaartpijlen zijn samenvattingen van meerdere reacties, niet noodzakelijk één enzymreactie. Alle kaartonderdelen en casussen hebben nu eigen dia-verwijzingen. De interactieve toets en flashcards gebruiken dezelfde herziene lesgegevens, zodat antwoorden niet apart uiteenlopen. Tests controleren de websitefuncties en verwijzingsstructuur; de inhoudelijke vergelijking is een afzonderlijke menselijke/AI-leescontrole, geen bewijs van foutloosheid.

### Extra regressiecontrole (11 december 2026)

- Onafhankelijk uit de PDF's gelezen: 20 bestanden, 875 pagina's; de bestandsnamen en paginabereiken stemmen overeen met de leesbare bronbestanden.
- Alle 81 antwoordformuleringen en antwoordopties opnieuw gecontroleerd; bij tekstloze figuren is de visuele bron geraadpleegd (onder meer H07 dia 7, H11 dia 22, 27 en 41, H15 dia 5, H17 dia 9–10, H19 dia 8 en 19). Voor het glutathionmechanisme is H14 dia 88 expliciet toegevoegd als kruisverwijzing.
- Nieuwe bronnotitie: H09 dia 5 vermeldt adrenaline en glucagon bij lipolyse; H20 dia 6 schrijft lipolyse in vetweefsel specifiek toe aan adrenaline, niet glucagon. Beide cursusbeschrijvingen blijven zichtbaar.
- Regressietest `node tests/retest.cjs`: alle 243 antwoordkeuzes (81 juiste en 162 afleiders), 103 tabelrijen, 81 flashcards, 45 kaartknoppen, 8 casussen, opslaan/herladen, zoeken; toetsproeven 40/40 en 0/10. Deze test draait de applicatielogica met een nagebootste DOM, niet met een echte browser. Hij controleert softwaregedrag, niet op zichzelf de biochemische waarheid.

## Originele cursusdia’s naast de lessen

Klik op **Bekijk originele dia’s** in een hoofdstuk, of op **Bekijk dia …** bij een les, examentabel of terugkoppeling. Bij meerdere bronbereiken is elk bereik apart aanklikbaar. In **Bronnen** kan de student de originele cursus-ZIP of de losse pdf’s in één keer koppelen. De reader opent het juiste pdf-bestand op de eerste dia van het gekozen bereik; de student kan naar elk ander dianummer springen en het bestand in een nieuw tabblad openen. Ook de bronverwijzingen bij kaart en casussen zijn aanklikbaar.

De pdf’s worden uitsluitend in de browser verwerkt en opgeslagen in IndexedDB. Ze worden niet meegestuurd met de website en er is geen upload naar een server. De website controleert SHA-256 en bestandslengte van de 20 originele, gecontroleerde pdf’s, zodat een andere cursusversie niet per ongeluk aan dezelfde dia-verwijzingen wordt gekoppeld. In browsers zonder ZIP-ondersteuning kunnen de afzonderlijke pdf’s worden geselecteerd. Als permanente lokale opslag niet beschikbaar is of de browsergegevens worden gewist, moet de student opnieuw koppelen. De oorspronkelijke bestanden blijven op de eigen schijf of het eigen cursusplatform van de student.

Tests: `node tests/validate.cjs`, `node tests/retest.cjs`, `node tests/slides.cjs`. De laatste test kan optioneel de exacte cursus-ZIP als lokaal argument ontvangen, zonder die bij de repository te voegen.
