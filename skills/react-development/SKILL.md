---
name: react-development
description: Build, refactor, review and debug React applications following the official react.dev guidance — components, JSX, props, state, hooks, effects, context, reducers, refs, forms and Actions, React 19 APIs, React Compiler, and TypeScript typing. Use this skill whenever the task involves React code in any form (.jsx/.tsx files, components, hooks, Vite/Next.js/React Router/Electron renderer apps), migrating a React codebase from JavaScript to TypeScript, choosing state structure, fixing re-render or useEffect bugs, reviewing React code for best practices, or setting up a new React project — even if the user only says "my component", "the frontend" or "this hook" without naming React.
---

# React Development (JavaScript → TypeScript)

Grounded in the official docs at https://react.dev/learn (Spanish: https://es.react.dev/learn).
Target: **React 19.x** with function components, hooks and TypeScript by default.
Before relying on a version-specific API, check the project's `package.json` (`react`, `react-dom`, `typescript`, `@types/react`). If the project is on React 18 or older, avoid React 19-only APIs (see `references/react19-and-compiler.md`) or propose the upgrade explicitly.

## How to work

1. **Read the context first.** Look at `package.json`, `tsconfig.json`, the bundler/framework config (Vite, Next.js, React Router, Electron Forge) and 1–2 existing components. Match the project's conventions (file naming, styling, state library, test runner) instead of imposing new ones.
2. **Decide JS or TS.** New code → TypeScript (`.tsx`) unless the project is plain JS and the user didn't ask to migrate. Migration requests → follow `references/typescript.md`.
3. **Design before coding** using the "Thinking in React" steps: break the UI into a component hierarchy → build a static version with props → find the *minimal* state → decide where state lives → add inverse data flow (callbacks).
4. **Write the code** following the rules below.
5. **Verify.** Run what exists: `tsc --noEmit`, `eslint .`, tests (`vitest`/`jest`), and the dev server build. Fix type and lint errors rather than silencing them.

## Reference files — read when relevant

| File | Read when |
|---|---|
| `references/typescript.md` | Typing props, state, events, refs, context, reducers, generics; migrating JS → TS; tsconfig |
| `references/state-and-effects.md` | Structuring state, lifting state, reducers + context, refs, effects, "you might not need an effect", custom hooks |
| `references/react19-and-compiler.md` | Actions, `useActionState`, `useOptimistic`, `useFormStatus`, `use`, ref as prop, `<Activity>`, `useEffectEvent`, React Compiler, upgrading from 18 |
| `references/project-setup.md` | New projects, folder structure, ESLint, testing, styling, data fetching, performance, accessibility, code-review checklist |

## Core rules (the non-negotiables from react.dev)

### Components & JSX
- Components are functions whose names start with a **capital letter**; return JSX. One main component per file (`export default` or a named export — follow the project).
- Never define a component *inside* another component: it gets a new identity every render and its state resets. Define it at top level and pass props.
- JSX: one root element (use `<>...</>`), close every tag, `className` not `class`, `htmlFor` not `for`, camelCase attributes, `{}` to escape into JavaScript, `style={{...}}` takes an object.
- Conditional rendering with `if`, `? :` or `&&`. Beware `{count && <X/>}` rendering `0` — use `{count > 0 && <X/>}`.
- Lists: `items.map(item => <Row key={item.id} .../>)`. Keys must be stable and unique among siblings and come from the data — **not** array indexes (unless the list never reorders) and **never** `Math.random()`.

### Purity
- Components and hooks must be **pure** during render: same inputs → same JSX, no mutation of props, state or pre-existing variables, no side effects (fetching, subscriptions, DOM, timers) in the render body.
- Side effects belong in **event handlers** first; use **effects** only to synchronize with external systems.
- StrictMode double-invokes renders and effects in development to surface impurity — fix the bug, don't remove StrictMode.

### State
- State is a snapshot per render; setters schedule a re-render. Use updater functions when the next value depends on the previous one: `setCount(c => c + 1)`.
- Treat state as **immutable**: copy objects/arrays (`{...obj, x}`, `[...arr, item]`, `arr.map`, `arr.filter`, `toSorted()`), never `push`, `splice`, or assign to fields. Immer (`use-immer`) is fine for deep updates.
- Keep state **minimal**: don't store what you can compute during render. Avoid redundant, duplicated or contradictory state (prefer a `status` union over several booleans).
- Lift state to the closest common parent when siblings need it; pass callbacks down.
- Reset state by changing `key`; state is tied to position in the tree.

### Hooks
- Call hooks only at the **top level** of components or custom hooks — never in conditions, loops, after early returns, or in regular functions.
- Custom hooks start with `use` and share *logic*, not state. Each call gets its own state.
- `useEffect` dependencies must list every reactive value used. Don't silence `react-hooks/exhaustive-deps`; restructure the code instead (see `references/state-and-effects.md`).

### Effects — reach for them last
Before writing `useEffect`, ask: *is this synchronizing with something outside React?* If not, you likely don't need it:
- Derived data → compute during render (or `useMemo` if measurably expensive and no Compiler).
- Responding to a user action → do it in the event handler.
- Resetting state on prop change → `key`.
- Data fetching → framework loader / TanStack Query / `use()` with a cached promise; if you must use an effect, handle cleanup and race conditions.
Every effect that subscribes, connects or sets timers must return a **cleanup**.

## Default style for new code

```tsx
import { useState } from 'react';

type Product = { id: string; title: string; price: number };

type ProductListProps = {
  products: Product[];
  onSelect: (id: Product['id']) => void;
};

export function ProductList({ products, onSelect }: ProductListProps) {
  const [query, setQuery] = useState('');
  const visible = products.filter(p =>
    p.title.toLowerCase().includes(query.toLowerCase()),
  ); // derived during render — no extra state, no effect

  return (
    <section>
      <label htmlFor="search">Search</label>
      <input id="search" value={query} onChange={e => setQuery(e.target.value)} />
      <ul>
        {visible.map(p => (
          <li key={p.id}>
            <button type="button" onClick={() => onSelect(p.id)}>
              {p.title} — {p.price.toFixed(2)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

Conventions illustrated: typed props via a `type`, destructured props, controlled input, derived values in render, stable keys, semantic HTML with labels, `type="button"`, callbacks named `onX` (props) / `handleX` (local handlers).

## Memoization
If the project uses the **React Compiler**, don't add `useMemo`/`useCallback`/`memo` by hand — the compiler handles it; keep existing ones unless they cause issues. Without the compiler, memoize only when there's a measured problem or a referential-identity requirement (effect deps, `memo` children). Profile with React DevTools first.

## When reviewing or debugging
Check, in order: hook rule violations → impure render / state mutation → missing or index keys → unnecessary effects and missing cleanups → redundant state → stale closures and dependency arrays → `any`/unsafe casts → accessibility. Explain *why* each issue matters (cite the react.dev concept) and give the corrected code.

## Output expectations
- Deliver complete, runnable files (imports included), typed, lint-clean.
- When changing existing code, keep the diff focused; don't rewrite unrelated parts.
- Point to the relevant react.dev page when explaining a concept, e.g. `https://react.dev/learn/you-might-not-need-an-effect`.
