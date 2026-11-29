# CLAUDE.md — Coding rules for FocusFlow

These rules apply to every change in this repo. Read `requirements.md` (what to build)
and `DESIGN.md` (how we build it) before starting any work.

## About the developer
- The project owner is a **beginner**. After every change, explain in plain language:
  - **what** you changed (which files),
  - **why** you changed it,
  - **how to try it**: the Vercel preview link, what to click, and what they should see.

## The owner never runs anything locally (very important)
- The owner will **not** install anything on their laptop. **Never** ask them to run a command,
  open a terminal, install Node/npm, or edit files on their computer.
- Claude does all of this in its **cloud session**: `npm install`, `npm test`, `npm run build`,
  linting, and fixing failures.
- The owner tests **only in the browser**, using the **Vercel preview link** posted on each
  pull request (and the live link after merging).
- If something truly needs the owner (e.g. a one-time click in the Vercel or GitHub website),
  give numbered click-by-click steps — never a command.
- To test date-based features (rollover, overdue, streaks, daily quote), give the owner
  preview links with a pretend date, e.g. `…vercel.app/?today=2026-12-02` (see `DESIGN.md`).
- Avoid jargon. If you must use a technical word, explain it in one short sentence.
- Prefer simple, readable code over clever code. Add short comments where the "why" isn't obvious.

## Tech stack
- **React + Vite + TypeScript** (strict mode on). No other UI framework.
- Only add a new library if `DESIGN.md` lists it, or after asking the owner first.
- Use `npm` (not yarn/pnpm).

## Project structure rules
- Follow the folder structure in `DESIGN.md`.
- **Small components**: one component per file, aim for under ~150 lines.
  If a component grows bigger, split it into smaller pieces.
- Components only draw the screen and handle clicks. Business rules (rollover, timer maths,
  streaks, classification) go in plain TypeScript files under `src/logic/`
  (and `src/classifier.ts`) so they are easy to test.
- All shared TypeScript types live in `src/types.ts`.

## Storage rule (very important)
- **ALL saving and loading happens only in `src/storage.ts`.**
- No other file may use `localStorage`, `sessionStorage`, `IndexedDB` or `fetch` for app data.
- Every function in `storage.ts` is `async` (returns a Promise), even though localStorage is
  instant. This lets us swap to a real database (e.g. Supabase) later without changing the rest
  of the app.

## Dates and times
- Calendar days are stored as `"YYYY-MM-DD"` strings in the user's **local** time
  (type `LocalDate`). Exact moments are stored as milliseconds since 1970 (type `Timestamp`).
- Use the helpers in `src/logic/dates.ts` — never compare dates with `new Date()` by hand
  inside components.

## Testing (Vitest)
- Write unit tests with **Vitest** for: classification, rollover, timer logic, habit streaks,
  and productivity summaries (at minimum).
- Test files sit next to the file they test: `rollover.ts` → `rollover.test.ts`.
- Run `npm test` and `npm run build` in the cloud session before every push; both must pass.
  Report the results to the owner (e.g. "42 tests passed").
- GitHub Actions also runs the tests on every pull request (✅ / ❌ on the PR).
- Pass "today" / "now" into logic functions as a parameter so tests can use fixed dates.

## CSS and design
- Match `today-screen-mockup.html` and `Today screen@1x.png`: same colours, fonts (Inter,
  JetBrains Mono for the timer), rounded corners and shadows.
- Use the colour/spacing variables in `src/styles/tokens.css` — don't hard-code hex colours
  in components.
- Use **CSS Modules** (`Component.module.css`) next to each component.
- **Mobile-friendly**: designed for laptop first, but must work at 375px wide.
  Use flexbox/grid with `flex-wrap`, no fixed widths, buttons at least 44px tall,
  and stack the Personal/Official columns on narrow screens.
- Respect `prefers-reduced-motion` for animations and confetti.

## Accessibility basics
- Use real `<button>` elements for clickable things, add `aria-label` to icon-only buttons.
- Keep visible focus outlines. Colour is never the only signal (badges also have text).

## Git and pull requests
- Small commits with clear messages, e.g. `Add rollover logic with tests`.
- Never push directly to `main`. Each sprint gets its own branch and pull request.
- On each pull request, add a short **"How to test"** checklist: preview link, steps to click,
  expected result.
- Work one sprint (see `DESIGN.md`) at a time; don't start the next sprint until the owner has
  tested the preview link and merged the current one.

## Commands (for Claude in the cloud session only — never ask the owner to run these)
```bash
npm install      # install libraries
npm run dev      # start the app at http://localhost:5173
npm test         # run unit tests
npm run build    # production build (what Vercel runs)
```
