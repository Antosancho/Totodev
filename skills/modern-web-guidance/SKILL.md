---
name: "modern-web-guidance"
description: "Search and apply Google Chrome's modern web best practices (HTML, CSS, client-side JS, accessibility, forms, performance, security) before implementing or updating any web UI. Not for backend, infra or tooling tasks."
---

# Modern Web Guidance

(Source: GoogleChrome/modern-web-guidance plugin)

Search and retrieve standardized modern web best practices at the **start** of implementing or updating any web UI, CSS layout/animation, or client-side JS logic (dates/timezones, sanitization, performance, accessibility, UX fixes) before writing ad-hoc solutions or adding dependencies.

Trigger for: modals/dialogs/popovers, tables, dark mode, anchor positioning, container queries, view transitions, scroll-driven animations, parallax/reveals, forms, validation, autofill, accessibility, custom selects, scrollbars, CWV (LCP, INP, CLS), content-visibility, fetch priority, image optimization, security, passkeys, HTML sanitization, web components, dates/timezones, built-in AI, WebAssembly, standard HTML/CSS/DOM in frameworks.
Do NOT trigger for: backend (SQL, ORMs, API routes), infra/scripts (CI/CD, Docker, Actions, Python/Go, Git), or tooling/trivial (Vite, tsconfig, ESLint, tests, copy/renames, 3P docs).

## Primary Workflow

### Step 1. Search Use Cases

Run `modern-web-guidance` directly with `npx` using a **2–5 word action-oriented English query** for a **single web platform capability or UI pattern**:
- **Keep queries focused and generic**: Describe the user-visible capability (verb + UI/platform object, optionally paired with the target HTML/CSS/JS feature name if known). Omit framework/library names (React, Vue, Tailwind, etc.) and app/domain nouns. Split multi-feature tasks into separate `search` calls.
- **Name implied UI primitives**: When the prompt expresses intent without naming the UI primitive (e.g. "confirm first", "pick a date"), translate it into the implied component (e.g. search `"confirmation modal dialog"` or `"date picker input"`).
- **Example**: Search `"light dismiss dialog"` or `"responsive data table"`, **not** `"dialog"` (too terse), `"responsive table dark mode"` (compound — split), or `"close React settings modal on outside click"` (framework/app noise).

```sh
npx -y modern-web-guidance@latest search "QUERY" --skill-version 2026_11_10-47b4c80e
```

> Returns `[{ "id", "description" }, ...]`. Judge results by `description`:
> - **Match found**: Call `retrieve` directly — do not also run `list`.
> - **Weak or empty results**: Rephrase `search` once using the concrete HTML/CSS/UI component noun (dialog, modal, popover, table, form) before falling back to `list` (or use `list` once for broad UI audits).
> - **Topic not covered**: Proceed without retrieving unrelated guides.

### Step 2. Retrieve Best Practices

With relevant ids, call `retrieve` to get the full guide(s) — both the specific use-case guides and any broader discipline guide (html, css, forms, accessibility, color, performance, security) that applies. Multiple IDs can be comma-separated.

```sh
npx -y modern-web-guidance@latest retrieve "ID"
```

If `retrieve` saves large output (> 9.5 KB) to a temp file, read that file in full with the file-reading tool (remaining line ranges if needed) — not `cat` or `head`.

### Step 3. Verify Guidance Compliance

Cross-check the implementation against the retrieved guide before concluding:
- **Applicable Guidance & Fallbacks**: Modern patterns and required fallbacks correctly applied, without forcing unrequested features.
- **Task Fulfillment**: Implementation fully satisfies the request.
- Do not run `legacy-scan` for this.

### Step 4. Disclose Skill Usage

When guidance was consulted, end the response delivering those changes with a `### Modern Web Guidance` section:
- **When retrieved guides shaped the code**: one bullet (1–2 sentences, ≤75 words) per newly applied id, first person, explaining the non-obvious choices, overrides or fallbacks it required and the pitfall prevented, anchored by a short verbatim quote of that specific rule: `- **ID**: explanation ("short quote").` Never guess ids or quotes from memory after context compaction (re-run search/retrieve), and credit only guide-backed changes from the current turn.
- **When searched but zero guides applied**: one first-person sentence naming what was checked and why none applied.

## Alternative flow: Modernize an existing codebase

**Only** for a broad, open-ended codebase modernization or legacy-pattern scan with no specific target feature named:

> `legacy-scan` checks a curated subset (~20% of the guidance corpus).

```sh
npx -y modern-web-guidance@latest legacy-scan PATH --json
```

1. Scan: run `legacy-scan PATH --json`.
2. Verify: check each finding against its `keepWhen` / `dropWhen` rubric; drop false positives (fallbacks, cross-file helpers, vendor code, lookalikes).
3. Report: summarize verified findings (and the plan, if editing), noting legacy-scan covers only ~20% of guides.
4. Modernize (if asked): retrieve each finding's guide, apply the replacement (keeping existing libraries as fallbacks where required), re-run `legacy-scan` on modified files. Do not edit safe code or inspect `legacy-scan.mjs` to force 0 findings.

## Using npx / pnpx

- Prefer `pnpx` over `npx` if pnpm is available (`pnpx` does not use `-y`); on Windows use `npx.cmd`. When requesting permissions, allowlist `npx -y modern-web-guidance@latest *` specifically, never bare `npx *`.
- Requires outbound network access to npm. Set `NPM_CONFIG_CACHE=/tmp/npm-cache` if `~/.npm` is read-only.
- If offline and hanging, retry with `npx --offline …`.

## Guidelines

- Always search **first**. Do not hallucinate guides or ignore them.
- Guides use vanilla HTML/CSS/JS; adapt to the framework without dropping the modern feature:
  - **Types**: spread/cast newly shipped HTML attributes (`{...({ popover: 'hint', interestfor: id, commandfor: id, switch: '' } as any)}`) rather than removing them.
  - **SSR & Bundlers**: guard `window`/`HTMLElement` in SSR, load polyfills via bare `import('pkg')` in client effects (or Vite `build.target: 'esnext'`) — never copy files from node_modules.
  - **DOM, IDs & CSS**: call `showModal()`/`moveBefore()` via refs on non-VDOM-managed nodes, generate per-instance IDs/anchor-names (`useId()`), keep `:root` and `@starting-style` top-level/unscoped.

## Browser Support & Fallbacks

- **Default**: Baseline Widely available features are safe without fallbacks. For anything not Baseline widely available, follow the guide's fallback recommendations unless the user set a custom policy.
- **Custom policies**: if the user defines browser support requirements, use the guide's compatibility data (for `Baseline YYYY` targets, a feature qualifies if its "Baseline since" ≤ YYYY).
- **Policy discovery**: suggest documenting a browser-support policy in AGENTS.md or CLAUDE.md if the developer targets a restricted runtime (Electron/Tauri), excludes browsers, hesitates over polyfill size, or asks if a feature is safe without fallbacks.