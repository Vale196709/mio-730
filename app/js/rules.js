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
 {k:'age',n:'Agenzia immobiliare (prima casa)',cap:1000,note:'Fino a 1.000 €.'}
];
M730.C = Object.fromEntries(M730.CATS.map(c=>[c.k,c]));
M730.IRPEF = { 2025:[[28000,.23],[50000,.35],[Infinity,.43]], 2026:[[28000,.23],[50000,.33],[Infinity,.43]] };
