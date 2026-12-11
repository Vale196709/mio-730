/* Regole fiscali: parametri per anno d'imposta. Fonti: istruzioni 730/2026, legge di bilancio 2025 e 2026. */
window.M730 = window.M730 || {};
M730.CATS = [
 {k:'san',n:'Spese sanitarie',cap:null,fr:129.11,exT:true,exR:true,cash:true,note:'Visite, farmaci, analisi, occhiali, dentista. Franchigia di 129,11 € sul totale annuo. Farmaci e prestazioni SSN valgono anche se pagati in contanti.'},
 {k:'vet',n:'Spese veterinarie',cap:550,fr:129.11,note:'Detraibili fino a 550 €, con franchigia di 129,11 €.'},
 {k:'mut',n:'Interessi mutuo prima casa',cap:4000,exR:true,mut:true,note:'Solo gli interessi passivi e gli oneri accessori, fino a 4.000 € (li trovi nella certificazione della banca).'},
 {k:'ist',n:'Istruzione (scuole)',cap:1000,per:true,note:"Dall'infanzia alle superiori: mensa, gite, contributi volontari. Fino a 1.000 € per studente: indica per chi."},
 {k:'uni',n:'Università',cap:null,note:'Statali per intero; per le non statali vale il limite del decreto ministeriale annuale (qui non applicato).'},
 {k:'nid',n:'Asilo nido',cap:632,per:true,note:'Fino a 632 € per figlio.'},
 {k:'spo',n:'Sport ragazzi 5-18 anni',cap:210,per:true,note:'Iscrizione a palestre, piscine, società sportive: fino a 210 € per ragazzo.'},
 {k:'ass',n:'Assicurazioni vita e infortuni',cap:530,note:'Premi per rischio morte o invalidità permanente, fino a 530 €.'},
 {k:'nau',n:'Assicurazione non autosufficienza',cap:1291.14,note:'Fino a 1.291,14 €.'},
 {k:'tra',n:'Abbonamenti trasporto pubblico',cap:250,note:'Fino a 250 € complessivi.'},
 {k:'fun',n:'Spese funebri',cap:1550,per:true,note:'Fino a 1.550 € per ogni decesso: indica il nome.'},
 {k:'aff',n:'Affitto studenti fuori sede',cap:2633,note:'Fino a 2.633 €.'},
 {k:'age',n:'Agenzia immobiliare (prima casa)',cap:1000,note:'Fino a 1.000 €.'},
 {k:'onl',n:'Donazioni ONLUS (26%)',cap:30000,perc:.26,note:'Erogazioni a ONLUS e per calamità: 26% fino a 30.000 €. Serve il pagamento tracciabile.'},
 {k:'par',n:'Donazioni partiti politici (26%)',cap:30000,min:30,perc:.26,note:'26% per importi da 30 a 30.000 €.'},
 {k:'ets',n:'Donazioni enti del Terzo settore (30%)',cap:30000,perc:.30,exR:true,note:'ETS e associazioni di promozione sociale: 30% fino a 30.000 €.'},
 {k:'odv',n:'Donazioni organizzazioni di volontariato (35%)',cap:30000,perc:.35,exR:true,note:'ODV: 35% fino a 30.000 €.'}
];
M730.C = Object.fromEntries(M730.CATS.map(c=>[c.k,c]));
M730.IRPEF = { 2025:[[28000,.23],[50000,.35],[Infinity,.43]], 2026:[[28000,.23],[50000,.33],[Infinity,.43]] };
/* Addizionali preimpostate per regione e comune.
   Lazio: 1,73% fino a 15.000, 3,33% oltre; se l'imponibile non supera 28.000 si applica 1,73% su tutto;
   detrazione di 60 € tra 28.000 e 35.000 (2025) o 30.000 (2026). Fonti: Regione Lazio, L.R. 20/2025.
   Roma: 0,9% con esenzione fino a 14.000 (delibera 186/2024); 2026 non ancora pubblicato dal MEF: si assume invariato. */
M730.ADD_PRESETS = {
  'lazio-roma': { nome:'Lazio, Roma',
    2025:{ reg:[[15000,1.73],['',3.33]], flatFino:28000, detr:[28000,35000,60], com:0.9, esenz:14000 },
    2026:{ reg:[[15000,1.73],['',3.33]], flatFino:28000, detr:[28000,30000,60], com:0.9, esenz:14000, nota:'Aliquota comunale di Roma per il 2026 non ancora pubblicata dal MEF: uso quella del 2025 (0,9%).' }
  }
};
/* Bonus casa: aliquota e limite di spesa per tipo e anno della spesa; rate annuali.
   2025-2026: 50% abitazione principale, 36% altre; 2027: 36% / 30% (legge di bilancio 2026). Mobili: 50%, 5.000 € (2025-2026). */
M730.EDIL = {
  ristr:{n:'Ristrutturazione',lim:96000,rate:10,perc:(a,pc)=>a<=2024?.5:a<=2026?(pc?.5:.36):(pc?.36:.30)},
  eco:{n:'Risparmio energetico (ecobonus)',lim:null,rate:10,perc:(a,pc)=>a<=2024?.65:a<=2026?(pc?.5:.36):(pc?.36:.30)},
  mob:{n:'Mobili ed elettrodomestici',lim:5000,rate:10,perc:()=>.5},
  barr:{n:'Barriere architettoniche',lim:null,rate:5,perc:()=>.75},
  sism:{n:'Sismabonus',lim:96000,rate:10,perc:(a,pc)=>a<=2024?.5:a<=2026?(pc?.5:.36):(pc?.36:.30)},
  sup:{n:'Superbonus',lim:null,rate:4,perc:(a)=>a<=2023?.9:a<=2024?.7:.65},
  altro:{n:'Altro intervento',lim:null,rate:10,perc:()=>.5}
};
/* Documenti da conservare per categoria (istruzioni 730, circolari AdE). Servono per il controllo formale (art. 36-ter DPR 600/73). */
M730.REQ = {
  san:'Fattura o scontrino "parlante" con il codice fiscale di chi detrae o del familiare a carico; per i farmaci natura, qualità e quantità (codice AIC). Prova del pagamento tracciabile per le prestazioni private.',
  vet:'Fattura del veterinario o scontrino parlante; l\'animale deve essere detenuto per compagnia o pratica sportiva.',
  mut:'Contratto di mutuo, atto di acquisto, certificazione annuale degli interessi della banca; residenza nell\'immobile entro 12 mesi dall\'acquisto.',
  ist:'Ricevuta, fattura o bollettino intestato alla scuola con la causale (mensa, gita, contributo) e i dati dello studente.',
  uni:'Ricevuta del pagamento delle tasse universitarie, intestata allo studente.',
  nid:'Fattura o ricevuta dell\'asilo nido con i dati del bambino.',
  spo:'Ricevuta della società o associazione sportiva con denominazione, sede, codice fiscale, causale, nome del ragazzo (5-18 anni), importo e dati di chi paga.',
  ass:'Contratto della polizza e quietanza di pagamento del premio, oppure attestazione della compagnia.',
  nau:'Contratto della polizza e attestazione della compagnia con la quota detraibile.',
  tra:'Abbonamento nominativo con la durata e la ricevuta di pagamento.',
  fun:'Fattura dell\'impresa funebre intestata a chi detrae.',
  aff:'Contratto di locazione registrato e ricevute dei canoni; università ad almeno 100 km (50 per le zone montane) e in un\'altra provincia.',
  age:'Fattura dell\'agenzia immobiliare e atto di acquisto dell\'abitazione principale.',
  onl:'Ricevuta dell\'ente con il suo codice fiscale; pagamento tracciabile (bonifico, carta).',
  par:'Ricevuta del partito; pagamento con bonifico o carta.',
  ets:'Ricevuta dell\'ente del Terzo settore con il suo codice fiscale; pagamento tracciabile.',
  odv:'Ricevuta dell\'organizzazione di volontariato con il suo codice fiscale; pagamento tracciabile.',
  edil:'Bonifico "parlante" per detrazioni fiscali, fatture, titolo edilizio o autocertificazione, dati catastali; per l\'ecobonus anche la comunicazione all\'ENEA entro 90 giorni.'
};
/* Collocazione nel modello 730 (righi del quadro E; codici dei righi E8-E10). */
M730.RIGO = {
  san:{r:'E1',col:'col. 2',d:'Spese sanitarie'}, vet:{r:'E8-E10',cod:29,d:'Spese veterinarie'}, mut:{r:'E7',d:'Interessi mutui abitazione principale'},
  ist:{r:'E8-E10',cod:12,d:'Spese di istruzione'}, uni:{r:'E8-E10',cod:13,d:'Spese universitarie'}, nid:{r:'E8-E10',cod:33,d:'Asili nido'},
  spo:{r:'E8-E10',cod:16,d:'Attività sportive ragazzi'}, ass:{r:'E8-E10',cod:36,d:'Assicurazioni vita e infortuni'}, nau:{r:'E8-E10',cod:39,d:'Assicurazioni non autosufficienza'},
  tra:{r:'E8-E10',cod:40,d:'Abbonamenti trasporto pubblico'}, fun:{r:'E8-E10',cod:14,d:'Spese funebri'}, aff:{r:'E8-E10',cod:18,d:'Canoni studenti fuori sede'},
  age:{r:'E8-E10',cod:17,d:'Intermediazione immobiliare'}, onl:{r:'E8-E10',cod:61,d:'Erogazioni ONLUS (26%)'}, par:{r:'E8-E10',cod:62,d:'Erogazioni partiti politici'},
  ets:{r:'E8-E10',cod:71,d:'Erogazioni ONLUS, APS, ETS (30%)'}, odv:{r:'E8-E10',cod:76,d:'Erogazioni OdV ed ETS (35%)'}
};
M730.FAMCOD = {coniuge:'C', figlio:'F', altro:'G'};
