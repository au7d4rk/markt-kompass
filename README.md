# Markt-Kompass

Markt-Kompass zeigt die aktuelle Marktlage auf einen Blick: welche Werte gerade interessant sind, welche Limit- und Stop-Orders dazu auf Bitpanda passen, und was zu tun ist, wenn du schon investiert bist.

Alle Kurse und Order-Marken sind in Euro.

## Was du siehst

- **Marktphase** mit Score, Richtung zur Vorwoche und den Zählern für Jetzt interessant, Beobachten und Meiden.
- **Anlage-Vorschlag** für einen Betrag: gestreut über mehrere Gruppen, konzentriert auf Signal-Konsens ▲, oder defensiv mit einer Gold-Tranche an der Nachkaufzone.
- **Karten** mit Kurs, Verlauf, Ampel, Signal-Konsens, Gesamtnote und einer Bitpanda-Order in Euro (Limit-Kauf, Stop oder Nachkaufzonen bei Bitcoin und Gold, Ziel 1).
- **Details & Rechner** mit Kurszielen, Signalen und einem Einsatzrechner (Stückzahl, Risiko bis zum Stop, mögliches Plus).
- **Ich bin schon drin**: lokale Notiz mit Kaufkurs. Daraus entsteht eine konkrete Handlung, zum Beispiel Stop nachziehen, Teilgewinn oder bei Bitcoin/Gold die nächste Nachkaufzone.

## Eigene Positionen

Der Schalter „Ich bin schon drin“, Kaufkurs, Betrag und Stückzahl liegen nur in diesem Browser (`localStorage`). Es wird nichts auf einen Server geschrieben. Im Tab **Meine Positionen (lokal)** kannst du eine JSON-Sicherung exportieren und später wieder importieren.

## Daten aktualisieren

Die Kurse stehen in [`public/data.json`](public/data.json). Neue Datei **unverändert** dorthin legen – gleiche Feldnamen, Kurse in Euro, ohne Depot- oder Privatdaten. Die App lädt sie mit:

```ts
fetch(import.meta.env.BASE_URL + "data.json")
```

Danach neu bauen.

## Lokal starten

```bash
npm ci
npm run dev
```

Die App liegt unter `/markt-kompass/` (Basis für GitHub Pages), also zum Beispiel `http://127.0.0.1:5173/markt-kompass/`.

```bash
npm run typecheck
npm run build
npm run preview
```

## Veröffentlichung

Bei jedem Push auf `main` führt GitHub Actions `npm ci` und `npm run build` aus und veröffentlicht `dist/` über GitHub Pages. In den Repository-Einstellungen muss Pages auf **GitHub Actions** stehen.
