/* Pagina "Turni e risultati": disegna le tabelle a partire dai dati in assets/dati/turni.js */
(function () {
  "use strict";
  // Lingua della pagina: i testi fissi si scelgono con T(italiano, inglese); i dati con L(oggetto, campo),
  // che usa il campo "<nome>_en" se esiste e la pagina e' in inglese.
  var EN = document.documentElement.lang === "en";
  function T(it, en) { return EN ? en : it; }
  function L(o, k) { return EN && o[k + "_en"] ? o[k + "_en"] : o[k]; }
  function turnoN(n) { return EN ? "round " + n : n + "° turno"; }

  function el(tag, attributi, figli) {
    var nodo = document.createElement(tag);
    Object.keys(attributi || {}).forEach(function (k) {
      if (k === "testo") nodo.textContent = attributi[k];
      else nodo.setAttribute(k, attributi[k]);
    });
    (figli || []).forEach(function (f) { if (f) nodo.appendChild(f); });
    return nodo;
  }

  function giocatore(nome, elo, vince) {
    var td = el("td", vince ? { class: "vince" } : {});
    td.appendChild(document.createTextNode(nome));
    if (elo) td.appendChild(el("span", { class: "elo", testo: String(elo) }));
    return td;
  }

  // Diciture come su Vesus. Chi non ha un avversario nel turno: la dicitura prende il posto del Nero, i punti stanno nel risultato
  function senzaAvversario(a) {
    return a.senza === "bye" ? "Bye" : T("Non abbinato", "Not paired");
  }

  function collegamento(a, testo) {
    return el("a", { class: "apri", href: "partite.html?p=" + encodeURIComponent(a.partita), testo: testo });
  }

  function risultato(a) {
    // Forfeit: la F accanto ai punti, 1F-0F
    var td = el("td", { class: "ris", testo: a.forfait ? a.risultato.replace("-", "F-") + "F" : a.risultato || "–" });
    // Sul cellulare la colonna "Partita" non c'e': il collegamento sta qui sotto
    if (a.partita) td.appendChild(el("span", { class: "guarda" }, [collegamento(a, T("Guarda", "Watch"))]));
    return td;
  }

  function tabellaOpen(open) {
    var corpo = el("tbody");
    // La colonna "Partita" compare solo se nell'open c'e' almeno una partita da guardare
    var conPartite = open.accoppiamenti.some(function (a) { return a.partita; });
    open.accoppiamenti.forEach(function (a) {
      var azione = el("td", { class: "col-partita" });
      if (a.partita) {
        azione.appendChild(collegamento(a, T("Guarda la partita", "Watch the game")));
      }
      corpo.appendChild(el("tr", {}, [
        el("td", { class: "num", testo: a.scacchiera ? String(a.scacchiera) : "–" }),
        giocatore(a.bianco, a.eloB, a.risultato === "1-0"),
        risultato(a),
        a.senza ? el("td", { class: "senza", testo: senzaAvversario(a) }) : giocatore(a.nero, a.eloN, a.risultato === "0-1"),
        conPartite ? azione : null
      ]));
    });
    var testa = el("thead", {}, [el("tr", {}, [
      el("th", { scope: "col", testo: T("Sc.", "Bd.") }),
      el("th", { scope: "col", testo: T("Bianco", "White") }),
      el("th", { scope: "col", testo: T("Risultato", "Result") }),
      el("th", { scope: "col", testo: T("Nero", "Black") }),
      conPartite ? el("th", { scope: "col", class: "col-partita", testo: T("Partita", "Game") }) : null
    ])]);
    return el("div", { class: "torneo-open" }, [
      el("h3", { testo: open.nome }),
      el("table", { class: "accoppiamenti" }, [testa, corpo])
    ]);
  }

  function disegnaTurno(contenitore, turno) {
    contenitore.textContent = "";
    if (!turno.open.length) {
      contenitore.appendChild(el("p", { class: "in-attesa", testo: T("Gli accoppiamenti del " + turno.numero + "° turno saranno pubblicati qui appena disponibili. Inizio: " + turno.quando + ".", "The pairings for round " + turno.numero + " will be published here as soon as they are available. Start: " + L(turno, "quando") + ".") }));
      return;
    }
    turno.open.forEach(function (o) { contenitore.appendChild(tabellaOpen(o)); });
  }

  // Turni del Carnival
  var scelta = document.getElementById("scelta-turno");
  var zona = document.getElementById("turno");
  var turni = window.TURNI_CARNIVAL || [];
  function seleziona(i) {
    Array.prototype.forEach.call(scelta.children, function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    disegnaTurno(zona, turni[i]);
  }
  turni.forEach(function (t, i) {
    var b = el("button", { type: "button", "aria-pressed": "false" });
    b.appendChild(document.createTextNode(T(t.numero + "° turno", "Round " + t.numero)));
    b.appendChild(el("small", { testo: L(t, "quando") }));
    b.addEventListener("click", function () { seleziona(i); });
    scelta.appendChild(b);
  });
  // All'apertura si vede l'ultimo turno che ha gli accoppiamenti
  var ultimo = 0;
  turni.forEach(function (t, i) { if (t.open.length) ultimo = i; });
  if (turni.length) seleziona(ultimo);

  // Esempio dal 13° Torneo
  var es = window.TURNO_ESEMPIO;
  if (es) {
    document.getElementById("esempio-titolo").textContent = L(es, "evento") + ", " + turnoN(es.numero) + " (" + L(es, "quando") + ")";
    disegnaTurno(document.getElementById("esempio"), es);
  }
})();
