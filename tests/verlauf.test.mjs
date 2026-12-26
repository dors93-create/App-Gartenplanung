// =========================================================================
// Test des Bausteins src/verlauf.js („Rückgängig“ und „Wiederholen“) – ohne
// Browser
// Aufruf: npm test
// =========================================================================
const { neuerVerlauf, VERLAUF_SCHRITTE } = await import(new URL("../src/verlauf.js", import.meta.url).href);
let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };

{
  const v = neuerVerlauf();
  pruefe("Am Anfang gibt es nichts zurückzunehmen und nichts zu wiederholen", !v.kannZurueck() && !v.kannVor() && v.zurueck("jetzt") === null && v.vor("jetzt") === null);
  // Drei Änderungen: A -> B -> C -> D
  v.merke("A"); v.merke("B"); v.merke("C");
  pruefe("Nach drei Änderungen: „Rückgängig“ geht, „Wiederholen“ nicht", v.kannZurueck() && !v.kannVor());
  const s1 = v.zurueck("D");
  const s2 = v.zurueck(s1);
  pruefe("Zweimal „Rückgängig“ führt über C zu B", s1 === "C" && s2 === "B" && v.kannZurueck() && v.kannVor(), s1 + " " + s2);
  const s3 = v.vor(s2);
  pruefe("„Wiederholen“ führt zurück zu C – und noch einmal zu D", s3 === "C" && v.vor(s3) === "D" && !v.kannVor());
  pruefe("… danach lässt sich wieder alles zurücknehmen (D -> C -> B -> A)", v.zurueck("D") === "C" && v.zurueck("C") === "B" && v.zurueck("B") === "A" && !v.kannZurueck() && v.zurueck("A") === null);
}
{
  const v = neuerVerlauf();
  v.merke("A"); v.merke("B");
  v.zurueck("C"); // zurück auf B
  v.merke("B"); // neue Änderung: B -> X
  pruefe("Wer nach „Rückgängig“ etwas Neues ändert, kann das Zurückgenommene nicht mehr wiederholen", !v.kannVor() && v.vor("X") === null && v.zurueck("X") === "B" && v.zurueck("B") === "A");
}
{
  const v = neuerVerlauf();
  for (let i = 0; i < VERLAUF_SCHRITTE + 30; i++) v.merke("Stand " + i);
  let schritte = 0, letzter = null;
  for (let stand = v.zurueck("jetzt"); stand !== null; stand = v.zurueck(stand)) { schritte++; letzter = stand; }
  pruefe(`Es bleiben höchstens ${VERLAUF_SCHRITTE} Schritte – die ältesten fallen weg`, schritte === VERLAUF_SCHRITTE && letzter === "Stand 30", schritte + " Schritte, ältester: " + letzter);
  const klein = neuerVerlauf(2);
  klein.merke(1); klein.merke(2); klein.merke(3);
  pruefe("… die Grenze lässt sich angeben (hier 2)", klein.zurueck(4) === 3 && klein.zurueck(3) === 2 && klein.zurueck(2) === null);
}
{
  const v = neuerVerlauf();
  v.merke("A"); v.zurueck("B");
  v.leere();
  pruefe("„leere“ vergisst alles (ein anderer Garten wird geöffnet)", !v.kannZurueck() && !v.kannVor());
  const a = neuerVerlauf(), b = neuerVerlauf();
  a.merke("nur A");
  pruefe("Zwei Verläufe kommen sich nicht in die Quere", a.kannZurueck() && !b.kannZurueck());
}

{
  // „Ändern“ in der Prüfung der Vorschläge: Anfang (A -> B), zweimal gezogen
  // (B -> C -> D) – am Ende soll das alles EIN Schritt sein (A -> D).
  const v = neuerVerlauf();
  v.merke("X"); v.merke("A"); v.merke("B"); v.merke("C");
  v.fasseZusammenSeit("A");
  pruefe("„fasseZusammenSeit“: Alles nach dem Stand vor „Ändern“ fällt weg – ein „Rückgängig“ führt in einem Schritt zurück, davor bleibt alles", v.zurueck("D") === "A" && v.zurueck("A") === "X" && !v.kannZurueck());
  const w = neuerVerlauf();
  w.merke("A"); w.merke("B"); w.zurueck("C"); // „Wiederholen“ wäre jetzt möglich
  w.fasseZusammenSeit("A");
  pruefe("… danach gibt es nichts zu wiederholen", !w.kannVor() && w.vor("B") === null && w.zurueck("B") === "A");
  const klein = neuerVerlauf(2);
  klein.merke("A"); klein.merke("B"); klein.merke("C"); // „A“ ist herausgefallen
  klein.fasseZusammenSeit("A");
  pruefe("… ist der Stand schon herausgefallen (mehr Schritte als erlaubt), bleibt er als einziger", klein.zurueck("D") === "A" && !klein.kannZurueck());
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
