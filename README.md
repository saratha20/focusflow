# FocusFlow

A personal to-do web app with a task pool, Personal/Official focus lists, a focus timer
with celebrations, habits and productivity tracking.

- What to build: [`requirements.md`](requirements.md)
- How it's built: [`DESIGN.md`](DESIGN.md)
- Coding rules: [`CLAUDE.md`](CLAUDE.md)

Every pull request gets a Vercel preview link for testing in the browser.

## Testing in the browser

- **Preview link:** Vercel posts one on every pull request. Each new push updates it.
- **Live link:** updated automatically when a pull request is merged into `main`.
- **Test mode (preview links only):** add `?today=YYYY-MM-DD` to the address, e.g.
  `…vercel.app/?today=2026-12-25`, to make the app pretend it is that day. A yellow strip shows
  while it's on. The live link ignores it. Test mode keeps its **own separate data**, so moving
  through pretend days never changes your real tasks.
- Your data is saved only in the browser you use, so a preview link and the live link each keep
  their own separate data.
