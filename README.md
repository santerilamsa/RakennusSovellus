# RakennusSovellus

Parametriset puusepän rakennusohjeet: säädä mitat, ja sahauslista, ostoslista, ruuvit,
3D-esikatselu ja työvaiheet päivittyvät.

## Reitit

Reititys on tiedostossa `src/route.ts` (jäsennys ja linkit) ja `src/App.tsx` (näkymät ja historia).
Polut ovat suhteessa Viten `base`-polkuun (`import.meta.env.BASE_URL`).

| Polku                         | Näkymä                                              |
| ----------------------------- | --------------------------------------------------- |
| `/`                           | Etusivu (`src/pages/HomePage.tsx`, tulossa)         |
| `/ohjeet?kategoria=<slug>`    | Ohjekatalogi, valinnainen kategoriasuodatin         |
| `/ohjeet/<modelId>?<mitat>`   | Mallin ohjesivu; vain oletuksista poikkeavat mitat  |
| `/?malli=<id>&<mitat>` (vanha) | Avaa ohjesivun ja vaihtaa osoitteen kanoniseksi    |

Tuntematon polku tai malli ohjautuu katalogiin. Kategorioiden slugit: `src/catalog.ts`.
Tuotantopalvelimen pitää palauttaa `index.html` kaikille poluille (SPA-fallback).

Etusivun rajapinta (App välittää):

```ts
HomePage({
  models: ProjectModel[];
  onOpenCatalog: (category?: string) => void; // kategorian id ('storage') tai slug ('sailytys')
  onOpenModel: (modelId: string) => void;
})
```

Mallin 3D-pikkukuva: `<ModelThumbnail model={m} />` (`src/components/ModelThumbnail.tsx`).
Kaikki pikkukuvat piirretään yhdellä jaetulla WebGL-rendererillä, joten niitä voi olla sivulla useita.
