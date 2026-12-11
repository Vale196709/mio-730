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
