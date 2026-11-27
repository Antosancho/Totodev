# React 19 APIs and the React Compiler

Docs: https://react.dev/reference/react · https://react.dev/learn/react-compiler · https://react.dev/blog
Check the installed version first (`npm ls react`). Everything here needs React 19+; items marked 19.2 need ≥ 19.2.

## Contents
1. Actions and forms
2. `use`
3. Ref and context changes
4. Document metadata and resources
5. `<Activity>` and `useEffectEvent` (19.2)
6. React Compiler
7. Upgrading from React 18

## 1. Actions and forms
An **Action** is an async function run inside a transition; React tracks pending state, errors and optimistic updates.

```tsx
import { useActionState } from 'react';

type FormState = { error: string | null };

async function saveName(prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get('name') ?? '');
  if (!name) return { error: 'Name is required' };
  await api.updateName(name);
  return { error: null };
}

export function NameForm() {
  const [state, formAction, isPending] = useActionState(saveName, { error: null });
  return (
    <form action={formAction}>
      <input name="name" />
      <button disabled={isPending}>{isPending ? 'Saving…' : 'Save'}</button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
```

- `<form action={fn}>` calls `fn(formData)` and resets uncontrolled fields on success.
- `useFormStatus()` (from `react-dom`) gives `pending` to a child component (e.g. a SubmitButton) without prop drilling.
- `useOptimistic(state, updateFn)` shows the expected result immediately and reverts if the Action fails.
- `useTransition` → `startTransition(async () => {...})` for non-form async updates with `isPending`.
- Server Functions (`'use server'`) only apply in frameworks with React Server Components (Next.js App Router, etc.).

## 2. `use`
`use(promise)` suspends until resolved; `use(context)` reads context and, unlike hooks, can be called conditionally. The promise must be **cached/stable** (created by a framework, a cache, or a parent) — never create it during render. Wrap with `<Suspense fallback>` and an Error Boundary.

## 3. Refs and context
- `ref` is a normal prop for function components; `forwardRef` is unnecessary in new code.
- Ref callbacks may return a cleanup function.
- `<Context value={…}>` can replace `<Context.Provider value={…}>`.
- `useDeferredValue(value, initialValue)` accepts an initial value.

## 4. Metadata and resources
- `<title>`, `<meta>`, `<link>` rendered anywhere are hoisted to `<head>`.
- Stylesheets with `precedence` and async scripts are deduplicated.
- `preload`, `preinit`, `prefetchDNS`, `preconnect` from `react-dom`.

## 5. React 19.2 additions
- **`<Activity mode="visible" | "hidden">`**: hide part of the UI while preserving its state and deferring its updates (tabs, back-navigation, pre-rendering) — alternative to conditional rendering that unmounts.
- **`useEffectEvent`**: extract non-reactive logic from effects (see `state-and-effects.md` §8). Requires `eslint-plugin-react-hooks` v6+ to be recognised.
- `cacheSignal` (Server Components) and Performance Tracks in Chrome DevTools.

## 6. React Compiler
- Build-time tool (stable 1.0) that auto-memoizes components and hooks, making most manual `useMemo`/`useCallback`/`React.memo` unnecessary.
- Works with React 17+ (17/18 need `react-compiler-runtime`). Requires code that follows the Rules of React — impure code is skipped, not broken.
- Vite setup:

```bash
npm i -D babel-plugin-react-compiler@latest
```
```ts
// vite.config.ts
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react({ babel: { plugins: ['babel-plugin-react-compiler'] } })],
});
```
  Next.js: `reactCompiler: true` in `next.config`. Expo/React Native: supported via Babel.
- Lint with `eslint-plugin-react-hooks` (recent versions include the compiler rules in the `recommended` config).
- Adopt incrementally: `compilationMode: 'annotation'` + `'use memo'` directive, or opt out a file/function with `'use no memo'`.
- Verify in React DevTools ("Memo ✨" badge).

## 7. Upgrading 18 → 19 (checklist)
1. Upgrade to 18.3 first and fix its deprecation warnings.
2. `npm i react@^19 react-dom@^19 @types/react@^19 @types/react-dom@^19`.
3. Run codemods: `npx codemod@latest react/19/migration-recipe` and `npx types-react-codemod@latest preset-19 ./src`.
4. Removed: `ReactDOM.render`/`hydrate` (use `createRoot`/`hydrateRoot`), string refs, legacy context, `propTypes` and `defaultProps` on function components, `react-test-renderer/shallow`, `ReactDOM.findDOMNode`.
5. `useRef` requires an argument; ref callbacks must not implicitly return values.
6. Test thoroughly; check third-party libraries' peer deps.
