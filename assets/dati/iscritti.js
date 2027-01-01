/* Iscritti al torneo, letti da Vesus. Solo dati pubblici: nome, titolo, Elo, federazione, provincia.
   Mai telefono, email, anno di nascita o pagamenti. */
window.ISCRITTI = {
  aggiornato: "1 gennaio 2027", aggiornato_en: "1 January 2027",
  open: [
    { nome: "Open A", fascia: "ELO ≥ 1900", giocatori: [
      { nome: "Bogacheva Nikol", titolo: "WCM", elo: 1978, fed: "ITA", prov: "RM" },
      { nome: "Caporali Pietro", titolo: "1N", elo: 1900, fed: "ITA", prov: "FI" },
      { nome: "Ciampi Vincenzo", titolo: "FM", elo: 1964, fed: "ITA", prov: "RM" },
      { nome: "Cobas Ferrer Dayamy", titolo: "WCM", elo: 1912, fed: "ITA", prov: "RM" },
      { nome: "D Andrea Stefano", titolo: "CN", elo: 1966, fed: "ITA", prov: "PG" },
      { nome: "Di Resta Flavio", titolo: "1N", elo: 1901, fed: "ITA", prov: "RM" },
      { nome: "Lelli Adriano", titolo: "CM", elo: 2215, fed: "ITA", prov: "RM" },
      { nome: "Manni Cristian", titolo: "CN", elo: 1996, fed: "ITA", prov: "RM" },
      { nome: "Proietti Cobas Jorge", titolo: "FM", elo: 2231, fed: "ITA", prov: "RM" },
      { nome: "Sforza Michelangelo", titolo: "CN", elo: 1993, fed: "ITA", prov: "BO" }
    ] },
    { nome: "Open B", fascia: "ELO 1700-2000", giocatori: [
      { nome: "Alastra Melchiorre", titolo: "2N", elo: 1713, fed: "ITA", prov: "RM" },
      { nome: "Buffoni Luca", titolo: "1N", elo: 1942, fed: "ITA", prov: "RM" },
      { nome: "De Angelis Nico", titolo: "2N", elo: 1772, fed: "ITA", prov: "RM" },
      { nome: "De Luzi Roberto", titolo: "1N", elo: 1767, fed: "ITA", prov: "RM" },
      { nome: "Drudi Matteo", titolo: "2N", elo: 1634, fed: "ITA", prov: "FC" },
      { nome: "Irazza Nico", titolo: "1N", elo: 1804, fed: "ITA", prov: "RM" },
      { nome: "Marino Alessandro Fabio", titolo: "1N", elo: 1740, fed: "ITA", prov: "RM" },
      { nome: "Marino Fabio", titolo: "1N", elo: 1732, fed: "ITA", prov: "RM" },
      { nome: "Mashrqui Kerolos Moheb George Hana", titolo: "2N", elo: 1785, fed: "ITA", prov: "RM" },
      { nome: "Mion Matteo", titolo: "2N", elo: 1721, fed: "ITA", prov: "LT" },
      { nome: "Moretti Lorenzo", titolo: "1N", elo: 1830, fed: "ITA", prov: "CA" },
      { nome: "Proietti Giorgio", titolo: "1N", elo: 1859, fed: "ITA", prov: "RM" },
      { nome: "Reazul Haq Ratul", titolo: "2N", elo: 1712, fed: "ITA", prov: "RM" },
      { nome: "Vellone Andrea", titolo: "1N", elo: 1744, fed: "ITA", prov: "RM" },
      { nome: "Wijegunarathne M Tashmika Induwa", titolo: "", elo: 1762, fed: "SRI", prov: "" }
    ] },
    { nome: "Open C", fascia: "ELO < 1700", giocatori: [
      { nome: "Abramowicz Patrik", titolo: "", elo: 1418, fed: "POL", prov: "RM" },
      { nome: "Antonini Luzio", titolo: "3N", elo: 1510, fed: "ITA", prov: "AQ" },
      { nome: "Baruzzi Leonardo", titolo: "", elo: 1453, fed: "ITA", prov: "RM" },
      { nome: "Basilico Pierpaolo", titolo: "3N", elo: 1522, fed: "ITA", prov: "RM" },
      { nome: "Buffoni Emilia", titolo: "2N", elo: 1556, fed: "ITA", prov: "RM" },
      { nome: "Calabrese Riccardo", titolo: "2N", elo: 1647, fed: "ITA", prov: "RM" },
      { nome: "Cardelli Elettra", titolo: "2N", elo: 1500, fed: "ITA", prov: "PT" },
      { nome: "Caruso Stefano", titolo: "2N", elo: 1603, fed: "ITA", prov: "RM" },
      { nome: "Cassanese Gianluca", titolo: "", elo: 1399, fed: "ITA", prov: "RM" },
      { nome: "Cavinato Ermes", titolo: "2N", elo: 1632, fed: "ITA", prov: "SP" },
      { nome: "Chelaru Edoardo George", titolo: "", elo: 1399, fed: "ITA", prov: "RM" },
      { nome: "Di Berardo Jacopo", titolo: "2N", elo: 1612, fed: "ITA", prov: "TE" },
      { nome: "Di Nardo Giuseppe", titolo: "3N", elo: 1480, fed: "ITA", prov: "RM" },
      { nome: "Dogariu Claudia", titolo: "", elo: 1441, fed: "ITA", prov: "RM" },
      { nome: "Franceschi Matteo", titolo: "2N", elo: 1604, fed: "ITA", prov: "RM" },
      { nome: "Gabrieli Samuele", titolo: "2N", elo: 1675, fed: "ITA", prov: "RM" },
      { nome: "Gagliardi Marco", titolo: "2N", elo: 1688, fed: "ITA", prov: "RM" },
      { nome: "Ichim William", titolo: "2N", elo: 1473, fed: "ITA", prov: "LT" },
      { nome: "Liani Carlo", titolo: "3N", elo: 1552, fed: "ITA", prov: "RM" },
      { nome: "Liberatore Pietro", titolo: "3N", elo: 1530, fed: "ITA", prov: "AQ" },
      { nome: "Martini Massimo", titolo: "", elo: 1399, fed: "ITA", prov: "RM" },
      { nome: "Mastrostefano Daniele", titolo: "2N", elo: 1621, fed: "ITA", prov: "RM" },
      { nome: "Proietti Cobas Marcelo", titolo: "", elo: 1399, fed: "ITA", prov: "RM" },
      { nome: "Sanfilippo Giovanni", titolo: "", elo: 1399, fed: "ITA", prov: "RM" },
      { nome: "Scrocca Roberto", titolo: "3N", elo: 1473, fed: "ITA", prov: "RM" },
      { nome: "Sgrignuoli Giordano", titolo: "2N", elo: 1649, fed: "ITA", prov: "RM" },
      { nome: "Sinesi Samuele", titolo: "", elo: 1399, fed: "ITA", prov: "RM" },
      { nome: "Soldano Michele", titolo: "3N", elo: 1500, fed: "ITA", prov: "RM" },
      { nome: "Spadone Daniele", titolo: "3N", elo: 1547, fed: "ITA", prov: "RM" },
      { nome: "Stupak Andrii", titolo: "2N", elo: 1638, fed: "ITA", prov: "TE" }
    ] }
  ]
};
