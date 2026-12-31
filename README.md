<div align="center">

<img src="src/assets/mascot.webp" width="160" alt="The MindsMoon mascot, a smiling silver slime with a crescent crown">

# MindsMoon

**Explore the Moon across time.**

An interactive 3D lunar calendar for any day from 1900 to 2100.

[![Version](https://img.shields.io/github/package-json/v/namchokGithub/mindsmoon?color=536dfe&label=version)](package.json) [![Deploy](https://github.com/namchokGithub/mindsmoon/actions/workflows/deploy.yml/badge.svg?branch=release)](https://github.com/namchokGithub/mindsmoon/actions/workflows/deploy.yml) [![License](https://img.shields.io/github/license/namchokGithub/mindsmoon?color=8b93a7)](LICENSE)

[**Live demo**](https://namchokgithub.github.io/mindsmoon/) · [Getting started](#getting-started) · [Documentation](#documentation) · [Report an issue](https://github.com/namchokGithub/mindsmoon/issues)

<a href="https://namchokgithub.github.io/mindsmoon/"><img src="docs/images/moon.webp" alt="The explorer on 21 October 2026: a waxing gibbous Moon in 3D between its details and the calendar of the month"></a>

</div>

## Overview

Pick a date and see the Moon as it was, as it is, or as it will be. MindsMoon lights a 3D Moon, built from NASA imagery, for the exact moment you choose, and shows its phase, distance and place in the sky.

- **Calculated, not approximated.** [Astronomy Engine](https://github.com/cosinekitty/astronomy) does all the astronomy, and the tests compare it with data from NASA, JPL and the US Naval Observatory. See [Accuracy](#accuracy).
- **Private.** It runs entirely in the browser. There is no account, and the app sends nothing to a server.
- **For any screen.** The layout, controls and panels adapt to desktops and phones.

## Preview

| Orbit | Eclipse |
| :---: | :---: |
| <img src="docs/images/orbit.webp" alt="Orbit mode: the tilted path of the Moon around the Earth, with its nodes and the Earth's shadow"> | <img src="docs/images/eclipse.webp" alt="Eclipse mode: the Moon inside the umbra during the total lunar eclipse of 3 March 2026"> |
| **Zodiac** | **Surface** |
| <img src="docs/images/zodiac.webp" alt="Zodiac mode: a wheel of signs and constellations with the Moon and the Sun"> | <img src="docs/images/surface.webp" alt="Surface mode: the near side of the Moon with its seas and landing sites named"> |
| **Welcome** | **Thai lunar calendar** |
| <img src="docs/images/welcome.webp" alt="The welcome page: the mascot on top of a large Moon"> | <img src="docs/images/thai.webp" alt="The calendar with Thai lunar dates, holy days and the Buddhist Era year"> |

<div align="center">

<img src="docs/images/welcome-phone.webp" width="30%" alt="The welcome page on a phone"> <img src="docs/images/moon-phone.webp" width="30%" alt="The Moon on a phone, with playback in a dock at the bottom"> <img src="docs/images/eclipse-phone.webp" width="30%" alt="Eclipse mode on a phone">

</div>

## Key features

**Explore**

- A 3D Moon to rotate and zoom, seen from Earth or as it hangs in the sky of a chosen place
- Five modes on the same date: Moon, Orbit, Zodiac, Surface with 61 features, and Eclipse minute by minute
- Charts of the lunar cycle, and a Learn panel with five topics, animated drawings and sources

**Travel in time**

- Monthly calendar, a yearly chart of 12 months by 31 days, and a timeline of the year
- Playback by hour, day, week or month, at 1 to 8 steps per second
- Lunar events: principal phases, eclipses, perigee, apogee, supermoons and micromoons

**Make it yours**

- Moonrise, moonset, altitude and azimuth for your place
- Thai lunar dates, holy days and Buddhist Era years
- Birthday Moon, a comparison of two dates, and a PNG image or link to share
- Background music at 30% volume, which starts at the first click or key and can be turned off

## Tech stack

| Area | Built with |
| --- | --- |
| Interface | React 19, TypeScript, Tailwind CSS 4, Motion |
| 3D | Three.js, React Three Fiber, Drei |
| Astronomy | Astronomy Engine |
| Mascot | Lottie for Web |
| Build and test | Vite 8, Vitest, pnpm |
| Hosting | GitHub Pages through GitHub Actions |

## Getting started

Requires Node.js 22.12 or later and [pnpm](https://pnpm.io). There is nothing to configure: no environment variables, keys or backend.

```sh
git clone https://github.com/namchokGithub/mindsmoon.git
cd mindsmoon
pnpm install
pnpm dev
```

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the development server and opens the page |
| `pnpm test` | Runs the accuracy, date and timezone tests |
| `pnpm typecheck` | Checks the types only |
| `pnpm build` | Checks the types, then builds to `dist/` |
| `pnpm preview` | Serves `dist/` locally |

## Project structure

| Path                                    | Contents                                                            |
| --------------------------------------- | ------------------------------------------------------------------- |
| `src/astronomy/`                        | Civil dates and lunar calculations. No React and no rendering.      |
| `src/viewer/`                           | The WebGL Moon: view geometry, shader and camera. Loaded on demand. |
| `src/orbit/`                            | The 3D scene of the Sun, Earth and Moon. Loaded on demand.          |
| `src/surface/`                          | Lunar landforms, landing sites and the places of their labels       |
| `src/thai/`                             | The Thai lunar calendar                                             |
| `src/components/`                       | Calendars, controls, panels and star background                     |
| `src/moon-disc.ts`, `src/share-card.ts` | The Moon and the shared picture in Canvas 2D, without WebGL         |
| `src/index.css`                         | Design tokens and page layouts                                      |
| `scripts/build-mascot.py`               | Rebuilds the mascot in `src/assets/` from its Lottie file           |
| `scripts/build-textures.py`             | Rebuilds the textures in `src/assets/` from the NASA originals      |

<details>
<summary>Rebuild the textures, fonts and mascot</summary>

To rebuild the textures, install [uv](https://docs.astral.sh/uv/) and run `uv run scripts/build-textures.py <download-dir>`. It downloads about 49 MB. `uv run scripts/build-fonts.py <download-dir>` does the same for the fonts in `src/assets/fonts/`. `uv run scripts/build-mascot.py scripts/mascot/lottie-v2.json` takes the picture out of the mascot's Lottie file and stores it as WebP, which makes it a tenth of the size.

</details>

## Documentation

### Dates and times

Calendar days are calculated for 12:00 local time, and shared links open the same date in every timezone.

<details>
<summary>How dates, places and links work</summary>

- Calendar days are calculated for 12:00 local time in the browser timezone. Picking a day shows its noon. Playback and events can show any other time.
- A day that contains the exact moment of a new moon, first quarter, full moon or last quarter takes that name. Other days take the name of the interval between them.
- "Next" full and new moons count from the start of the selected day, so a full moon that morning still shows.
- Earth view draws the Moon from the centre of the Earth with lunar north up, as in most atlases. Sky view turns it as it appears from the chosen place, with the zenith up, even while it is below the horizon.
- The place defaults to a listed city in the browser timezone. In a timezone without one, the app asks for a place. Cities use their own timezone for moonrise and moonset. Typed or measured coordinates use the browser timezone.
- A shared link holds the date and clock time, such as `?date=2026-12-24&time=08:28`, and opens the same date in every timezone.

Preferences and the chosen place are kept in `localStorage`. The birth date is not stored. The app sends nothing to a server.

</details>

### Events

Every event is a calculated prediction, for past dates too. None is a record of an observation.

<details>
<summary>How supermoons and micromoons are defined</summary>

Astronomy has no official definition of a supermoon. This app calls a full moon a supermoon when its distance lies in the nearest 10% of the range between the neighbouring perigee and apogee. That is Richard Nolle's 90% rule, applied to each orbit as Fred Espenak does. A micromoon mirrors it, in the farthest 10%. Lists that use another definition differ.

</details>

### Modes

Every mode shows the same moment. The calendars, playback and the timeline of the year work in all of them. Astrology is labelled as traditional belief, not science, and one switch turns it off.

<details>
<summary>What is to scale, and what is an illustration</summary>

- **Orbit:** the path, its tilt, the nodes, the distances and the width of the Earth's shadow are calculated and to scale. The Earth and the Moon are drawn 10 times too large, and the Sun is only a direction. The shadow is not enlarged with them, because it would then swallow the Moon at full moons that have no eclipse. The Sun always stays on the right, and the grid on the ecliptic counts angles from it. The clouds, the glow of the air and the colours of the shadow are illustrations.
- **Zodiac:** the tropical signs are twelve equal parts of the ecliptic, counted from the March equinox. The constellations follow the official boundaries of the International Astronomical Union, so the two do not match. The ring marks where the ecliptic crosses each boundary. Inside the rings is a chart around the north pole of the ecliptic, with the traditional star figures at the real places of their stars and the Moon at its real latitude. The Sun and the Moon are drawn larger than they are. Positions are seen from the centre of the Earth.
- **Surface:** a selection of landforms and landing sites. Even light replaces sunlight unless you switch it back.
- **Eclipse:** the shadow, the Moon and its path are to scale, seen from the centre of the Earth. The small drawing of the Sun, Earth and Moon is a schematic. The contacts P1 to P4 are marked on the calculated path, and playback runs through the eclipse at 16 minutes a second. The colours of the shadows, the brightness of the Moon and the copper red of a total eclipse are illustrations, and the page says so.

The Learn panel explains the Moon in five topics, each with an animated drawing, its sources and a way into the matching mode. Zodiac mode and the Astrology part of that panel also describe what astrology says about the signs. This is traditional belief, not science, and is labelled so. One switch turns off the signs and everything about astrology.

</details>

### Thai lunar calendar

Thai lunar dates cover 1914 to 2029 and come from a published year table, not from the astronomical phase.

<details>
<summary>Range, sources and checks</summary>

Thai lunar dates come from a table of year types, not from the astronomical phase. The authorities decide which years gain a day or a month, so no formula is certain.

- **Range:** 1914 to 2029. Other dates are marked as not available.
- **Source:** the year table in [python-holidays](https://github.com/vacanza/holidays), based on the printed 1757–2157 almanac. It starts with 1914.
- **1998 to 2029:** the traditional Suriyayatra rules give the same date for every day, apart from 2014, which was published as a normal year. From 2030 the two sources disagree, by up to a month, so the app stops there. Buddhist holidays are also compared with published dates for every year from 2004 to 2027. Publications disagree on Asalha Bucha 2020, and the dates around it show that 5 July is right.
- **1914 to 1997:** the rules often put the extra day in another year, which moves some dates by a day, and they repeat month 8 in 1945 instead of 1944. Thai Wikipedia gives 99 births, ordinations and foundings before 1998 with both dates. On the days where the table and the rules differ, 25 match the table and one matches the rules. That one, in July 1945, is against the 100-year calendar of [myhora.com](https://myhora.com/calendar/thai-07-2488.aspx), which agrees with the table. Another 20 of the 99 fit neither, mostly by a whole month, and look like misprints. No official calendar of these years was found, so an old date can still be a day off.
- Asalha Bucha is named from 1958, when the Thai Sangha introduced it.
- Dates in 2028 and 2029 follow the almanac and are labelled as not yet announced.

</details>

### Accuracy

Phase times are tested to within 3 minutes of the US Naval Observatory, and all 459 lunar eclipses from 1900 to 2100 to within 5 minutes of the NASA catalog.

<details>
<summary>All quantities, references and tolerances</summary>

[Astronomy Engine](https://github.com/cosinekitty/astronomy) does all the astronomy. The tests compare its output, and the lighting derived from it, with published data stored in `reference-data.json`, `reference-events.json` and `reference-exploration.json` in `src/astronomy/`:

| Quantity                                                        | Reference                                                                  | Tested tolerance               |
| --------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------ |
| Time of 445 principal phases in nine years from 1900 to 2100    | [US Naval Observatory](https://aa.usno.navy.mil/data/api)                  | 3 minutes                      |
| Illumination on 74 dates from 1900 to 2098                      | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/)                         | 0.05 percentage points         |
| Earth–Moon distance on the same dates                           | JPL Horizons                                                               | 75 km                          |
| Points facing Earth and the Sun on the same dates               | JPL Horizons                                                               | 0.15°                          |
| All 459 lunar eclipses from 1900 to 2100                        | [NASA eclipse catalog](https://eclipse.gsfc.nasa.gov/lunar.html)           | 5 minutes, and type            |
| Perigees and apogees of 2026                                    | JPL Horizons                                                               | 45 minutes, 75 km              |
| Altitude and azimuth from 4 places on 7 dates                   | JPL Horizons                                                               | 0.02°, with refraction removed |
| Tilt of the Moon in the same skies                              | JPL Horizons                                                               | 0.05°                          |
| Moonrise and moonset on 10 occasions in 7 places                | US Naval Observatory                                                       | 2 minutes                      |
| Supermoons of December 2026 to February 2027                    | [NASA](https://science.nasa.gov/moon/supermoons/)                          | Same minute                    |
| Micromoons of 2026 and 2027                                     | [Fred Espenak](https://astropixels.com/ephemeris/moon/fullapogee2001.html) | Same day                       |
| Ecliptic longitude of the Moon on 74 dates from 1900 to 2100    | JPL Horizons                                                               | 0.025°                         |
| Ecliptic longitude of the Sun on the same dates                 | JPL Horizons                                                               | 0.01°                          |
| Constellations behind both on the same dates                    | JPL Horizons                                                               | Same constellation             |
| Tilt and node of the Moon's orbit on 25 dates                   | JPL Horizons                                                               | 0.02° and 0.2°                 |
| Nearest and farthest points of the drawn path in 2026           | JPL Horizons                                                               | 75 km                          |
| Lean of the Moon in the sky at 4 eclipses                       | JPL Horizons                                                               | 0.05°                          |
| Depth of all 459 lunar eclipses in the umbra                    | NASA eclipse catalog                                                       | 0.01 Moon widths               |
| Lengths of the eclipses, apart from grazing ones                | NASA eclipse catalog                                                       | 5 minutes, 3.5 in the umbra    |
| Contact times of four eclipses from 2025 to 2027                | NASA eclipse catalog                                                       | 2 minutes                      |
| Position of six landing sites                                   | [IAU Gazetteer](https://planetarynames.wr.usgs.gov/)                       | 0.02°                          |

Three eclipses differ in type. On 13 June 1900, 3 March 1988 and 29 September 2042 the Moon only just misses the umbra in the NASA catalog and only just touches it here.

The app rounds distance to 100 km for this reason.

</details>

### Interface and loading

<details>
<summary>The welcome</summary>

The page opens with a welcome over the explorer, which is already there underneath. Both share one 3D Moon: "Begin Exploration" or Escape sends the camera from one to the other. The welcome looks at the Moon from beside the line to Earth, so that its lit side shows on any date.

"Skip this next time" is kept in `localStorage`. The name in the header opens the welcome again. Links to a date go straight to the explorer. The mascot and its player load only with the welcome, and its picture stands in until then and when reduced motion is on.

</details>

<details>
<summary>On a phone</summary>

The page is as tall as the window, and only the information scrolls. The controls of time stay in a dock at the bottom, or beside the Moon when the phone lies on its side. Pull its handle up, or tap it, for the calendar. Music, Events and Share stay in the header, and the menu next to them holds the other tools. Panels rise from the bottom. Drag one by its header to make it taller or to close it.

</details>

<details>
<summary>How the Moon loads</summary>

When the finished 3D Moon is ready within 2 seconds, it simply appears. On a slower connection it comes in steps, and the page works from the first one.

1. `index.html` holds the page layout with a dark Moon, or the text of the welcome, which shows before any script has loaded.
2. The script brings a small picture of the surface with it, and draws the Moon with its real phase in Canvas 2D.
3. The 3D Moon loads and takes its place with the same picture and light.
4. Finer pictures and the relief download in the background and blend in. Wide screens then get a 4K version, if the 2K one took less than 3 seconds and data saving is off.

The percentage and the ring show bytes received. When the server gives no size, there is no percentage. If the 3D Moon takes longer than 6 seconds, you can keep the simple Moon, and the browser remembers that choice. The simple Moon also stays when WebGL is missing or a download fails.

Files in `/assets/` have a hash in their name, and `public/_headers` lets browsers keep them for a year.

</details>

### Deployment

A push to the `release` branch tests, builds and publishes the site through `.github/workflows/deploy.yml`. No other branch does.

<details>
<summary>Set up GitHub Pages</summary>

The repository needs these settings once:

1. In Settings, Pages, set the source to GitHub Actions.
2. In Settings, Environments, `github-pages`, allow deployments from the `release` branch. GitHub allows only the default branch at first.

GitHub Pages ignores `public/_headers`, so browsers check the files again after ten minutes.

</details>

<details>
<summary>Deploy to Cloudflare Pages instead</summary>

Connect the repository in the Cloudflare dashboard with these settings:

| Setting                | Value        |
| ---------------------- | ------------ |
| Build command          | `pnpm build` |
| Build output directory | `dist`       |

`public/_headers` sets long-lived caching for the hashed files in `/assets`. If the build image uses another major version of Node.js or pnpm, set the `NODE_VERSION` and `PNPM_VERSION` build variables to match `package.json`.

</details>

### Working on the code

[`AGENTS.md`](AGENTS.md) holds the architecture rules, conventions and testing policy.

## Credits

Created by [Namchok Singhachai](https://github.com/namchokGithub).

- Moon colour and elevation: [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), NASA's Scientific Visualization Studio, from Lunar Reconnaissance Orbiter camera (LROC) and laser altimeter (LOLA) data. The colour map is desaturated, and the elevation map is converted to surface normals. NASA does not endorse this project.
- Earth: [Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/), NASA Earth Observatory, July 2004, under the clouds of [The Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/), NASA Earth Observatory, 2002. The blue of the air is added.
- Lunar names, positions and sizes: [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/), International Astronomical Union and USGS Astrogeology
- Landing sites: Apollo from [NASA NSSDCA](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html), after Wagner et al., Icarus 283 (2017). Others from the mission articles on Wikipedia, which cite NASA and Lunar Reconnaissance Orbiter images. Luna 2 and Luna 9 are approximate.
- Star figures of the zodiac: [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn, BSD 3-Clause License, in `src/astronomy/constellation-lines.json`. The tests check every star against the official boundary of its constellation.
- Calculations: [Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross, MIT License
- Thai lunar year types: [python-holidays](https://github.com/vacanza/holidays), MIT License
- Music by [Dmitrii Kolesnikov](https://pixabay.com/users/the_mountain-3616498/?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=438391) from [Pixabay](https://pixabay.com/music//?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=438391)
- Mascot player: [Lottie for Web](https://github.com/airbnb/lottie-web), MIT License
- Typefaces: [Space Grotesk](https://github.com/floriankarsten/space-grotesk), [Inter](https://github.com/rsms/inter) and [Noto Sans Thai](https://github.com/notofonts/thai), SIL Open Font License 1.1, in the subsets of [Fontsource](https://fontsource.org)

## License

Released under the [MIT License](LICENSE). © 2026 Namchok Singhachai.
