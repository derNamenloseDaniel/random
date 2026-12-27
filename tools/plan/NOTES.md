# Notes for Chile and Argentina

Paused until January 1, 2027. Nothing is built. This is what was found out while Australia was made, so that nobody has to look for it again. The facts themselves are in `countries.json` (`CL` road-letters, `AR` rn-zones).

## Both

- **Towns:** `geoguessr/learn/tools/natural_earth_towns.py` writes them from Natural Earth in the format of GeoNames, which `state_roads.py` and `mentions.py` need. 84 towns in Chile, 158 in Argentina, enough for the road map.
- **Roads for the road map:** Natural Earth 1:10m. For Australia the lines had neither a country nor a number, so `state_roads.py` takes them by their place. Look at this first.
- **Not reachable from the cloud container** (network settings, not the sites): overpass-api.de, geoboundaries.org, download.geonames.org, wiki.openstreetmap.org. With these four allowed, or on another machine, the open points below are quick.
- Wikipedia answers "too many requests" after a few calls: one call every 15 to 60 seconds.
- `australia_clues.py` and `learnable-clues-australia.html` are a good start for a small map with own drawings of signs.

## Chile: letters on small roads

- One source so far: [Rutas regionales de Chile](https://es.wikipedia.org/wiki/Rutas_regionales_de_Chile). **A second one is needed**, the road administration (Dirección de Vialidad) should have the list.
- **To check:** from H on the letters seem to follow the old provinces, not the regions. From memory, no source yet, do not use it before it is checked:

  | Letters | Where |
  | --- | --- |
  | H, I | O'Higgins |
  | J, K, L, M | Curicó, Talca, Linares, Cauquenes |
  | N | Ñuble |
  | O, P, Q | Concepción, Arauco, Biobío |
  | R, S | Malleco, Cautín |
  | T | Valdivia |
  | U, V, W | Osorno, Llanquihue, Chiloé and Palena |
  | X, Y | Aysén, Magallanes |

- If that is right, the map needs outlines of provinces. Natural Earth has only the 16 regions. geoBoundaries has them (CHL ADM2).
- The country is very long: the map needs either parts (north, center, south) or two pictures side by side.

## Argentina: zones of the national roads

- One source so far: [Rutas nacionales de Argentina](https://es.wikipedia.org/wiki/Rutas_nacionales_de_Argentina). **A second one is needed** for the limits of the zones, for example Vialidad Nacional.
- `geoguessr/learn/geo/argentina-phone.js` already has 81 national roads with number and line (OpenStreetMap) and the outlines of the provinces. The zones can be checked and drawn with them, no new download.
- RN 1 to 14 leave Buenos Aires in all directions and are no zone. What RN 15 to 50 mean is not in our notes yet, look it up.
- Same kind of map as Ireland, Poland and Finland (`road_numbers.py`, see QUIZ.md): areas with a first digit or a span of numbers. Eight zones.
