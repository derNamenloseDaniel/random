# Fragen an den Betreiber

Ohne Antwort gilt die Empfehlung. Nichts davon ist schon live.

1. **Impressum: Woher kommen Name und Adresse?** Sie stehen als Secrets im neuen Repository, nie in einem Commit. Auf der Seite sind sie trotzdem öffentlich.
   Empfehlung: a
   - a) Eigener Name, Adresse eines Impressum-Dienstes, E-Mail unter learnablemaps.com
   - b) Eigener Name und Privatadresse
   - c) Noch offen, Umzug wartet

2. **Rechtstexte: Wer prüft Impressum und Datenschutz?** Sie beschreiben, was der Code tut, sind aber keine Rechtsberatung. Offen sind vor allem die Rechtsgrundlagen und die Verträge mit GitHub und Cloudflare.
   Empfehlung: a
   - a) Vor dem Umzug von einer Fachperson prüfen lassen
   - b) Mit einem Generator abgleichen
   - c) So lassen

3. **Impressum und Datenschutz schon an der alten Adresse verlinken?** Bisher sind sie dort nicht verlinkt, weil die Platzhalter erst beim neuen Repository gefüllt werden.
   Empfehlung: a
   - a) Erst mit dem Umzug
   - b) Sofort, dann muss auch die alte Veröffentlichung die Secrets einsetzen

4. **Hinweis „Wir ziehen um“: Wie lange vorher?**
   Empfehlung: a
   - a) Eine Woche
   - b) Zwei Wochen
   - c) Gar nicht, die Weiterleitung reicht

5. **Name des neuen Repositorys?**
   Empfehlung: a
   - a) learnable-maps
   - b) learnablemaps.com
   - c) Anderer Name

6. **Foto des Ortsschilds bei den deutschen Kreisen (`de-town-sign.webp`): Von wem ist es?** Es ist das einzige Foto ohne Angabe.
   Empfehlung: c, wenn die Herkunft unklar ist
   - a) Von mir, Angabe „eigenes Foto“
   - b) Von jemand anderem, ich nenne Quelle und Lizenz
   - c) Durch ein freies Foto ersetzen

7. **Umrisse der Provinzen in Vietnam (GitHub „Free-GIS-Data“): keine klare Lizenz.**
   Empfehlung: a
   - a) Durch geoBoundaries oder OpenStreetMap ersetzen
   - b) Den Autor fragen
   - c) So lassen

8. **Dateien aus OpenStreetMap: Lizenz dafür nennen?** Die ODbL verlangt, dass abgeleitete Datenbanken unter derselben Lizenz stehen. Auf der Seite steht bisher nur die Quelle.
   Empfehlung: a
   - a) Satz ergänzen: „Unsere Linien aus OpenStreetMap stehen auch unter der ODbL“
   - b) Erst klären lassen

9. **Nutzernummern werden nie gelöscht. So lassen?** Gespeichert sind Nummer, Datum und der Hash eines Zufallspassworts.
   Empfehlung: a
   - a) So lassen und auf Anfrage löschen
   - b) Nach drei Jahren ohne Nutzung löschen, dafür muss der Worker geändert werden
