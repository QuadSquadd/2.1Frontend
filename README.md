# Bookie - frontend

Dit is de frontend van Bookie, een Vue 3-applicatie gebouwd met TypeScript en
Vite. De frontend haalt gegevens op uit de bijbehorende backend. Om de website
volledig te gebruiken, moet die backend ook draaien.

## Benodigdheden

- Node.js `22.18` of hoger binnen de ondersteunde versies: `^22.18.0` of
  `>=24.12.0`
- npm (wordt met Node.js meegeleverd)
- De bijbehorende Bookie-backend; voor de gewone website draait deze op
  `http://localhost:3000`

## Lokaal installeren en starten

Clone de frontendrepository vanaf GitHub en voer de commando's uit in de
projectmap:

```sh
npm install
npm run dev
```

Vite start de website standaard op <http://localhost:5173>. Laat voor
functionaliteit die gegevens uit de API gebruikt ook de backend draaien. De
frontend verwacht de API op `http://localhost:3000`.

De frontend heeft op dit moment geen eigen `.env`-bestand of frontendsecrets
nodig. De API-basis-URL staat in de gegenereerde API-client. Databasegegevens en
andere backendsecrets horen uitsluitend in de configuratie van de backend en
mogen niet in frontendcode of een publieke `.env`-waarde worden gezet. Raadpleeg
de README van de backend voor de bijbehorende configuratie.

## Mappenstructuur

| Pad               | Inhoud                                                                 |
| ----------------- | ---------------------------------------------------------------------- |
| `src/api/`        | API-code, waaronder de automatisch gegenereerde client in `generated/` |
| `src/assets/`     | Stylesheets en afbeeldingen die door de applicatie worden gebruikt     |
| `src/components/` | Herbruikbare Vue-componenten                                           |
| `src/constants/`  | Gedeelde constanten                                                    |
| `src/router/`     | Paginaroutes en routebeveiliging op basis van gebruikersrol            |
| `src/stores/`     | Gedeelde clientstatus met Pinia, zoals authenticatie                   |
| `src/views/`      | Pagina's van de applicatie                                             |
| `test/`           | Playwright end-to-endtests                                             |
| `scripts/`        | Hulpscripts, waaronder de runner voor de end-to-endtests               |

De applicatie wordt gestart vanuit `src/main.ts`. `src/App.vue` is de
applicatiewortel en `src/router/index.ts` koppelt URL's aan pagina's in
`src/views/`.

## Een eenvoudige wijziging doen

1. Zoek de pagina die je wilt aanpassen in `src/views/`. Voor een herbruikbaar
   onderdeel kijk je in `src/components/`.
2. Pas de Vue-component en eventueel de bijbehorende stylesheet aan.
3. Start de ontwikkelserver met `npm run dev` en controleer de wijziging in de
   browser op <http://localhost:5173>. Start de backend als de gewijzigde
   functionaliteit API-gegevens nodig heeft.
4. Controleer de wijziging met `npm run type-check` en `npm run lint`.

Voorbeeld: om de literatuurpagina aan te passen begin je bij
`src/views/LiteratureView.vue`. Een gedeeld literatuurkaartje staat in
`src/components/LiteratureItem.vue`.

## API-client bijwerken

De API-client in `src/api/generated/` wordt gegenereerd op basis van de
OpenAPI-specificatie van de backend op `http://localhost:3000/api-json`. Start
de backend en voer daarna dit commando uit wanneer de API-specificatie is
gewijzigd:

```sh
npm run api:generate
```

Wijzig gegenereerde bestanden niet handmatig; pas de bron of configuratie aan
en genereer de client opnieuw.

## Controleren en bouwen

```sh
# TypeScript- en Vue-typecontrole
npm run type-check

# Lintcontroles zonder bestanden automatisch aan te passen
npm run lint

# Productiebuild (inclusief typecontrole)
npm run build

```

## End-to-endtests

De Playwright-tests starten de frontendserver zelf. Installeer eenmalig de
Playwright-browsers als dat nodig is:

```sh
npx playwright install
```

Start voor de volledige end-to-endtests eerst de backend in **testmodus** in
een aparte terminal, vanuit de map van de backend:

```sh
npm run start:test
```

De backend moet in testmodus draaien omdat enkele tests gebruikmaken van
testdatabases en testgegevens. Gebruik hiervoor nooit een ontwikkel- of
productiedatabase. Meer uitleg over de backendtestmodus en de benodigde
backendconfiguratie staat in de README van het backendproject.

Voer daarna vanuit de frontendmap uit:

```sh
npm run test:e2e
```

De runner voert eerst de reguliere browser-tests uit en daarna de database-
afhankelijke tests serieel. Het Playwright HTML-rapport wordt na afloop
gegenereerd.
