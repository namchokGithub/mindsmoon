Shared instructions for AI coding agents working in this repository, regardless of the model or tool being used.

## AGENTS.md Maintenance

- On initialization, inspect the repository, README, dependency manifests, lockfiles, configuration files, and relevant documentation.
- Populate project-specific sections using verified information. Replace placeholders and omit categories that do not apply.
- Distinguish existing implementation from planned features. Never invent files, dependencies, commands, or policies.
- Keep project context concise and update it when relevant facts change, within the approved scope.
- Preserve shared rules and existing user-defined policies. Obtain explicit approval before changing behavioral, testing, or approval policies.
- Report unresolved information rather than guessing.

## Project Summary

- **Project:** MindsMoon
- **Description:** Client-side, single-page 3D lunar calendar covering 1998-01-01 to 2100-12-31. No backend, database, authentication, or routing.
- **Core Features (P1, implemented):** 3D Moon viewer, date navigation, monthly calendar, yearly calendar, lunar information panel.
- **P2, implemented:** Playback, lunar events, Thai lunar calendar, observer location, Birthday Moon, Compare Moons, Share My Moon.
- **Phones, implemented:** A page as tall as the window, with a compact header, information that scrolls, a timeline dock with the calendar in a tray, and bottom sheets with snap points.
- **Welcome, implemented:** Opening page with the mascot, over the explorer and with the same 3D Moon. Skipped by choice and by shared links.
- **P3, implemented:** Modes for Moon, Orbit, Zodiac, Surface and Eclipse, a lunar cycle chart, and astronomy and astrology information.

## Tech Stack

- **Language:** TypeScript (strict)
- **Framework & Build:** React 19, Vite
- **UI & Styling:** Tailwind CSS 4 (CSS-first configuration in `src/index.css`), Motion
- **3D:** Three.js, React Three Fiber, Drei
- **Astronomy:** Astronomy Engine
- **Mascot:** lottie-web (light SVG player), loaded only by `src/components/Mascot.tsx`
- **State Management:** React state in `src/App.tsx`, with preferences in `localStorage` through `src/preferences.ts`; no library
- **Testing:** Vitest
- **Package Manager:** pnpm
- **Deployment:** GitHub Pages, from the `release` branch only, through `.github/workflows/deploy.yml`. The build also works on Cloudflare Pages (build `pnpm build`, output `dist`).

## Commands

```text
pnpm install     # Install dependencies
pnpm dev         # Run locally
pnpm build       # Typecheck and build to dist/
pnpm preview     # Serve dist/ locally
pnpm test        # Run tests
pnpm typecheck   # Typecheck only
```

No lint or format tooling is configured.

- Use existing project scripts, tooling, package manager, and lockfile conventions.
- Respect project-specific testing and command restrictions.
- Do not deploy, publish, or run destructive commands without explicit approval, subject to the stricter Git Rules below.

## Project Structure

```text
src/
  astronomy/    # Civil dates, lunar and event calculations, observer sky, caches, reference data. No React or Three.js
  thai/         # Thai lunar calendar from a published year table
  surface/      # Lunar landforms and landing sites with their coordinates, and where their labels fit
  orbit/        # WebGL scene of the Sun, Earth and Moon. Lazy-loaded
  viewer/       # WebGL Moon: view geometry, shader, camera. Lazy-loaded
  components/   # Calendars, controls, information panels, sheets, star background
  assets/       # Generated textures, fonts and mascot. Rebuild with the scripts in scripts/, do not edit by hand
  App.tsx       # Owns the selected moment, playback, the mode and the open sheet
  modes.ts      # Exploration modes and the state of the surface explorer
  lessons.ts    # Texts, facts and sources of the About the Moon panel
  astrology.ts  # Traditional sign meanings. Belief, never used in a calculation
  use-pocket.ts # Whether the page is on a phone, and how it is held
  moon-disc.ts  # Canvas 2D Moon for sheets and the shared picture
  format.ts     # Display formatting
  index.css     # Design tokens and page layouts
public/         # Favicon and Cloudflare Pages headers
scripts/        # Texture, font and mascot build scripts (Python, run with uv)
```

## Architecture Rules

- Follow existing architecture, naming conventions, and established project patterns.
- Maintain separation of concerns, clear module boundaries, and appropriate dependency direction.
- Keep business logic independent of presentation and infrastructure where appropriate.
- Prefer simple, maintainable solutions over unnecessary abstractions.
- Reuse existing components, modules, and utilities before creating new ones.
- Keep related functionality together and create directories only when needed.
- Avoid circular dependencies and unnecessary coupling.
- Preserve backward compatibility unless explicitly required otherwise.
- Obtain approval before introducing new architectural patterns or performing major refactoring.
- Document significant architectural decisions and their trade-offs.

### Project-Specific Rules

- Use Astronomy Engine for every astronomical value. Never approximate phases with a fixed cycle.
- Calculate calendar days at 12:00 local time in the browser timezone.
- Keep one selected moment, an instant, in `src/App.tsx`. Derive the selected date and everything else from it. Picking a date selects its noon.
- Never derive Thai lunar dates from the astronomical phase. Outside the validated range, show that they are not available.
- Present events as calculations, never as observations.
- Label astrology as belief, keep it apart from calculated values, and show none of it while `preferences.astrology` is off.
- Say in the interface when a drawing is not to scale.
- Never send the place or birth date anywhere, or put them in a shared link or picture.
- Pass civil dates as `CalendarDate`, not `Date`. Convert to an instant only through `localInstant`.
- Keep `src/astronomy/` free of React, Three.js, and formatting.
- Use WebGL only for the main Moon and the orbit scene, and mount only the scene of the current mode. Draw every other Moon with SVG or Canvas 2D.
- Keep the 3D canvas on `frameloop="demand"` and stop requesting frames once motion settles.
- Keep Three.js out of the main bundle. Only modules under `src/viewer/` and `src/orbit/` that load on demand may import it.
- Show loading progress only from bytes received, never estimated. Keep the layout and ring in `index.html` the same as in `MoonStage` and `MoonPlaceholder`, and its welcome the same as in `Welcome`.
- Style for phones with the `pocket` variant, and use `usePocket` only for what CSS cannot do. Both must describe the same window. Never let the stage remount between layouts.
- Keep touch targets on phones at least 44px, except days of the calendars where the window is too narrow.
- Respect `prefers-reduced-motion` in both Motion and the 3D viewer.
- Build every control as a custom component. Do not use native `<select>`, `<input>`, or `title` tooltips; use `Picker`, `DateField`, `YearTimeline`, `Sheet`, and the `tooltip` utility, and keep their keyboard and ARIA support.
- Use the text roles (`type-*`) and sizes in `src/index.css`, never a size or font of your own. Mark Thai text with `lang="th"`.
- Use the design tokens in `src/index.css`. Reserve the accent color for selected and active states (`celestial` on the zodiac wheel), and keep the lunar surface in natural grayscale.

## Working Conventions

- Inspect relevant code and documentation before proposing changes.
- Think independently, identify risks, and explain significant assumptions and trade-offs.
- Small, low-risk changes with an obvious fix (for example cosmetic UI tweaks, typo fixes, or a local change in one or two files) may be made without prior approval; report them in the completion summary.
- For anything larger or riskier — multi-module changes, architectural or behavioral changes, native input/focus/IME logic, dependency additions, or policy changes — present the proposed scope and wait for explicit approval before making changes.
- Read-only inspection and analysis may be performed to prepare a recommendation.
- Once a scope is approved, proceed within that scope without requesting repeated approval.
- Ask before expanding scope or taking consequential actions not already approved, including destructive operations, dependency additions, and changes to external services or data outside the workspace.
- Ask for clarification when requirements, authority, access, or consequences are unclear. Do not force workarounds that change the requested outcome.
- Seek collaboration when it materially improves confidence.
- Prefer evidence and verification over assumptions. Acknowledge mistakes concisely and focus on resolving them.

## Scope Control

- Implement only what is required by the approved task.
- Prefer the smallest change that fully solves the problem, without sacrificing correctness or maintainability.
- Address root causes rather than hiding symptoms.
- Avoid unrelated refactoring, formatting, speculative features, and unnecessary restructuring.
- Preserve existing functionality and unrelated user changes.
- Report unrelated issues separately instead of fixing them without approval.

## Dependency Rules

- Verify installed dependencies against project manifests and lockfiles before use. Do not assume planned dependencies are installed.
- Prefer native APIs or existing dependencies when equally effective.
- Prefer established, well-maintained libraries over complex custom implementations; do not minimize dependency count at the expense of quality.
- Evaluate new dependencies based on security, maintainability, performance, bundle size where relevant, compatibility, and development cost.
- Explain benefits and trade-offs and obtain approval before adding or installing new dependencies.

## Security & Data Safety

- Never expose secrets, credentials, or sensitive data in code, logs, or responses.
- Do not hardcode credentials or bypass authentication and authorization checks.
- Validate untrusted input at appropriate boundaries.
- Do not access or modify production data without explicit approval.
- Avoid destructive operations and unsafe workarounds. Report security risks discovered during work.

## Agent & Skill Usage

- Use relevant available skills when applicable; avoid loading unrelated skills unnecessarily.
- All skills, plugins, playbooks, and subagents must respect this repository's instructions and approved scope.
- Do not bypass approval, testing, dependency, Git, security, or deployment policies.
- Avoid combining overlapping workflow orchestrators unless explicitly requested.
- Delegate independent tasks to subagents when beneficial; avoid unnecessary delegation for simple tasks.
- Give subagents clear scope, relevant context, and applicable project rules.
- Subagents may execute delegated work within the parent's approved scope without requesting separate approval.
- Escalate scope changes and unresolved risks to the parent.
- Verify subagent results before integrating changes.
- The parent agent is responsible for the final result.

## Testing & Verification

- Follow the project-specific testing policy and command restrictions.
- Test only what is necessary based on the scope and impact of the changes.
- Prioritize testing business logic, critical functionality, and affected behavior.
- Do not add or run automated tests for UI-only changes, such as styling, layout, or cosmetic adjustments.
- Run only relevant tests covering modified code and affected functionality.
- Do not run the full test suite unless changes have widespread impact or the user explicitly requests it.
- Run linting, type checking, and builds only when relevant to the changes.
- Do not weaken or remove tests merely to make changes pass.
- Never claim successful verification without evidence.
- Report failed, skipped, or unavailable checks with reasons.

### Project Testing Policy

- Cover date boundaries, leap years, lunar phases, events, the Thai calendar, observer values, timezone handling, and accuracy across the supported range with Vitest.
- Compare astronomical results with independent published data (`reference-data.json`, `reference-events.json` and `reference-exploration.json` in `src/astronomy/`, from USNO, JPL Horizons and NASA), not with values produced by the code under test.
- Tests run offline and touch no external systems.

## Documentation & Progress Tracking

- Keep affected documentation consistent with implementation when behavior, interfaces, architecture, or configuration changes.
- Follow existing progress tracking and completion-log conventions, if applicable.
- Do not create unnecessary documentation files or invent progress tracking requirements.

### Project Documentation Policy

- Keep `README.md` current for setup, deployment, accuracy tolerances, and asset attribution.
- No progress log or changelog is kept.

## Git Rules

- Preserve existing staged, unstaged, and untracked user changes. Do not stage unrelated changes.
- Never run `git commit` unless explicitly requested.
- Never run `git push` (including branches, tags, and force pushes) or create remote releases. Provide the exact command or instructions for the user instead.
- Do not rewrite Git history or perform destructive Git operations without explicit approval.
- Never add AI or agent attribution to commits, tags, pull requests, or release notes (including `Co-Authored-By` trailers or generated-by notices).
- Never create, merge, or publish pull requests without explicit approval.

### Commit Message

- Use Conventional Commits: `<type>(<scope>): <summary>` (omit scope when not identifiable).
- Include a ticket reference when applicable, following the project's convention. Do not invent ticket references.
- Keep the subject line within 100 characters.
- Describe the actual purpose and impact of the change, not incidental syntax or whitespace noise. Use an appropriate type for intentionally formatting-only changes.
- When asked to generate a message for an upcoming commit, inspect Git status first. If staged changes exist, use only staged changes; otherwise inspect relevant unstaged changes and new files. Never mix staged and unstaged changes for a staged commit message.
- When suggesting a message at task completion, describe only changes made for the current task, excluding unrelated user changes, regardless of staging state.

Example: `fix(sync): preserve local drafts until remote writes succeed`

## Task Completion

After completing an implementation task:

- Summarize what changed and list important files affected.
- Report verification results, including failed or skipped checks and reasons.
- Mention unresolved issues, limitations, follow-up work, and significant assumptions or decisions.
- Suggest one concise Git commit message when code or other repository changes were made, following Git Rules. Do not commit automatically.

Subagents must report their results to the parent agent without suggesting a Git commit message.

The parent agent is responsible for reviewing the combined changes and providing the final summary, verification results, and suggested commit message.
