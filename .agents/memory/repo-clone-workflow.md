---
name: repo-clone-workflow
description: How to do a literal "pin to pin" clone of an external GitHub repo into this monorepo's artifact system.
---

When asked to replicate an external repo exactly (not redesign/rebuild), `git clone` it to `/tmp` and diff its scaffold files against a freshly `createArtifact`-scaffolded twin before overwriting anything.

**Why:** `createArtifact` (react-vite) already generates boilerplate (App.tsx, main.tsx, index.css, tsconfig, base vite.config.ts) that is often byte-identical to what the source repo's own scaffold produced. Diffing first avoids clobbering platform-managed pieces and reveals the *real* deltas (e.g. an extra Vite plugin, extra runtime deps) that must be preserved from source rather than reinvented.

**How to apply:** Create the artifact(s) first via the normal flow, read the new scaffold, diff against source file-by-file, then `cp -r` only source's `src/`, `public/`, and any genuinely different config files (package.json, vite.config.ts) over the scaffold. Keep root-level workspace files (root package.json, pnpm-workspace.yaml) from the *current* workspace, not source, since they may carry platform-required deps (e.g. `@replit/connectors-sdk`) — diff and merge deltas manually instead of overwriting wholesale.

A pre-existing type error in the source repo (e.g. wrong drizzle-orm `eq()` overload) is not a bug to fix during a literal clone — verify it exists in source too (same dependency versions) before treating it as introduced-by-copy, and leave it as-is if the build tool (e.g. esbuild) doesn't type-check.
