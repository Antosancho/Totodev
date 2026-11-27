# Project setup, tooling and quality

Docs: https://react.dev/learn/creating-a-react-app · https://react.dev/learn/build-a-react-app-from-scratch · https://react.dev/learn/editor-setup

## Contents
1. Starting a project
2. Folder structure
3. Linting and formatting
4. Testing
5. Styling
6. Data fetching and routing
7. Performance
8. Accessibility
9. Code-review checklist

## 1. Starting a project
- **Full-stack / routing-heavy apps**: a framework recommended by react.dev — Next.js (App Router), React Router (framework mode), Expo for native.
- **SPA, internal tools, Electron renderers**: Vite `react-ts` template.
- Create React App is deprecated — don't start new projects with it; migrate existing ones to Vite or a framework.
- Mount: `createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)`.

## 2. Folder structure (feature-based, scale-friendly)
```
src/
  app/            # App root, providers, router
  features/
    orders/
      components/ # OrderTable.tsx, OrderRow.tsx
      hooks/      # useOrders.ts
      api.ts      # fetchers + zod schemas
      types.ts
      index.ts    # public surface of the feature
  components/ui/  # shared, presentational (Button, Modal)
  hooks/          # cross-feature hooks
  lib/            # utils, api client, formatters
  types/
```
Colocate tests (`OrderTable.test.tsx`) and styles next to the component. Use path aliases (`@/…`) configured in both `tsconfig` and the bundler.

## 3. Linting and formatting
- ESLint flat config with `typescript-eslint`, `eslint-plugin-react-hooks` (recommended), `eslint-plugin-react-refresh` (Vite), `eslint-plugin-jsx-a11y`.
- Prettier for formatting; don't fight it with ESLint style rules.
- Scripts: `"typecheck": "tsc --noEmit"`, `"lint": "eslint ."`, `"test": "vitest"`.

## 4. Testing
- Vitest (Vite projects) or Jest + **React Testing Library** + `@testing-library/user-event`.
- Test behaviour as the user sees it: query by role/label/text (`getByRole('button', { name: /save/i })`), not implementation details or internal state.
- Mock network with MSW. Use `findBy*` / `waitFor` for async UI.
- E2E: Playwright.

```tsx
it('adds a todo', async () => {
  const user = userEvent.setup();
  render(<TodoApp />);
  await user.type(screen.getByLabelText(/new todo/i), 'Buy milk');
  await user.click(screen.getByRole('button', { name: /add/i }));
  expect(screen.getByText('Buy milk')).toBeInTheDocument();
});
```

## 5. Styling
React doesn't prescribe CSS. Common choices: CSS Modules, Tailwind CSS, vanilla-extract, styled-components. Use `className`; use `style` only for dynamic values. Follow the existing choice.

## 6. Data fetching and routing
- Server state → TanStack Query (or the framework's loaders / Server Components). Handle loading, error and empty states explicitly.
- Validate API responses (zod/valibot) at the boundary.
- Routing → React Router or the framework router; code-split routes with `lazy()` + `<Suspense>`.
- Wrap risky subtrees in Error Boundaries (`react-error-boundary`).

## 7. Performance
1. Measure first: React DevTools Profiler, Chrome Performance (React tracks in 19.2).
2. Common wins: keep state as local as possible; split contexts; stable keys; virtualize long lists (`@tanstack/react-virtual`); lazy-load heavy routes/components; `useDeferredValue`/`useTransition` for expensive updates.
3. Memoization: React Compiler, or targeted `memo`/`useMemo`/`useCallback` where profiling shows benefit.
4. Avoid creating components inside components and inline object/array literals as props to memoized children (when no compiler).

## 8. Accessibility
Semantic elements (`button`, `nav`, `main`, `label`), every input labelled, keyboard reachable, visible focus, `alt` on images, `aria-*` only when semantics are insufficient, announce async errors with `role="alert"`. Lint with `jsx-a11y`.

## 9. Code-review checklist
- [ ] Hooks only at top level; custom hooks named `use…`
- [ ] Render is pure; no state/props mutation
- [ ] Keys stable and from data
- [ ] No unnecessary effects; every subscription has cleanup; fetches handle races
- [ ] State minimal, no duplicated/derivable state, status unions instead of boolean soup
- [ ] Dependency arrays complete, no lint suppressions
- [ ] Props typed, no `any`, no unchecked casts; exhaustive switches
- [ ] Loading / error / empty states handled
- [ ] Accessible markup and labels
- [ ] Tests cover user-visible behaviour
- [ ] No components defined inside components
- [ ] Secrets not shipped to the client; user HTML not injected via `dangerouslySetInnerHTML` without sanitizing
