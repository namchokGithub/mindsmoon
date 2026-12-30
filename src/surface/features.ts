/** Longitudes are in degrees east, from -180 to 180. Longitude 0 faces the Earth. */
interface Located {
  readonly name: string
  readonly latitude: number
  readonly longitude: number
  readonly description: string
}

export interface Landform extends Located {
  readonly kind: 'crater' | 'mare' | 'mountain'
  /** Largest extent. */
  readonly diameterKm: number
  /** What the name means or whom it honours. */
  readonly namedAfter: string
}

export interface LandingSite extends Located {
  readonly kind: 'landing'
  /** Date in Coordinated Universal Time. */
  readonly landed: string
  readonly country: string
}

export type SurfaceFeature = Landform | LandingSite
export type FeatureKind = SurfaceFeature['kind']

/**
 * A selection, not a full catalog. Names, positions and sizes of landforms come from the IAU
 * Gazetteer of Planetary Nomenclature. README.md names the sources for the landing sites.
 */
export const SURFACE_FEATURES: readonly SurfaceFeature[] = [
  { kind: 'crater', name: 'Tycho', latitude: -43.3, longitude: -11.22, diameterKm: 85, namedAfter: 'Tycho Brahe, Danish astronomer', description: 'A young crater, about 108 million years old. Its bright rays reach across the near side and stand out at full moon.' },
  { kind: 'crater', name: 'Copernicus', latitude: 9.62, longitude: -20.08, diameterKm: 96, namedAfter: 'Nicolaus Copernicus, Polish astronomer', description: 'Terraced walls and central peaks, with rays spread over the dark plains around it. Easy to see with binoculars.' },
  { kind: 'crater', name: 'Kepler', latitude: 8.12, longitude: -38.01, diameterKm: 29, namedAfter: 'Johannes Kepler, German astronomer', description: 'A small, bright crater whose rays overlap those of Copernicus.' },
  { kind: 'crater', name: 'Plato', latitude: 51.62, longitude: -9.38, diameterKm: 101, namedAfter: 'Plato, Greek philosopher', description: 'Dark lava flooded this crater and left a smooth floor on the northern edge of Mare Imbrium.' },
  { kind: 'crater', name: 'Aristarchus', latitude: 23.73, longitude: -47.49, diameterKm: 40, namedAfter: 'Aristarchus of Samos, Greek astronomer', description: 'One of the brightest spots on the near side, sometimes visible in earthshine alone.' },
  { kind: 'crater', name: 'Clavius', latitude: -58.62, longitude: -14.73, diameterKm: 231, namedAfter: 'Christopher Clavius, German mathematician', description: 'One of the largest craters on the near side. An arc of smaller craters curves across its floor.' },
  { kind: 'crater', name: 'Ptolemaeus', latitude: -9.16, longitude: -1.84, diameterKm: 154, namedAfter: 'Ptolemy, Greek astronomer', description: 'An old, worn crater with a flat floor, close to the centre of the near side.' },
  { kind: 'crater', name: 'Theophilus', latitude: -11.45, longitude: 26.28, diameterKm: 99, namedAfter: 'Theophilus, Greek astronomer', description: 'A sharp crater with tall central peaks. It cuts into its older neighbour, Cyrillus.' },
  { kind: 'crater', name: 'Grimaldi', latitude: -5.38, longitude: -68.36, diameterKm: 235, namedAfter: 'Francesco Maria Grimaldi, Italian physicist', description: 'A basin near the western limb with a very dark lava floor.' },
  { kind: 'crater', name: 'Langrenus', latitude: -8.86, longitude: 61.04, diameterKm: 132, namedAfter: 'Michael van Langren, Belgian selenographer', description: 'A terraced crater on the eastern shore of Mare Fecunditatis.' },
  { kind: 'crater', name: 'Gassendi', latitude: -17.55, longitude: -39.96, diameterKm: 111, namedAfter: 'Pierre Gassendi, French astronomer', description: 'Its cracked floor sits on the northern edge of Mare Humorum.' },
  { kind: 'crater', name: 'Petavius', latitude: -25.39, longitude: 60.78, diameterKm: 184, namedAfter: 'Denis Pétau, French chronologist', description: 'A long, straight rille runs from the central peaks to the wall.' },
  { kind: 'crater', name: 'Shackleton', latitude: -89.67, longitude: 129.78, diameterKm: 21, namedAfter: 'Ernest Shackleton, Antarctic explorer', description: 'It lies at the south pole. Its floor never sees sunlight and is cold enough to hold ice.' },
  { kind: 'crater', name: 'Apollo', latitude: -35.69, longitude: -151.48, diameterKm: 524, namedAfter: 'The Apollo missions', description: 'A double-ringed basin on the far side, inside the larger South Pole–Aitken basin.' },
  { kind: 'crater', name: 'Tsiolkovskiy', latitude: -20.38, longitude: 128.97, diameterKm: 184, namedAfter: 'Konstantin Tsiolkovsky, Soviet rocket scientist', description: 'One of the few far-side craters with a dark lava floor, broken by a bright central peak.' },
  { kind: 'crater', name: 'Hertzsprung', latitude: 1.37, longitude: -128.66, diameterKm: 536, namedAfter: 'Ejnar Hertzsprung, Danish astronomer', description: 'A very large far-side basin with a worn inner ring.' },
  { kind: 'crater', name: 'Korolev', latitude: -4.19, longitude: -157.41, diameterKm: 423, namedAfter: 'Sergei Korolev, Soviet rocket engineer', description: 'A large far-side basin crowded with later craters.' },
  { kind: 'crater', name: 'Daedalus', latitude: -5.83, longitude: 179.4, diameterKm: 94, namedAfter: 'Daedalus of Greek myth', description: 'Near the centre of the far side, shielded from radio noise from Earth.' },
  { kind: 'crater', name: 'Von Kármán', latitude: -44.45, longitude: 176.25, diameterKm: 186, namedAfter: 'Theodore von Kármán, aerospace engineer', description: 'A flat-floored far-side crater where Chang’e 4 landed in 2019.' },
  { kind: 'mare', name: 'Mare Tranquillitatis', latitude: 8.35, longitude: 30.83, diameterKm: 876, namedAfter: 'Sea of Tranquillity', description: 'A lava plain where Apollo 11 made the first crewed landing.' },
  { kind: 'mare', name: 'Mare Serenitatis', latitude: 27.29, longitude: 18.36, diameterKm: 674, namedAfter: 'Sea of Serenity', description: 'A round basin of lava. Apollo 17 landed near its south-eastern edge.' },
  { kind: 'mare', name: 'Mare Imbrium', latitude: 34.72, longitude: -14.91, diameterKm: 1146, namedAfter: 'Sea of Showers', description: 'Lava fills one of the largest impact basins on the near side, ringed by mountains.' },
  { kind: 'mare', name: 'Mare Crisium', latitude: 16.18, longitude: 59.1, diameterKm: 556, namedAfter: 'Sea of Crises', description: 'An isolated oval sea near the eastern limb, easy to find with the naked eye.' },
  { kind: 'mare', name: 'Mare Fecunditatis', latitude: -7.83, longitude: 53.67, diameterKm: 840, namedAfter: 'Sea of Fecundity', description: 'Luna 16 brought back the first samples collected by a robot from here in 1970.' },
  { kind: 'mare', name: 'Mare Nectaris', latitude: -15.19, longitude: 34.6, diameterKm: 339, namedAfter: 'Sea of Nectar', description: 'A small sea inside an old basin with several rings.' },
  { kind: 'mare', name: 'Mare Nubium', latitude: -20.59, longitude: -17.29, diameterKm: 714, namedAfter: 'Sea of Clouds', description: 'A southern sea with the Straight Wall, a fault more than 100 km long.' },
  { kind: 'mare', name: 'Mare Humorum', latitude: -24.48, longitude: -38.57, diameterKm: 420, namedAfter: 'Sea of Moisture', description: 'A round sea about 420 km across in the south-west.' },
  { kind: 'mare', name: 'Mare Frigoris', latitude: 57.59, longitude: -0.01, diameterKm: 1446, namedAfter: 'Sea of Cold', description: 'A long, narrow sea that stretches across the far north.' },
  { kind: 'mare', name: 'Oceanus Procellarum', latitude: 20.67, longitude: -56.68, diameterKm: 2592, namedAfter: 'Ocean of Storms', description: 'The largest of the dark plains, and the only one called an ocean.' },
  { kind: 'mare', name: 'Mare Orientale', latitude: -19.87, longitude: -94.67, diameterKm: 294, namedAfter: 'Eastern Sea', description: 'The centre of a bullseye of mountain rings on the western limb. Only its edge can be glimpsed from Earth.' },
  { kind: 'mare', name: 'Mare Moscoviense', latitude: 27.28, longitude: 148.12, diameterKm: 276, namedAfter: 'Sea of Muscovy', description: 'One of the few lava plains on the far side, first seen by Luna 3 in 1959.' },
  { kind: 'mare', name: 'Mare Ingenii', latitude: -33.25, longitude: 164.83, diameterKm: 282, namedAfter: 'Sea of Cleverness', description: 'A patchy far-side sea marked by pale swirls.' },
  { kind: 'mountain', name: 'Montes Apenninus', latitude: 19.87, longitude: 0.03, diameterKm: 600, namedAfter: 'The Apennines of Italy', description: 'The grandest range on the near side, along the south-eastern rim of the Imbrium basin.' },
  { kind: 'mountain', name: 'Montes Caucasus', latitude: 37.52, longitude: 9.93, diameterKm: 444, namedAfter: 'The Caucasus Mountains', description: 'A rugged range between Mare Imbrium and Mare Serenitatis.' },
  { kind: 'mountain', name: 'Montes Alpes', latitude: 48.36, longitude: -0.58, diameterKm: 334, namedAfter: 'The Alps', description: 'Cut by the Alpine Valley, a straight trough about 160 km long.' },
  { kind: 'mountain', name: 'Montes Carpatus', latitude: 14.57, longitude: -23.62, diameterKm: 334, namedAfter: 'The Carpathian Mountains', description: 'The southern shore of Mare Imbrium, just north of Copernicus.' },
  { kind: 'mountain', name: 'Montes Jura', latitude: 47.49, longitude: -36.11, diameterKm: 421, namedAfter: 'The Jura Mountains', description: 'A curved range around the bay Sinus Iridum. Its peaks can catch the Sun before the bay does.' },
  { kind: 'mountain', name: 'Montes Rook', latitude: -19.49, longitude: -94.95, diameterKm: 682, namedAfter: 'Lawrence Rook, British astronomer', description: 'Inner mountain rings of the Orientale basin.' },
  { kind: 'mountain', name: 'Mons Huygens', latitude: 19.92, longitude: -2.86, diameterKm: 42, namedAfter: 'Christiaan Huygens, Dutch astronomer', description: 'A massif in the Apennines, often listed as the tallest mountain on the Moon, at about 5.5 km.' },
  { kind: 'mountain', name: 'Mons Hadley', latitude: 26.69, longitude: 4.12, diameterKm: 26, namedAfter: 'John Hadley, British instrument maker', description: 'It rises above the valley where Apollo 15 landed.' },
  { kind: 'mountain', name: 'Mons Piton', latitude: 40.72, longitude: -0.92, diameterKm: 23, namedAfter: 'Mount Piton in Tenerife', description: 'A lone peak that casts a long shadow over Mare Imbrium.' },
  { kind: 'mountain', name: 'Mons Rümker', latitude: 40.76, longitude: -58.38, diameterKm: 73, namedAfter: 'Karl Rümker, German astronomer', description: 'A cluster of low volcanic domes in Oceanus Procellarum.' },
  { kind: 'landing', name: 'Luna 2', latitude: 29.1, longitude: 0, landed: '1959-09-13', country: 'Soviet Union', description: 'The first spacecraft to reach the surface of another world. It struck the Moon, and the position is approximate.' },
  { kind: 'landing', name: 'Luna 9', latitude: 7.13, longitude: -64.37, landed: '1966-02-03', country: 'Soviet Union', description: 'The first soft landing on the Moon, and the first pictures from its surface. The position is approximate.' },
  { kind: 'landing', name: 'Surveyor 1', latitude: -2.474, longitude: -43.339, landed: '1966-06-02', country: 'United States', description: 'The first American soft landing on the Moon.' },
  { kind: 'landing', name: 'Apollo 11', latitude: 0.67416, longitude: 23.47314, landed: '1969-07-20', country: 'United States', description: 'The first people on the Moon, Neil Armstrong and Buzz Aldrin.' },
  { kind: 'landing', name: 'Apollo 12', latitude: -3.0128, longitude: -23.4219, landed: '1969-11-19', country: 'United States', description: 'Pete Conrad and Alan Bean landed within walking distance of Surveyor 3.' },
  { kind: 'landing', name: 'Luna 16', latitude: -0.5137, longitude: 56.3638, landed: '1970-09-20', country: 'Soviet Union', description: 'The first robot to bring back lunar samples.' },
  { kind: 'landing', name: 'Luna 17', latitude: 38.28, longitude: -35, landed: '1970-11-17', country: 'Soviet Union', description: 'Delivered Lunokhod 1, the first rover on another world.' },
  { kind: 'landing', name: 'Apollo 14', latitude: -3.64589, longitude: -17.47194, landed: '1971-02-05', country: 'United States', description: 'Alan Shepard and Edgar Mitchell explored the Fra Mauro highlands.' },
  { kind: 'landing', name: 'Apollo 15', latitude: 26.13239, longitude: 3.6333, landed: '1971-07-30', country: 'United States', description: 'David Scott and James Irwin drove the first lunar roving vehicle.' },
  { kind: 'landing', name: 'Apollo 16', latitude: -8.9734, longitude: 15.5011, landed: '1972-04-21', country: 'United States', description: 'John Young and Charles Duke explored the Descartes highlands.' },
  { kind: 'landing', name: 'Apollo 17', latitude: 20.1911, longitude: 30.7723, landed: '1972-12-11', country: 'United States', description: 'Eugene Cernan and Harrison Schmitt, the last people on the Moon in the Apollo programme.' },
  { kind: 'landing', name: 'Luna 24', latitude: 12.7145, longitude: 62.2097, landed: '1976-08-18', country: 'Soviet Union', description: 'Returned samples drilled from Mare Crisium.' },
  { kind: 'landing', name: 'Chang’e 3', latitude: 44.1214, longitude: -19.5116, landed: '2013-12-14', country: 'China', description: 'The first soft landing since 1976. It carried the Yutu rover.' },
  { kind: 'landing', name: 'Chang’e 4', latitude: -45.4446, longitude: 177.5991, landed: '2019-01-03', country: 'China', description: 'The first landing on the far side.' },
  { kind: 'landing', name: 'Chang’e 5', latitude: 43.0576, longitude: -51.9161, landed: '2020-12-01', country: 'China', description: 'Returned the first new lunar samples since 1976.' },
  { kind: 'landing', name: 'Chandrayaan-3', latitude: -69.373, longitude: 32.319, landed: '2023-08-23', country: 'India', description: 'The first landing in the south polar region.' },
  { kind: 'landing', name: 'SLIM', latitude: -13.316, longitude: 25.251, landed: '2024-01-19', country: 'Japan', description: 'A test of precision landing. It came to rest on its nose.' },
  { kind: 'landing', name: 'Chang’e 6', latitude: -41.6385, longitude: -153.9852, landed: '2024-06-01', country: 'China', description: 'Returned the first samples from the far side.' },
  { kind: 'landing', name: 'Blue Ghost 1', latitude: 18.56, longitude: 61.81, landed: '2025-03-02', country: 'United States', description: 'A commercial lander that worked for a full lunar day in Mare Crisium.' },
]
