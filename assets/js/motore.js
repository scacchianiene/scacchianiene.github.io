/* Analisi con Stockfish 19 (versione leggera, licenza GPL v3, cartella assets/motore).
   Il motore lavora nel computer o nel telefono di chi guarda la partita e si scarica solo quando lo si accende.
   Qui ci sono: le poche regole che servono a scrivere le mosse (SAN), la coda delle analisi, i risultati. */
(function () {
  "use strict";
  var QUI = document.currentScript ? document.currentScript.src : "";
  var CARTELLA = QUI.replace(/js\/motore\.js.*$/, "motore/");
  var FILE = "stockfish-19-lite-single";
  var RIGHE = 3;                                // alternative mostrate per la posizione sulla scacchiera
  var RAPIDA = "go depth 11 movetime 1500";     // tutte le posizioni, per il grafico
  var PROFONDA = "go depth 20 movetime 7000";   // la posizione sulla scacchiera

  /* ---------- Regole: posizione, mosse, notazione ---------- */
  function casa(s) { return "abcdefgh".indexOf(s[0]) + 8 * (parseInt(s[1], 10) - 1); }
  function nome(i) { return "abcdefgh"[i % 8] + (Math.floor(i / 8) + 1); }
  function bianco(p) { return p === p.toUpperCase(); }

  function daFen(fen) {
    var parti = fen.split(" "), b = new Array(64).fill(null);
    parti[0].split("/").forEach(function (riga, r) {
      var c = 0;
      riga.split("").forEach(function (ch) {
        if (/\d/.test(ch)) c += parseInt(ch, 10); else { b[c + 8 * (7 - r)] = ch; c++; }
      });
    });
    return { b: b, t: parti[1] || "w", c: parti[2] || "KQkq", ep: parti[3] && parti[3] !== "-" ? casa(parti[3]) : -1 };
  }

  function libera(b, s, t) {
    var dc = Math.sign(t % 8 - s % 8), dr = Math.sign(Math.floor(t / 8) - Math.floor(s / 8));
    for (var i = s + dc + 8 * dr; i !== t; i += dc + 8 * dr) if (b[i]) return false;
    return true;
  }
  // Il pezzo in s puo' andare (o, se attacco, catturare) in t? Non guarda gli scacchi al proprio Re.
  function raggiunge(pos, s, t, attacco) {
    var b = pos.b, p = b[s];
    if (!p || s === t) return false;
    if (!attacco && b[t] && bianco(b[t]) === bianco(p)) return false;
    var dc = t % 8 - s % 8, dr = Math.floor(t / 8) - Math.floor(s / 8), ac = Math.abs(dc), ar = Math.abs(dr);
    switch (p.toLowerCase()) {
      case "n": return ac * ar === 2;
      case "k": return Math.max(ac, ar) === 1;
      case "b": return ac === ar && libera(b, s, t);
      case "r": return (ac === 0 || ar === 0) && libera(b, s, t);
      case "q": return (ac === ar || ac === 0 || ar === 0) && libera(b, s, t);
    }
    var v = bianco(p) ? 1 : -1;
    if (ac === 1 && dr === v) return attacco || !!b[t] || t === pos.ep;
    if (attacco || ac !== 0 || b[t]) return false;
    return dr === v || (dr === 2 * v && Math.floor(s / 8) === (v === 1 ? 1 : 6) && !b[s + 8 * v]);
  }
  function attaccata(pos, i, daBianco) {
    return pos.b.some(function (p, s) { return p && bianco(p) === daBianco && raggiunge(pos, s, i, true); });
  }
  function sottoScacco(pos, chiaro) { return attaccata(pos, pos.b.indexOf(chiaro ? "K" : "k"), !chiaro); }
  // Arrocco: diritto ancora valido, case libere, Re mai sotto attacco.
  function arrocco(pos, s, t) {
    var chiaro = pos.t === "w", re = chiaro ? 4 : 60, corto = t > s;
    if (s !== re || pos.b[s] !== (chiaro ? "K" : "k") || Math.abs(t - s) !== 2) return false;
    if (pos.c.indexOf(chiaro ? (corto ? "K" : "Q") : (corto ? "k" : "q")) < 0) return false;
    if (!libera(pos.b, s, corto ? s + 3 : s - 4)) return false;
    return ![s, (s + t) / 2, t].some(function (i) { return attaccata(pos, i, !chiaro); });
  }
  function gioca(pos, uci) {
    var s = casa(uci), t = casa(uci.slice(2)), b = pos.b.slice(), p = b[s], chiaro = bianco(p), min = p.toLowerCase(), ep = -1;
    if (min === "p" && t === pos.ep) b[t + (chiaro ? -8 : 8)] = null;
    b[t] = uci[4] ? (chiaro ? uci[4].toUpperCase() : uci[4]) : p; b[s] = null;
    if (min === "p" && Math.abs(t - s) === 16) ep = (s + t) / 2;
    if (min === "k" && Math.abs(t - s) === 2) { var corto = t > s; b[(s + t) / 2] = b[corto ? s + 3 : s - 4]; b[corto ? s + 3 : s - 4] = null; }
    var c = pos.c, via = { 4: /[KQ]/g, 60: /[kq]/g, 0: /Q/g, 7: /K/g, 56: /q/g, 63: /k/g };
    [s, t].forEach(function (i) { if (via[i]) c = c.replace(via[i], ""); });
    return { b: b, t: chiaro ? "b" : "w", c: c, ep: ep };
  }
  function legale(pos, s, t) {
    return raggiunge(pos, s, t) && !sottoScacco(gioca(pos, nome(s) + nome(t)), bianco(pos.b[s]));
  }
  // Case in cui puo' andare il pezzo in "da" (nomi di casa), se tocca al suo colore
  function mosseDa(pos, da) {
    var s = casa(da), out = [];
    if (!pos.b[s] || bianco(pos.b[s]) !== (pos.t === "w")) return out;
    for (var t = 0; t < 64; t++) if (legale(pos, s, t) || arrocco(pos, s, t)) out.push(nome(t));
    return out;
  }
  function haMosse(pos) {
    for (var s = 0; s < 64; s++) if (pos.b[s] && bianco(pos.b[s]) === (pos.t === "w")) for (var t = 0; t < 64; t++) if (legale(pos, s, t)) return true;
    return false;
  }
  // Mossa in notazione internazionale (N B R Q K)
  function san(pos, uci) {
    var s = casa(uci), t = casa(uci.slice(2)), p = pos.b[s], P = p.toUpperCase(), testo;
    var presa = pos.b[t] || (P === "P" && t === pos.ep);
    if (P === "K" && Math.abs(t - s) === 2) testo = t > s ? "O-O" : "O-O-O";
    else if (P === "P") testo = (presa ? uci[0] + "x" : "") + nome(t) + (uci[4] ? "=" + uci[4].toUpperCase() : "");
    else {
      var altri = [];
      pos.b.forEach(function (q, i) { if (q === p && i !== s && legale(pos, i, t)) altri.push(i); });
      var chi = "";
      if (altri.length) {
        if (!altri.some(function (i) { return i % 8 === s % 8; })) chi = uci[0];
        else if (!altri.some(function (i) { return Math.floor(i / 8) === Math.floor(s / 8); })) chi = uci[1];
        else chi = uci.slice(0, 2);
      }
      testo = P + chi + (presa ? "x" : "") + nome(t);
    }
    var dopo = gioca(pos, uci);
    if (sottoScacco(dopo, dopo.t === "w")) testo += haMosse(dopo) ? "+" : "#";
    return testo;
  }

  /* ---------- Partita: mosse UCI e posizioni ricavate dai dati della pagina ---------- */
  var INIZIO = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -";
  function prepara(p) {
    var pos = daFen(INIZIO), posizioni = [pos], uci = [];
    p.da.forEach(function (da, i) {
      var a = p.a[i], pezzo = pos.b[casa(da)], m = da + a;
      if (/p/i.test(pezzo) && /[18]/.test(a[1])) m += daFen(p.fens[i + 1]).b[casa(a)].toLowerCase();
      uci.push(m); pos = gioca(pos, m); posizioni.push(pos);
    });
    // Un nodo per ogni posizione della partita; le varianti provate dal visitatore vanno in "extra".
    return { id: p.id, uci: uci, extra: {}, nodi: posizioni.map(function (q, i) { return { mosse: uci.slice(0, i), pos: q, r: null }; }) };
  }
  function partitaDi(p) { return archivio[p.id] || (archivio[p.id] = prepara(p)); }

  /* ---------- Motore ---------- */
  var worker = null, pronto = false, acceso = false, lavoro = null, partita = null, nodo = null, righeOra = 1;
  var archivio = {}, avvisa = function () {}, errore = function () {};

  function manda(t) { worker.postMessage(t); }

  function creaWorker() {
    if (location.protocol !== "file:") return Promise.resolve(new Worker(CARTELLA + FILE + ".js"));
    // Pagina aperta con un doppio clic (solo per le prove): il motore arriva da un file .js preparato apposta.
    return new Promise(function (ok, no) {
      var s = document.createElement("script");
      s.src = CARTELLA + "solo-prova.js";
      s.onerror = function () { no(new Error("motore non disponibile")); };
      s.onload = function () {
        ok(new Worker(URL.createObjectURL(new Blob([window.MOTORE_PROVA], { type: "text/javascript" }))));
      };
      document.head.appendChild(s);
    });
  }

  function leggi(e) {
    var t = String(e.data);
    if (t === "uciok") { manda("setoption name Hash value 16"); manda("isready"); return; }
    if (t === "readyok") { pronto = true; avvisa(); prossimo(); return; }
    if (!lavoro) return;
    var m = /^info depth (\d+).* score (cp|mate) (-?\d+)/.exec(t);
    if (m && !/(upper|lower)bound/.test(t)) {
      var segno = lavoro.nodo.pos.t === "w" ? 1 : -1, v = parseInt(m[3], 10), prof = parseInt(m[1], 10);
      var k = parseInt((/ multipv (\d+)/.exec(t) || [0, 1])[1], 10);
      var r = { cp: null, matto: null, pv: ((/ pv (.+)$/.exec(t) || [])[1] || "").split(" ").filter(Boolean) };
      if (m[2] === "cp") r.cp = v * segno;
      else { r.matto = Math.abs(v); r.vince = v > 0 ? segno : -segno; }   // matto 0: ha perso chi deve muovere
      if (k === 1) { consegna(); lavoro.tavola = { prof: prof, righe: [] }; }
      if (lavoro.tavola && lavoro.tavola.prof === prof) lavoro.tavola.righe[k - 1] = r;
    } else if (/^bestmove/.test(t)) {
      consegna();
      var n = lavoro.nodo;
      if (!n.r) n.r = { prof: 0, cp: 0, matto: null, righe: [], fatta: true };
      if (lavoro.profonda && !lavoro.fermata) n.r.fatta = true;
      lavoro = null; avvisa(); prossimo();
    }
  }
  // Passa alla pagina i risultati di una profondita' completa, se migliorano quelli che ha gia'.
  function consegna() {
    var x = lavoro.tavola, n = lavoro.nodo;
    if (!x || !x.righe[0]) return;
    lavoro.tavola = null;
    var meglio = !n.r || x.prof >= n.r.prof || (x.prof >= 8 && x.righe.length > n.r.righe.length);
    if (!meglio) return;
    n.r = { prof: x.prof, cp: x.righe[0].cp, matto: x.righe[0].matto, vince: x.righe[0].vince, righe: x.righe.filter(Boolean) };
    if (n === nodo) avvisa();
  }

  // Prima la posizione sulla scacchiera, poi il resto della partita per il grafico, infine l'analisi approfondita.
  function prossimo() {
    if (!acceso || !pronto || !partita || lavoro) return;
    var n = nodo, profonda = false;
    if (nodo.r) {
      n = partita.nodi.filter(function (x) { return !x.r; })[0];
      if (!n) { if (nodo.r.fatta) return; n = nodo; profonda = true; }
    }
    lavoro = { nodo: n, profonda: profonda, fermata: false, tavola: null };
    var righe = n === nodo ? RIGHE : 1;
    if (righe !== righeOra) { manda("setoption name MultiPV value " + righe); righeOra = righe; }
    manda("position startpos" + (n.mosse.length ? " moves " + n.mosse.join(" ") : ""));
    manda(profonda ? PROFONDA : RAPIDA);
  }
  function interrompi() { if (lavoro && lavoro.profonda && !lavoro.fermata) { lavoro.fermata = true; manda("stop"); } }

  window.Motore = {
    san: san, daFen: daFen, gioca: gioca, mosseDa: mosseDa, nome: nome,
    // Posizione della partita p dopo n semimosse, e mossa UCI giocata da li'
    posizione: function (p, n) { return partitaDi(p).nodi[n].pos; },
    giocata: function (p, n) { return partitaDi(p).uci[n]; },
    alCambio: function (f, g) { avvisa = f; errore = g; },
    accendi: function () {
      acceso = true;
      if (worker) { prossimo(); return; }
      worker = "attesa";
      creaWorker().then(function (w) {
        worker = w; w.onmessage = leggi;
        w.onerror = function () { worker = null; pronto = false; acceso = false; lavoro = null; errore(); };
        manda("uci");
      }).catch(function () { worker = null; acceso = false; errore(); });
    },
    spegni: function () { acceso = false; interrompi(); },
    acceso: function () { return acceso; },
    pronto: function () { return pronto; },
    // Posizione da analizzare: dopo n semimosse della partita p, piu' le eventuali mosse di una variante
    mostra: function (p, n, variante) {
      partita = partitaDi(p);
      var nuovo = partita.nodi[n];
      if (variante && variante.length) {
        var k = n + " " + variante.join(" ");
        nuovo = partita.extra[k] || (partita.extra[k] = { mosse: nuovo.mosse.concat(variante), pos: variante.reduce(gioca, nuovo.pos), r: null });
      }
      if (nuovo !== nodo) interrompi();
      nodo = nuovo; prossimo();
    },
    risultati: function () { return partita ? partita.nodi.map(function (x) { return x.r; }) : []; },
    attuale: function () { return nodo && nodo.r; }
  };
})();
