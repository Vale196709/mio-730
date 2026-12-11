# Il mio 730

App web personale per preparare il modello 730: archivio dei documenti (CU, ricevute, certificazioni), lettura automatica dei dati con Claude, stima di detrazioni e rimborso, confronto con il 730 precompilato. L'invio resta manuale sul portale dell'Agenzia delle Entrate.

L'app è pubblicata come artifact privato su claude.ai: i dati (spese, profilo, documenti) restano nell'archivio privato dell'artifact, **non** in questo repository.

## Struttura

- `app/index.html`, `app/css/app.css`: pagina e stile
- `app/js/rules.js`: parametri fiscali per anno (categorie, massimali, aliquote IRPEF)
- `app/js/engine.js`: motore di calcolo, funzioni pure senza DOM
- `app/js/store.js`: archivio (database dell'artifact, oppure localStorage)
- `app/js/docs.js`: caricamento documenti, estrazione testo dai PDF (pdf.js), lettura con Claude
- `app/js/app.js`: interfaccia
- `app/js/vendor/`: pdf.js 3.11.174 (Apache-2.0), jsPDF 2.5.2 e jspdf-autotable 3.8.4 (MIT) per il facsimile in PDF
- `tests/engine.test.js`: test del motore (`node tests/engine.test.js`)

## Regole implementate (anni d'imposta 2025 e 2026)

Detrazioni al 19% con franchigia (129,11 €), massimali per categoria e per persona, tracciabilità dei pagamenti, tetto alle detrazioni oltre 75.000 €, riduzione tra 120.000 e 240.000 €, taglio di 440 € oltre 200.000 € (2026), capienza IRPEF (23/35/43 nel 2025, 23/33/43 nel 2026) al netto della detrazione da lavoro dipendente.

Liquidazione completa: familiari a carico (art. 12 TUIR, regole dal 2025), addizionali regionali a scaglioni e comunali con esenzione, acconti IRPEF (100% oltre 51,65 €, 40/60 oltre 257,52 €) e comunale (30%), risultato finale a credito o a debito.

Inoltre: donazioni al 26/30/35%, bonus casa a rate (ristrutturazione, ecobonus, mobili, barriere, sismabonus, superbonus), trattamento integrativo con conguaglio sul punto 391 della CU, cedolare secca con acconto.

Controllo fiscale: per ogni spesa verifica documento, prova del pagamento, tracciabilità, beneficiario a carico, età per lo sport, doppioni e differenze dal precompilato; punteggio di copertura documentale, data di conservazione (31/12 del quinto anno dopo la presentazione), registro delle modifiche per voce, fascicolo HTML e CSV per CAF o controllo formale (art. 36-ter).

Facsimile del modello 730 per quadri e righi (frontespizio, familiari, quadri B, C, E con codici E8-E10, prospetto di liquidazione), marcato come bozza non ufficiale, da ricopiare nella precompilata o portare al CAF (`app/js/modello.js`).

Prossimi passi: crediti d'imposta, eccedenze della dichiarazione precedente, 730 congiunto.
