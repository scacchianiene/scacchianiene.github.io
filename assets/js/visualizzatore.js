/* Visualizzatore delle partite.
   Non calcola le mosse: legge le posizioni già preparate in assets/dati/partite.js,
   quindi funziona anche aprendo la pagina con un doppio clic, senza server. */
(function () {
  "use strict";
  // Lingua della pagina: i testi fissi si scelgono con T(italiano, inglese); i dati con L(oggetto, campo),
  // che usa il campo "<nome>_en" se esiste e la pagina e' in inglese.
  var EN = document.documentElement.lang === "en";
  function T(it, en) { return EN ? en : it; }
  function L(o, k) { return EN && o[k + "_en"] ? o[k + "_en"] : o[k]; }
  // Turno 0: partita dimostrativa, fuori dai turni del torneo (nessuna scritta di turno)
  function turnoN(n) { return !n ? "" : EN ? "round " + n : n + "° turno"; }
  // In inglese le iniziali dei pezzi cambiano: C A T D R diventano N B R Q K.
  var PEZZI_EN = { C: "N", A: "B", T: "R", D: "Q", R: "K" };
  function mossa(m) { return EN ? m.replace(/[CATDR]/g, function (c) { return PEZZI_EN[c]; }) : m; }

  var partite = window.PARTITE || [];
  // Partite famose (assets/dati/partite-famose.js, solo nella pagina Partite): se ne aggiunge una come
  // dimostrativa (turno 0), quella del giorno. Cambia da sola ogni 2 giorni, all'ora PARTITE_FAMOSE_ORA (ora di Roma).
  // Con ?p=... si apre quella indicata, cosi' i collegamenti gia' condivisi restano validi.
  (function () {
    var famose = window.PARTITE_FAMOSE || [];
    if (!famose.length) return;
    var oggi, ora = "23:59";
    try { oggi = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      ora = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date()); }
    catch (e) { oggi = new Date().toISOString().slice(0, 10); }
    var giorni = Math.round((Date.parse(oggi) - Date.parse(window.PARTITE_FAMOSE_DAL)) / 86400000) || 0;
    if (ora < (window.PARTITE_FAMOSE_ORA || "00:00")) giorni -= 1;   // prima di quell'ora vale ancora il giorno prima
    var indice = Math.floor(Math.max(0, giorni) / 2) % famose.length;
    var chiesta = new URLSearchParams(window.location.search).get("p");
    var p = famose.filter(function (f) { return f.id === chiesta; })[0] || famose[indice];
    if (EN && p.nero_en) p.nero = p.nero_en;
    partite = partite.concat([p]);
  })();
  var pezzi = window.PEZZI || {};
  var corrente = null;      // partita aperta
  var passo = 0;            // 0 = posizione iniziale, n = dopo la n-esima semimossa
  var ruotata = false;
  // Variante provata dal visitatore: parte dopo "base" semimosse; uci = mosse, k = quante sono sulla scacchiera.
  var variante = null;
  var scelta = null;        // casa del pezzo toccato

  var elScacchiera = document.getElementById("scacchiera");
  var elMosse = document.getElementById("mosse");
  var elLista = document.getElementById("lista");
  var elCerca = document.getElementById("cerca");
  var elScelta = document.getElementById("scelta-turno");
  // Partita dimostrativa (turno 0): si vede solo finche' non c'e' nessuna partita del torneo, con la sua frase in cima.
  var delTorneo = partite.filter(function (p) { return p.turno; });
  if (delTorneo.length) {
    var richiestaDemo = new URLSearchParams(window.location.search).get("p");
    partite = partite.filter(function (p) { return p.turno || p.id === richiestaDemo; });
  } else if (partite.length && document.getElementById("frase-attesa")) {
    document.getElementById("frase-attesa").hidden = false;
    document.getElementById("frase-partite").hidden = true;
  }
  // Pagina "Le partite piu' belle": al posto dell'elenco c'e' una galleria con le sole partite scelte,
  // elencate per id in assets/dati/partite-belle.js.
  var elGalleria = document.getElementById("galleria");
  var belle = {};
  if (elGalleria) {
    partite = (window.PARTITE_BELLE || []).map(function (b) {
      belle[b.id] = b;
      return partite.filter(function (p) { return p.id === b.id; })[0];
    }).filter(Boolean);
  }
  var turnoScelto = null;   // turno mostrato nell'elenco
  // Turni del torneo: almeno 5 (il Carnival), di piu' se i dati ne contengono altri.
  var numTurni = partite.reduce(function (m, p) { return Math.max(m, parseInt(p.turno, 10) || 0); }, window.NUM_TURNI || 5);
  function delTurno(n) { return partite.filter(function (p) { return String(p.turno) === String(n); }); }

  function el(tag, attributi) {
    var n = document.createElement(tag);
    Object.keys(attributi || {}).forEach(function (k) {
      if (k === "testo") n.textContent = attributi[k]; else n.setAttribute(k, attributi[k]);
    });
    return n;
  }

  /* ---- Partita incompleta: scritta sopra la scacchiera e nell'elenco ---- */
  var elIncompleta = el("p", { class: "incompleta", hidden: "" });
  var elSopra = document.getElementById("giocatore-sopra");
  elSopra.parentNode.insertBefore(elIncompleta, elSopra);
  function scriviIncompleta(p) {
    elIncompleta.hidden = !p.incompleta;
    elIncompleta.textContent = "";
    if (!p.incompleta) return;
    var n = Math.ceil(p.mosse.length / 2);
    elIncompleta.appendChild(el("strong", { testo: T("Partita incompleta", "Incomplete game") }));
    elIncompleta.appendChild(document.createTextNode(T(", leggibile fino alla mossa ", ", readable up to move ") + n));
  }
  function cosa(p) { return [p.open, turnoN(p.turno), p.risultato, p.incompleta ? T("partita incompleta", "incomplete game") : ""].filter(Boolean).join(", "); }

  /* ---- Scacchiera ---- */
  function leggiFen(fen) {
    var case_ = {};
    fen.split("/").forEach(function (riga, r) {
      var c = 0;
      riga.split("").forEach(function (ch) {
        if (/\d/.test(ch)) { c += parseInt(ch, 10); }
        else { case_["abcdefgh"[c] + (8 - r)] = ch; c += 1; }
      });
    });
    return case_;
  }

  function disegnaScacchiera() {
    var posizione, da = passo > 0 ? corrente.da[passo - 1] : null, a = passo > 0 ? corrente.a[passo - 1] : null;
    var pos = posizioneVista();
    if (variante && variante.k) {
      posizione = {};
      pos.b.forEach(function (p, i) { if (p) posizione[Motore.nome(i)] = p; });
      da = variante.uci[variante.k - 1].slice(0, 2); a = variante.uci[variante.k - 1].slice(2, 4);
    } else posizione = leggiFen(corrente.fens[passo]);
    scelta = null; chiudiPromozione();
    var colonne = "abcdefgh".split("");
    var righe = [8, 7, 6, 5, 4, 3, 2, 1];
    if (ruotata) { colonne.reverse(); righe.reverse(); }
    elScacchiera.textContent = "";
    righe.forEach(function (r, ir) {
      colonne.forEach(function (c, ic) {
        var nome = c + r;
        var scura = ("abcdefgh".indexOf(c) + r) % 2 === 1;
        var casa = el("div", { class: "casa " + (scura ? "scura" : "chiara") + (nome === da || nome === a ? " ultima" : ""), "data-casa": nome });
        if (pos && posizione[nome] && (posizione[nome] < "a") === (pos.t === "w")) casa.classList.add("muove");
        if (ic === 0) casa.appendChild(el("span", { class: "coord riga", testo: String(r) }));
        if (ir === 7) casa.appendChild(el("span", { class: "coord colonna", testo: c }));
        var p = posizione[nome];
        if (p && pezzi[p]) {
          casa.setAttribute("data-pezzo", p);
          casa.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 45 45" aria-hidden="true">' + pezzi[p] + "</svg>");
        }
        elScacchiera.appendChild(casa);
      });
    });
    elScacchiera.setAttribute("aria-label", descriviPosizione());
    animaMossa(disegnata, posizione);
    disegnata = posizione;
  }

  /* Movimento fluido: la scacchiera e' gia' nella posizione nuova; i pezzi che hanno cambiato casa partono
     da quella vecchia e scorrono fino alla nuova. Vale avanti, indietro, per arrocco, presa e promozione.
     Nei salti di piu' mosse (inizio, fine, clic su una mossa lontana) la posizione cambia subito. */
  var disegnata = null;      // posizione che era sulla scacchiera: { casa: pezzo }
  var gia = null;            // casa del pezzo appena lasciato con il mouse: e' gia' arrivato, non si muove
  var DURATA = 260;          // millesimi di secondo
  function animaMossa(prima, dopo) {
    var posato = gia; gia = null;
    if (!prima || !elScacchiera.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var partite_ = Object.keys(prima).filter(function (c) { return dopo[c] !== prima[c]; });
    var arrivi = Object.keys(dopo).filter(function (c) { return prima[c] !== dopo[c]; });
    if (!arrivi.length || arrivi.length > 2 || partite_.length > 2) return;
    function chiaro(p) { return p < "a"; }
    var coppie = [];
    // Prima lo stesso pezzo, poi lo stesso colore (pedone che promuove, o promozione annullata tornando indietro)
    [function (x, y) { return x === y; }, function (x, y) { return chiaro(x) === chiaro(y) && /p/i.test(x + y); }].forEach(function (uguali) {
      arrivi.slice().forEach(function (a) {
        var da = partite_.filter(function (d) { return uguali(prima[d], dopo[a]); })[0];
        if (!da) return;
        coppie.push([da, a]);
        partite_.splice(partite_.indexOf(da), 1); arrivi.splice(arrivi.indexOf(a), 1);
      });
    });
    coppie.forEach(function (m) {
      if (m[1] === posato) return;
      var da = casaDi(m[0]), a = casaDi(m[1]), svg = a.querySelector("svg");
      // Il pezzo preso resta visibile finche' quello che lo prende non arriva
      var preso = prima[m[1]];
      if (preso && chiaro(preso) !== chiaro(dopo[m[1]])) {
        a.insertAdjacentHTML("beforeend", '<svg class="preso" viewBox="0 0 45 45" aria-hidden="true">' + pezzi[preso] + "</svg>");
        var fantasma = a.lastChild;
        fantasma.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: DURATA, fill: "forwards" }).onfinish = function () { fantasma.remove(); };
      }
      svg.style.zIndex = 4;
      svg.animate([{ transform: "translate(" + (da.offsetLeft - a.offsetLeft) + "px," + (da.offsetTop - a.offsetTop) + "px)" }, { transform: "none" }],
        { duration: DURATA, easing: "cubic-bezier(0.25, 0.1, 0.25, 1)" }).onfinish = function () { svg.style.zIndex = ""; };
    });
  }

  function descriviPosizione() {
    if (variante && variante.k) return T("Variante, posizione dopo ", "Variation, position after ") + sanVariante().slice(-1)[0].testo;
    if (passo === 0) return T("Posizione iniziale", "Starting position");
    var n = Math.ceil(passo / 2);
    return T("Posizione dopo ", "Position after ") + n + (passo % 2 === 1 ? ". " : "... ") + mossa(corrente.mosse[passo - 1]);
  }

  /* ---- Elenco delle mosse ---- */
  function disegnaMosse() {
    elMosse.textContent = "";
    var coppia = null;
    corrente.mosse.forEach(function (m, i) {
      if (i % 2 === 0) {
        coppia = el("span", { class: "coppia" });
        coppia.appendChild(el("span", { class: "n", testo: (i / 2 + 1) + "." }));
        elMosse.appendChild(coppia);
        elMosse.appendChild(document.createTextNode(" "));
      }
      var b = el("button", { type: "button", testo: mossa(m) });
      b.addEventListener("click", function () { vai(i + 1); });
      coppia.appendChild(b);
    });
  }

  // Sul telefono le mosse stanno su una riga che scorre: porta al centro quella corrente.
  function centra(riga, b) {
    riga.scrollLeft = b ? b.offsetLeft - riga.offsetLeft - (riga.clientWidth - b.offsetWidth) / 2 : 0;
  }

  function segnaMossa() {
    centra(elMosse, elMosse.querySelectorAll("button")[passo - 1]);
    var bottoni = elMosse.querySelectorAll("button");
    Array.prototype.forEach.call(bottoni, function (b, i) {
      if (i === passo - 1) {
        b.setAttribute("aria-current", "true");
        var alto = b.offsetTop - elMosse.offsetTop;
        if (alto < elMosse.scrollTop || alto > elMosse.scrollTop + elMosse.clientHeight - 40) elMosse.scrollTop = alto - 60;
      } else b.removeAttribute("aria-current");
    });
  }

  function vai(n) {
    if (!corrente) return;
    variante = null;
    passo = Math.max(0, Math.min(corrente.mosse.length, n));
    aggiorna();
  }
  function aggiorna() {
    disegnaScacchiera();
    segnaMossa();
    scriviVariante();
    if (motoreAcceso()) mostraAlMotore();
    scriviMotore();
  }
  function avanti() { if (!variante) vai(passo + 1); else if (variante.k < variante.uci.length) { variante.k++; aggiorna(); } }
  function indietro() { if (!variante || !variante.k) vai(passo - 1); else { variante.k--; aggiorna(); } }
  function allaFine() { if (variante) { variante.k = variante.uci.length; aggiorna(); } else vai(corrente.mosse.length); }

  /* ---- Varianti: mosse provate sulla scacchiera o scelte fra quelle del motore ---- */
  function provabile() { return !!(window.Motore && corrente && corrente.mosse.length); }
  function mosseVista() { return variante ? variante.uci.slice(0, variante.k) : []; }
  function posizioneVista() { return provabile() ? mosseVista().reduce(Motore.gioca, Motore.posizione(corrente, passo)) : null; }
  function mostraAlMotore() { Motore.mostra(corrente, passo, mosseVista()); }
  // Lettere dei pezzi nella lingua della pagina, a partire dalla notazione internazionale
  function lettere(san) { return EN ? san : san.replace(/[KQRBN]/g, function (c) { return { K: "R", Q: "D", R: "T", B: "A", N: "C" }[c]; }); }
  // Mosse numerate: [{uci, testo}], partendo da una posizione dopo "mezze" semimosse
  function numera(pos, mezze, uci) {
    return uci.map(function (u, i) {
      var m = mezze + i, n = m % 2 === 0 ? (m / 2 + 1) + ". " : i === 0 ? (m + 1) / 2 + "... " : "";
      var t = n + lettere(Motore.san(pos, u)); pos = Motore.gioca(pos, u);
      return { uci: u, testo: t };
    });
  }
  function sanVariante() { return numera(Motore.posizione(corrente, passo), passo, mosseVista()); }

  // Aggiunge una o piu' mosse a quello che si vede e ne mostra le prime "quante".
  function prova(uci, quante) {
    if (!variante && uci.length === 1 && Motore.giocata(corrente, passo) === uci[0]) { vai(passo + 1); return; }
    var prima = mosseVista();
    if (uci.length === 1 && variante && variante.uci[variante.k] === uci[0]) { avanti(); return; }
    variante = { uci: prima.concat(uci), k: prima.length + quante };
    aggiorna();
  }

  function scriviVariante() {
    var box = document.getElementById("variante");
    if (!box) return;
    box.hidden = document.getElementById("torna-sopra").hidden = !variante;
    if (!variante) return;
    var dove = document.getElementById("variante-mosse");
    dove.textContent = "";
    numera(Motore.posizione(corrente, passo), passo, variante.uci).forEach(function (m, i) {
      var b = el("button", { type: "button", testo: m.testo });
      if (i === variante.k - 1) b.setAttribute("aria-current", "true");
      b.addEventListener("click", function () { variante.k = i + 1; aggiorna(); });
      dove.appendChild(b);
    });
    centra(dove, dove.querySelectorAll("button")[variante.k - 1]);
  }

  /* ---- Muovere i pezzi: tocco sul pezzo e poi sulla casa, oppure trascinamento con il mouse ---- */
  function casaDi(nome) { return elScacchiera.querySelector('[data-casa="' + nome + '"]'); }
  function scegli(nome) {
    Array.prototype.forEach.call(elScacchiera.querySelectorAll(".scelta, .meta"), function (c) { c.classList.remove("scelta", "meta"); });
    scelta = null;
    var pos = nome && posizioneVista();
    if (!pos || !casaDi(nome).classList.contains("muove")) return;
    scelta = nome;
    casaDi(nome).classList.add("scelta");
    Motore.mosseDa(pos, nome).forEach(function (t) { casaDi(t).classList.add("meta"); });
  }
  function muovi(da, a) {
    var pos = posizioneVista(), chiaro = pos.t === "w";
    if (Motore.mosseDa(pos, da).indexOf(a) < 0) return false;
    var pedone = casaDi(da).getAttribute("data-pezzo") === (chiaro ? "P" : "p");
    if (pedone && /[18]/.test(a[1])) { chiediPromozione(chiaro, function (x) { prova([da + a + x], 1); }); return true; }
    prova([da + a], 1);
    return true;
  }
  function chiudiPromozione() { var v = document.getElementById("promozione"); if (v) v.remove(); }
  function chiediPromozione(chiaro, fatto) {
    chiudiPromozione();
    var box = el("div", { id: "promozione", class: "promozione", role: "group", "aria-label": T("Promozione: scegli il pezzo", "Promotion: choose a piece") });
    var nomi = { q: T("Donna", "Queen"), r: T("Torre", "Rook"), b: T("Alfiere", "Bishop"), n: T("Cavallo", "Knight") };
    Object.keys(nomi).forEach(function (x) {
      var b = el("button", { type: "button", "aria-label": nomi[x] });
      b.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 45 45" aria-hidden="true">' + pezzi[chiaro ? x.toUpperCase() : x] + "</svg>");
      b.addEventListener("click", function () { chiudiPromozione(); fatto(x); });
      box.appendChild(b);
    });
    elScacchiera.parentNode.appendChild(box);
    box.firstChild.focus();
  }

  var trascino = null, appenaScelta = false;
  elScacchiera.addEventListener("pointerdown", function (e) {
    var c = e.target.closest(".casa");
    appenaScelta = false;
    if (!c || e.pointerType !== "mouse" || e.button !== 0 || !provabile() || !c.classList.contains("muove")) return;
    e.preventDefault();
    if (scelta !== c.dataset.casa) { scegli(c.dataset.casa); appenaScelta = true; }
    trascino = { da: c.dataset.casa, svg: c.querySelector("svg"), x: e.clientX, y: e.clientY };
  });
  document.addEventListener("pointermove", function (e) {
    if (!trascino) return;
    trascino.svg.style.transform = "translate(" + (e.clientX - trascino.x) + "px," + (e.clientY - trascino.y) + "px)";
    trascino.svg.style.zIndex = 5; trascino.svg.style.pointerEvents = "none";
    trascino.svg.parentNode.style.zIndex = 5;
  });
  document.addEventListener("pointerup", function (e) {
    if (!trascino) return;
    var t = trascino; trascino = null;
    var sotto = document.elementFromPoint(e.clientX, e.clientY), c = sotto && sotto.closest("#scacchiera .casa");
    t.svg.removeAttribute("style"); t.svg.parentNode.style.zIndex = "";
    if (c && c.dataset.casa !== t.da) {
      gia = c.dataset.casa;
      if (muovi(t.da, c.dataset.casa)) appenaScelta = false; else gia = null;
    }
  });
  document.addEventListener("pointercancel", function () { if (trascino) { trascino = null; aggiorna(); } });
  elScacchiera.addEventListener("click", function (e) {
    var c = e.target.closest(".casa");
    if (!c || !provabile()) return;
    var n = c.dataset.casa;
    if (appenaScelta) { appenaScelta = false; return; }
    if (scelta && scelta !== n && muovi(scelta, n)) return;
    scegli(scelta === n ? null : n);
  });

  /* ---- Intestazione e giocatori ---- */
  function scriviGiocatori() {
    var sopra = ruotata ? "bianco" : "nero";
    var sotto = ruotata ? "nero" : "bianco";
    function riga(id, chi) {
      var box = document.getElementById(id);
      box.textContent = "";
      box.appendChild(el("span", { testo: (chi === "bianco" ? T("Bianco: ", "White: ") : T("Nero: ", "Black: ")) + corrente[chi] }));
      var elo = chi === "bianco" ? corrente.eloB : corrente.eloN;
      if (elo) box.appendChild(el("span", { class: "elo", testo: String(elo) }));
    }
    riga("giocatore-sopra", sopra);
    riga("giocatore-sotto", sotto);
  }

  function apri(p) {
    corrente = p; passo = 0; disegnata = null;   // partita nuova: nessuna animazione
    document.getElementById("titolo-partita").textContent = p.bianco + " – " + p.nero;
    document.getElementById("dove").textContent = [L(p, "evento"), p.open, turnoN(p.turno), p.data].filter(Boolean).join(", ");
    document.getElementById("risultato").textContent = p.risultato;
    var scarica = document.getElementById("scarica");
    scarica.href = "data:application/x-chess-pgn;charset=utf-8," + encodeURIComponent(p.pgn);
    scarica.setAttribute("download", p.id + ".pgn");
    scriviIncompleta(p);
    scriviGiocatori();
    disegnaMosse();
    vai(0);
    Array.prototype.forEach.call((elGalleria || elLista).querySelectorAll("button"), function (b) {
      if (b.dataset.id === p.id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
  }

  /* ---- Galleria delle partite piu' belle ---- */
  // Piccola scacchiera disegnata in un solo SVG: posizione finale, o quella dopo la semimossa "mossa" se indicata.
  function diagramma(fen) {
    var pos = leggiFen(fen), s = "";
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) {
      s += '<rect x="' + c * 45 + '" y="' + r * 45 + '" width="45" height="45" class="' + ((r + c) % 2 ? "scura" : "chiara") + '"/>';
      var p = pos["abcdefgh"[c] + (8 - r)];
      if (p) s += '<g transform="translate(' + c * 45 + " " + r * 45 + ')">' + pezzi[p] + "</g>";
    }
    return '<svg viewBox="0 0 360 360" aria-hidden="true">' + s + "</svg>";
  }

  function disegnaGalleria() {
    partite.forEach(function (p) {
      var scelta = belle[p.id];
      var b = el("button", { type: "button", "data-id": p.id, class: "carta" + (scelta.premiata ? " premiata" : "") });
      b.insertAdjacentHTML("beforeend", diagramma(p.fens[scelta.mossa || p.fens.length - 1]));
      if (scelta.premiata) b.appendChild(el("span", { class: "premio", testo: T("Partita più bella", "Best game") }));
      b.appendChild(el("span", { class: "chi", testo: p.bianco + " – " + p.nero }));
      b.appendChild(el("span", { class: "cosa", testo: cosa(p) }));
      if (L(scelta, "nota")) b.appendChild(el("span", { class: "nota", testo: L(scelta, "nota") }));
      b.addEventListener("click", function () {
        apri(p);
        document.getElementById("visore").scrollIntoView();
      });
      var li = el("li"); li.appendChild(b); elGalleria.appendChild(li);
    });
  }

  /* ---- Motore: valutazione, seguito consigliato, andamento della partita ---- */
  var elAccendi = document.getElementById("accendi-motore");
  function motoreAcceso() { return !!(window.Motore && elAccendi && Motore.acceso()); }
  function ricorda(v) { try { if (v === undefined) return localStorage.getItem("motore"); localStorage.setItem("motore", v); } catch (e) { return null; } }

  // Probabilita' di vittoria del Bianco da 0 a 100, piu' leggibile dei centesimi di pedone.
  function percento(r) {
    if (r.matto !== null) return r.vince > 0 ? 100 : 0;
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * r.cp)) - 1);
  }
  function voto(r) {
    if (r.matto !== null) return r.matto === 0 ? T("Scacco matto", "Checkmate") : T("Matto in ", "Mate in ") + r.matto;
    var n = (r.cp / 100).toFixed(1);
    if (Math.abs(r.cp) < 5) n = "0.0"; else if (r.cp > 0) n = "+" + n; else n = n.replace("-", "\u2212");
    return EN ? n : n.replace(".", ",");
  }
  function parole(r) {
    var chiaro = r.matto !== null ? r.vince > 0 : r.cp > 0, forza = r.matto !== null ? 9999 : Math.abs(r.cp);
    if (r.matto === 0) return chiaro ? T("Ha vinto il Bianco", "White has won") : T("Ha vinto il Nero", "Black has won");
    if (forza < 30) return T("Posizione equilibrata", "Equal position");
    var chi = chiaro ? T("del Bianco", "White") : T("del Nero", "Black");
    if (forza < 100) return EN ? chi + " is slightly better" : "Leggero vantaggio " + chi;
    if (forza < 250) return EN ? chi + " is clearly better" : "Chiaro vantaggio " + chi;
    return EN ? chi + " is winning" : "Vantaggio decisivo " + chi;
  }

  function scriviMotore() {
    if (!elAccendi) return;
    var acceso = motoreAcceso(), dati = document.getElementById("motore-dati"), barra = document.getElementById("barra-motore");
    elAccendi.setAttribute("aria-pressed", String(acceso));
    elAccendi.textContent = acceso ? T("Ferma il motore", "Stop the engine") : T("Avvia il motore", "Start the engine");
    document.getElementById("azioni-scacchiera").hidden = document.getElementById("motore").hidden = !corrente || !corrente.mosse.length;
    dati.hidden = barra.hidden = !acceso;
    document.getElementById("andamento").hidden = !acceso;
    if (!acceso) return;
    var ris = Motore.risultati(), r = Motore.attuale();
    document.getElementById("motore-voto").textContent = r ? voto(r) : "";
    document.getElementById("motore-parole").textContent = r ? parole(r) : Motore.pronto() ? T("Sto valutando la posizione…", "Evaluating the position…") : T("Carico il motore…", "Loading the engine…");
    // Alternative migliori: ogni mossa si puo' toccare e porta sulla scacchiera la variante fino a li'
    var righe = document.getElementById("motore-righe"), pos = posizioneVista(), mezze = passo + mosseVista().length;
    righe.textContent = "";
    (r ? r.righe : []).forEach(function (riga) {
      if (!riga.pv.length) return;
      var li = el("li"), pv = riga.pv.slice(0, 12);
      li.appendChild(el("strong", { testo: voto(riga) }));
      numera(pos, mezze, pv).forEach(function (m, i) {
        var b = el("button", { type: "button", testo: m.testo });
        b.addEventListener("click", function () { prova(pv, i + 1); });
        li.appendChild(b);
      });
      righe.appendChild(li);
    });
    if (r) {
      document.getElementById("barra-bianco").style.height = percento(r).toFixed(1) + "%";
      barra.classList.toggle("ruotata", ruotata);
    }
    disegnaAndamento(ris);
  }

  function disegnaAndamento(ris) {
    var n = ris.length - 1, svg = document.getElementById("grafico"), punti = [], ultimo = 0;
    ris.forEach(function (r, i) { if (r) { punti.push((i / n * 300).toFixed(1) + " " + (100 - percento(r)).toFixed(1)); ultimo = i / n * 300; } });
    var x = (passo / n * 300).toFixed(1);
    svg.innerHTML = (punti.length > 1 ? '<path class="area" d="M0 100L' + punti.join("L") + "L" + ultimo.toFixed(1) + ' 100Z"/>' : "") +
      '<line class="pari" x1="0" x2="300" y1="50" y2="50"/><line class="qui" x1="' + x + '" x2="' + x + '" y1="0" y2="100"/>';
  }

  if (elAccendi && window.Motore) {
    Motore.alCambio(scriviMotore, function () {
      scriviMotore();
      document.getElementById("motore-errore").hidden = false;
    });
    elAccendi.addEventListener("click", function () {
      document.getElementById("motore-errore").hidden = true;
      if (Motore.acceso()) { Motore.spegni(); ricorda("no"); }
      else {
        Motore.accendi(); mostraAlMotore(); ricorda("si");
        // Telefono in verticale: porta la scacchiera in alto, cosi' sotto si vedono partita e varianti
        if (window.matchMedia("(max-width: 60rem) and (orientation: portrait)").matches) document.getElementById("giocatore-sopra").scrollIntoView();
      }
      scriviMotore();
    });
    document.getElementById("grafico").addEventListener("click", function (e) {
      var q = this.getBoundingClientRect();
      vai(Math.round((e.clientX - q.left) / q.width * corrente.mosse.length));
    });
  }

  /* ---- Elenco delle partite con ricerca ---- */
  /* ---- Pulsanti dei turni ---- */
  function disegnaTurni() {
    if (!elScelta) return;
    elScelta.textContent = "";
    for (var n = 1; n <= numTurni; n++) {
      (function (n) {
        var quante = delTurno(n).length;
        var b = el("button", { type: "button", "aria-pressed": String(n) === String(turnoScelto) ? "true" : "false" });
        b.appendChild(document.createTextNode(T(n + "° turno", "Round " + n)));
        if (!quante) b.disabled = true;
        b.addEventListener("click", function () { scegliTurno(n); });
        elScelta.appendChild(b);
      })(n);
    }
  }

  function scegliTurno(n, partita) {
    turnoScelto = n;
    elCerca.value = "";
    disegnaTurni();
    disegnaLista();
    var p = partita || delTurno(n)[0];
    if (p) apri(p);
  }

  function disegnaLista() {
    var filtro = (elCerca.value || "").trim().toLowerCase();
    elLista.textContent = "";
    var base = turnoScelto === null ? partite : delTurno(turnoScelto);
    var visibili = base.filter(function (p) {
      return !filtro || [p.bianco, p.nero, p.open, L(p, "evento"), turnoN(p.turno)].join(" ").toLowerCase().indexOf(filtro) !== -1;
    });
    if (!partite.length) return;
    if (!visibili.length) {
      elLista.appendChild(el("li", { class: "nessuna", testo: T("Nessuna partita corrisponde alla ricerca. Prova con un altro nome.", "No game matches your search. Try another name.") }));
      return;
    }
    visibili.forEach(function (p) {
      var li = el("li");
      var b = el("button", { type: "button", "data-id": p.id });
      b.appendChild(el("span", { class: "chi", testo: p.bianco + " – " + p.nero }));
      b.appendChild(el("span", { class: "cosa", testo: cosa(p) }));
      if (corrente && corrente.id === p.id) b.setAttribute("aria-current", "true");
      b.addEventListener("click", function () { apri(p); });
      li.appendChild(b); elLista.appendChild(li);
    });
  }

  /* ---- Comandi ---- */
  document.getElementById("prima-mossa").addEventListener("click", function () { vai(0); });
  document.getElementById("indietro").addEventListener("click", indietro);
  document.getElementById("avanti").addEventListener("click", avanti);
  document.getElementById("fine").addEventListener("click", allaFine);
  Array.prototype.forEach.call(document.querySelectorAll(".torna-partita"), function (b) { b.addEventListener("click", function () { vai(passo); }); });
  document.getElementById("ruota").addEventListener("click", function () { ruotata = !ruotata; scriviGiocatori(); disegnaScacchiera(); scriviMotore(); });
  if (elCerca) elCerca.addEventListener("input", disegnaLista);
  document.addEventListener("keydown", function (e) {
    if (e.target === elCerca) return;
    if (e.key === "ArrowRight") { avanti(); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { indietro(); e.preventDefault(); }
    else if (e.key === "Home") { vai(0); e.preventDefault(); }
    else if (e.key === "End") { allaFine(); e.preventDefault(); }
  });

  /* ---- Avvio: apre la partita indicata nell'indirizzo (?p=...) oppure la prima ---- */
  if (elGalleria) {
    document.getElementById("galleria-vuota").hidden = partite.length > 0;
    document.getElementById("visore").hidden = !partite.length;
    if (!partite.length) return;
  }
  if (ricorda() === "si" && window.Motore && partite.length) Motore.accendi();
  if (elGalleria) {
    disegnaGalleria();
    var chiesta = new URLSearchParams(window.location.search).get("p");
    apri(partite.filter(function (p) { return p.id === chiesta; })[0] || partite[0]);
  } else if (partite.length) {
    // Si apre la partita indicata nell'indirizzo, altrimenti la prima dell'ultimo turno giocato.
    var richiesta = new URLSearchParams(window.location.search).get("p");
    var ultimo = partite.reduce(function (m, p) { return Math.max(m, parseInt(p.turno, 10) || 0); }, 0);
    var iniziale = partite.filter(function (p) { return p.id === richiesta; })[0] || delTurno(ultimo)[0] || partite[0];
    scegliTurno(iniziale.turno, iniziale);
  } else {
    disegnaTurni();
    disegnaLista();
    // Nessuna partita ancora: resta visibile la struttura, con la scacchiera nella posizione iniziale.
    corrente = { id: "", mosse: [], fens: ["rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"], da: [], a: [], bianco: "", nero: "" };
    passo = 0;
    scriviGiocatori();
    disegnaScacchiera();
    document.getElementById("scarica").hidden = true;
    scriviMotore();
  }
})();
