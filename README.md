# MindsMoon

An interactive 3D lunar calendar for exploring the Moon and its phases on any day from 1 January 1998 to 31 December 2100. It runs entirely in the browser.

- 3D Moon lit for the selected date, with drag or arrow keys to rotate, scroll or pinch to zoom, and a reset to the view from Earth
- Monthly calendar and a yearly chart of 12 months by 31 days, both with phase illustrations
- Year slider, month and year selectors, previous and next buttons, and Today
- Phase name, illumination, Moon age, Earth–Moon distance, next full moon and next new moon
- Time travel by hour, day, week or month, at 1 to 8 steps per second
- Lunar events, marked on both calendars and listed by year: principal phases, eclipses, perigee, apogee, supermoons and micromoons
- Thai lunar dates, holy days and Buddhist Era years, on request
- Moonrise, moonset, altitude and azimuth for a place, and the Moon as it hangs in that sky
- Birthday Moon, a comparison of two dates, and a PNG image or link to share

## Setup

Requires Node.js 22.12 or later and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev        # development server
pnpm test       # accuracy, date and timezone tests
pnpm typecheck
pnpm build      # typecheck, then build to dist/
pnpm preview    # serve dist/ locally
```

## Deploy to Cloudflare Pages

Connect the repository in the Cloudflare dashboard with these settings:

| Setting | Value |
| --- | --- |
| Build command | `pnpm build` |
| Build output directory | `dist` |

`public/_headers` sets long-lived caching for the hashed files in `/assets`. If the build image uses another major version of Node.js or pnpm, set the `NODE_VERSION` and `PNPM_VERSION` build variables to match `package.json`.

## How dates and times work

- Calendar days are calculated for 12:00 local time in the browser timezone. Picking a day shows its noon. Playback and events can show any other time.
- A day that contains the exact moment of a new moon, first quarter, full moon or last quarter takes that name. Other days take the name of the interval between them.
- "Next" full and new moons count from the start of the selected day, so a full moon that morning still shows.
- Earth view draws the Moon from the centre of the Earth with lunar north up, as in most atlases. Sky view turns it as it appears from the chosen place, with the zenith up, even while it is below the horizon.
- The place defaults to a listed city in the browser timezone. In a timezone without one, the app asks for a place. Cities use their own timezone for moonrise and moonset. Typed or measured coordinates use the browser timezone.
- A shared link holds the date and clock time, such as `?date=2026-12-24&time=08:28`, and opens the same date in every timezone.

Preferences and the chosen place are kept in `localStorage`. The birth date is not stored. The app sends nothing to a server.

## Events

Every event is a calculated prediction, for past dates too. None is a record of an observation.

Astronomy has no official definition of a supermoon. This app calls a full moon a supermoon when its distance lies in the nearest 10% of the range between the neighbouring perigee and apogee. That is Richard Nolle's 90% rule, applied to each orbit as Fred Espenak does. A micromoon mirrors it, in the farthest 10%. Lists that use another definition differ.

## Thai lunar calendar

Thai lunar dates come from a table of year types, not from the astronomical phase. The authorities decide which years gain a day or a month, so no formula is certain.

- **Range:** 1998 to 2029. Other dates are marked as not available.
- **Source:** the year table in [python-holidays](https://github.com/vacanza/holidays), based on the printed 1757–2157 almanac.
- **Cross-check:** the traditional Suriyayatra rules give the same date for every day in the range, apart from 2014, which was published as a normal year. From 2030 the two sources disagree, by up to a month, so the app stops there.
- **Tests:** Buddhist holidays are compared with published dates for every year from 2004 to 2027. No published dates were found for 1998 to 2003, so those years rest on the two sources alone. Publications disagree on Asalha Bucha 2020, and the dates around it show that 5 July is right.
- Dates in 2028 and 2029 follow the almanac and are labelled as not yet announced.

## Accuracy

[Astronomy Engine](https://github.com/cosinekitty/astronomy) does all the astronomy. The tests compare its output, and the lighting derived from it, with published data stored in `reference-data.json` and `reference-events.json` in `src/astronomy/`:

| Quantity | Reference | Tested tolerance |
| --- | --- | --- |
| Time of 247 principal phases in 1998, 2000, 2026, 2061 and 2100 | [US Naval Observatory](https://aa.usno.navy.mil/data/api) | 3 minutes |
| Illumination on 38 dates from 1998 to 2098 | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | 0.05 percentage points |
| Earth–Moon distance on the same dates | JPL Horizons | 75 km |
| Points facing Earth and the Sun on the same dates | JPL Horizons | 0.15° |
| All 235 lunar eclipses from 1998 to 2100 | [NASA eclipse catalog](https://eclipse.gsfc.nasa.gov/lunar.html) | 5 minutes, and type |
| Perigees and apogees of 2026 | JPL Horizons | 45 minutes, 75 km |
| Altitude and azimuth from 4 places on 7 dates | JPL Horizons | 0.02°, with refraction removed |
| Tilt of the Moon in the same skies | JPL Horizons | 0.05° |
| Moonrise and moonset on 10 occasions in 7 places | US Naval Observatory | 2 minutes |
| Supermoons of December 2026 to February 2027 | [NASA](https://science.nasa.gov/moon/supermoons/) | Same minute |
| Micromoons of 2026 and 2027 | [Fred Espenak](https://astropixels.com/ephemeris/moon/fullapogee2001.html) | Same day |
| Phases of 1900 and 1950, for birthdays | US Naval Observatory | 3 minutes |

One eclipse differs in type. On 29 September 2042 the Moon only just misses the umbra in the NASA catalog and only just touches it here.

The app rounds distance to 100 km for this reason.

## Project layout

| Path | Contents |
| --- | --- |
| `src/astronomy/` | Civil dates and lunar calculations. No React and no rendering. |
| `src/viewer/` | The WebGL Moon: view geometry, shader and camera. Loaded on demand. |
| `src/thai/` | The Thai lunar calendar |
| `src/components/` | Calendars, controls, panels and star background |
| `src/moon-disc.ts`, `src/share-card.ts` | The Moon and the shared picture in Canvas 2D, without WebGL |
| `src/index.css` | Design tokens and page layouts |
| `scripts/build-textures.py` | Rebuilds the textures in `src/assets/` from the NASA originals |

To rebuild the textures, install [uv](https://docs.astral.sh/uv/) and run `uv run scripts/build-textures.py <download-dir>`. It downloads about 46 MB.

## Credits

- Moon colour and elevation: [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), NASA's Scientific Visualization Studio, from Lunar Reconnaissance Orbiter camera (LROC) and laser altimeter (LOLA) data. The colour map is desaturated, and the elevation map is converted to surface normals. NASA does not endorse this project.
- Calculations: [Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross, MIT License
- Thai lunar year types: [python-holidays](https://github.com/vacanza/holidays), MIT License
- Typeface: [Instrument Sans](https://github.com/Instrument/instrument-sans), SIL Open Font License 1.1

## License

[MIT](LICENSE)
