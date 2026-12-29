# Biochemie Atlas

Statische Nederlandstalige studieomgeving, gebouwd voor de aangeleverde 20 PDF-cursusbestanden. Geen backend, geen externe dependencies. Gebruik HTTPS of localhost; WebCrypto is vereist.

- `dist/protected-course-v2.json`: versleutelde cursusinhoud, verwijzingen en studiefunctionaliteit.
- `dist/gate.js`: ontsleuteling in de browser, toegangsscherm en automatische vergrendeling.
- `dist/style.css`: responsieve stijl en toegankelijkheid.

De lessen zijn een cursusgerichte, didactische synthese; de originele pdf's zijn niet opgenomen, om cursusmateriaal en patiëntgegevens niet verder te verspreiden. Geen medische besluitvorming of gevalideerd klinisch protocol.

Voortgang wordt lokaal in de browser opgeslagen. Voor een volgende publicatie op GitHub Pages kan `dist/` rechtstreeks als publicatiebron of buildartefact worden gebruikt.

## Inhoudelijke controle

De lessen volgen de aangeleverde cursusdia’s. De gedetailleerde audit is afzonderlijk bewaard en niet opgenomen in deze openbare publicatie. Tests controleren de websitefuncties en verwijzingsstructuur; zij zijn geen bewijs van medische foutloosheid.

## Versleutelde toegang

De drie oorspronkelijke cursus-scripts worden vóór publicatie versleuteld met AES-256-GCM. De sleutel wordt in de browser afgeleid uit de toegangscode met PBKDF2-HMAC-SHA-256 (1.200.000 iteraties, willekeurig zout). Een verkeerde code of gewijzigd cursusbestand wordt niet geopend. De code en sleutel worden niet in browseropslag of bronbestanden bewaard. Na vijf verkeerde pogingen wacht deze browser minstens 60 seconden; de wachttijd loopt op tot vijf minuten. Na 20 minuten inactiviteit, bij herladen of via **Vergrendel** is de code opnieuw nodig. Studievoortgang blijft lokaal bewaard.

**Beperking:** GitHub Pages blijft een statische openbare host. De huidige publicatie bevat geen leesbare cursus-scripts, maar oudere openbare Git-commits, kopieën en caches kunnen die wel bevatten. De wachttijd in de browser is geen server-side rate limiting en kan worden omzeild. Offline wachtwoordraden tegen de versleutelde publicatie blijft mogelijk; een gedeelde code is geen individuele authenticatie. Gebruik dit niet voor vertrouwelijke gegevens. Voor echte afgeschermde toegang is een host met server-side authenticatie en een niet-openbare bronrepository vereist.

De code wordt uitsluitend via de lokale omgevingsvariabele `ATLAS_BUILD_CODE` aan `scripts/build-protected.cjs` doorgegeven; houd de onversleutelde bronbestanden buiten de openbare repository. Test met `node tests/gate.cjs`; geef lokaal `ATLAS_TEST_CODE` mee om ook succesvolle ontsleuteling, integriteit en de inhoudelijke regressietests te controleren.
