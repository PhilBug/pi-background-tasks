---
name: sync-upstream
description: "Sync this pi-background-tasks fork with upstream/main. Use when pulling upstream updates, rebasing fork patches, or retiring a fork patch that landed upstream."
---

# Sync upstream

Rebase this fork (`origin`: `PhilBug/pi-background-tasks`) onto `upstream/main` (`ismailsaleekh/pi-background-tasks`), rebuild committed artifacts, restore runtime-only `node_modules`, and verify live in Pi.

## Steps

1. **Inspect the delta.** Run `git fetch upstream`, verify a clean working tree, and inspect `git log --oneline upstream/main..HEAD` plus `git log --oneline HEAD..upstream/main`. If `HEAD..upstream/main` is empty, stop and report that the fork is current.
2. **Audit every fork commit against upstream.** Classify every commit in `upstream/main..HEAD` as _keep_ or _drop_:
   - _Drop_ any patch whose fix or model policy now exists in `upstream/main`.
   - _Keep_ patches still missing upstream (including this skill).
   - If every code patch is now upstream and published on npm, note that the user can return to `npm:pi-background-tasks` instead of maintaining the fork.
3. **Rebase onto `upstream/main`.** Rebase `main` onto `upstream/main` (use interactive rebase when dropping absorbed commits). When conflicts hit committed build or doc artifacts (`dist/`, generated `docs/`), resolve `src/` and `tests/` first and regenerate artifacts in step 4.
4. **Build and pass every repo gate.**
   - Install full build/test dependencies: `npm ci`.
   - Run in order:
     ```bash
     npm run build:runtime
     npm run docs:generate
     npm run docs:verify
     npm run typecheck
     npm run payload:check
     npx tsx --test tests/unit/anthropic-attribution.test.ts
     ```
   - Fold any regenerated `dist/` or `docs/` diffs into the corresponding fork commit so every gate passes and `git status` is clean.
5. **Restore runtime-only `node_modules`.** Run:
   ```bash
   npm ci --omit=dev --omit=peer
   ```
   **Mandatory before Pi runs:** `~/.pi/agent/settings.json` loads this checkout directly. Full `npm ci` installs older `@earendil-works/pi-*` devDependencies into local `node_modules/`, shadowing Pi's host SDK and failing Anthropic attribution with `pi_anthropic_attribution_transcript_unsupported`. Keep only runtime `dependencies` from `package.json` in `node_modules/`. Confirm `node_modules/@earendil-works` is absent or empty (also restore it if you abort after step 4).
6. **Verify live in Pi.** For every Anthropic model patched by the fork (for example `claude-haiku-5-5`), run:
   ```bash
   pi -p --no-session --provider anthropic --model <model-id> "Do not call any tools. Reply with just: ok"
   ```
   Done when Pi responds cleanly with tools enabled and zero startup or attribution errors.
7. **Push to `origin` and report.** Push with `git push --force-with-lease origin main`. Report upstream commits pulled, fork commits kept or dropped, verification results, and remind the user to run `/reload` in open Pi sessions.
