# MindsMoon

An interactive 3D lunar calendar for exploring the Moon and its phases on any day from 1 January 1998 to 31 December 2100. It runs entirely in the browser.

- 3D Moon lit for the selected date, with drag or arrow keys to rotate, scroll or pinch to zoom, and a reset to the view from Earth
- Monthly calendar and a yearly chart of 12 months by 31 days, both with phase illustrations
- Year slider, month and year selectors, previous and next buttons, and Today
- Phase name, illumination, Moon age, Earth–Moon distance, next full moon and next new moon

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

- Every daily value is calculated for 12:00 local time in the browser timezone.
- A day that contains the exact moment of a new moon, first quarter, full moon or last quarter takes that name. Other days take the name of the interval between them.
- "Next" full and new moons count from the start of the selected day, so a full moon that morning still shows.
- The Moon is drawn with lunar north up, as in most atlases. Observers near the equator or in the southern hemisphere see it tilted or upside down in the sky.

## Accuracy

[Astronomy Engine](https://github.com/cosinekitty/astronomy) does all the astronomy. The tests compare its output, and the lighting derived from it, with published data stored in `src/astronomy/reference-data.json`:

| Quantity | Reference | Tested tolerance |
| --- | --- | --- |
| Time of 247 principal phases in 1998, 2000, 2026, 2061 and 2100 | [US Naval Observatory](https://aa.usno.navy.mil/data/api) | 3 minutes |
| Illumination on 38 dates from 1998 to 2098 | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | 0.05 percentage points |
| Earth–Moon distance on the same dates | JPL Horizons | 75 km |
| Points facing Earth and the Sun on the same dates | JPL Horizons | 0.15° |

The app rounds distance to 100 km for this reason.

## Project layout

| Path | Contents |
| --- | --- |
| `src/astronomy/` | Civil dates and lunar calculations. No React and no rendering. |
| `src/viewer/` | The WebGL Moon: view geometry, shader and camera. Loaded on demand. |
| `src/components/` | Calendars, controls, information panel and star background |
| `src/index.css` | Design tokens and page layouts |
| `scripts/build-textures.py` | Rebuilds the textures in `src/assets/` from the NASA originals |

To rebuild the textures, install [uv](https://docs.astral.sh/uv/) and run `uv run scripts/build-textures.py <download-dir>`. It downloads about 46 MB.

## Credits

- Moon colour and elevation: [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), NASA's Scientific Visualization Studio, from Lunar Reconnaissance Orbiter camera (LROC) and laser altimeter (LOLA) data. The colour map is desaturated, and the elevation map is converted to surface normals. NASA does not endorse this project.
- Calculations: [Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross, MIT License
- Typeface: [Instrument Sans](https://github.com/Instrument/instrument-sans), SIL Open Font License 1.1

## License

[MIT](LICENSE)
