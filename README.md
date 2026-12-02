# RakennusApp

Parametriset puusepän rakennusohjeet verkossa: säädä mitat, ja osaluettelo, sahauslista,
ostoslista, ruuvit, työkalut, 3D-esikatselu ja vaiheittaiset ohjeet päivittyvät.
Käyttöliittymä on suomeksi ja englanniksi.

**Kokeile:** https://rakennus-sovellus.vercel.app/

## Teknologiapino

| Osa | Teknologia |
| --- | --- |
| Käyttöliittymä | React 19, TypeScript |
| Kehityspalvelin ja build | Vite 6 |
| 3D-näkymä | three.js, @react-three/fiber, @react-three/drei |
| Testit | Vitest |
| Koodin tarkistus | ESLint |
| CI | GitHub Actions (lint, testit, build) |
| Julkaisu | Vercel |

Sovelluksessa ei ole palvelinta eikä tietokantaa: kaikki lasketaan selaimessa.

## Käynnistäminen

Tarvitset [Node.js](https://nodejs.org/):n version 22.

```bash
git clone https://github.com/santerilamsa/RakennusSovellus.git
cd RakennusSovellus
npm install
npm run dev
```

Avaa selaimessa terminaaliin tulostuva osoite (yleensä http://localhost:5173).

## Komennot

| Komento | Mitä tekee |
| --- | --- |
| `npm run dev` | Käynnistää kehityspalvelimen |
| `npm test` | Ajaa testit |
| `npm run lint` | Tarkistaa koodin |
| `npm run build` | Tyyppitarkistus ja tuotantoversio `dist/`-kansioon |
| `npm run preview` | Näyttää tuotantoversion paikallisesti (aja ensin `build`) |

## Rakenne

```
src/core/        laskenta: materiaalit, sahausoptimointi, ostoslista
src/models/      yksi tiedosto per rakennusohje (rekisteröidään index.ts:ssä)
src/components/  käyttöliittymä ja 3D-näkymä
src/pages/       etusivu
src/i18n/        suomen- ja englanninkieliset tekstit
```

Kaikki mitat ovat millimetreinä.
