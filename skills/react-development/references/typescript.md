# React + TypeScript

Official guide: https://react.dev/learn/typescript

## Contents
1. Setup & tsconfig
2. Typing components and props
3. Typing hooks
4. Events and DOM
5. Context and reducers
6. Generics and polymorphism
7. Migrating a JS codebase to TS
8. Anti-patterns

## 1. Setup & tsconfig

```bash
npm create vite@latest my-app -- --template react-ts   # new app
npm i -D typescript @types/react @types/react-dom       # existing app
```

Recommended `compilerOptions` (Vite-style app):

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",            // no `import React` needed
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,  // forces `import type`
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

Keep `@types/react` and `@types/react-dom` on the same major as `react`.

## 2. Components and props

```tsx
type ButtonProps = {
  variant?: 'primary' | 'secondary';      // union instead of string
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;              // anything renderable
};

export function Button({ variant = 'primary', disabled = false, onClick, children }: ButtonProps) {
  return <button className={variant} disabled={disabled} onClick={onClick}>{children}</button>;
}
```

- Prefer typing the props parameter directly over `React.FC` (no implicit children, clearer generics).
- `type` vs `interface`: either works; be consistent with the codebase. `type` is handier for unions.
- Children: `React.ReactNode` (most permissive), `React.ReactElement` (a single element only).
- Style: `React.CSSProperties`.
- Extend native elements with `React.ComponentProps<'button'>` (or `ComponentPropsWithoutRef`/`WithRef`):

```tsx
type IconButtonProps = React.ComponentProps<'button'> & { icon: React.ReactNode };
export function IconButton({ icon, children, ...rest }: IconButtonProps) {
  return <button {...rest}>{icon}{children}</button>;
}
```

- Reuse another component's props: `React.ComponentProps<typeof Button>`.
- Discriminated unions for mutually exclusive props:

```tsx
type Props =
  | { mode: 'link'; href: string }
  | { mode: 'button'; onClick: () => void };
```

- React 19: `ref` is a regular prop for function components — type it as `ref?: React.Ref<HTMLInputElement>`; `forwardRef` is no longer needed.

## 3. Hooks

```tsx
const [count, setCount] = useState(0);                       // inferred number
const [user, setUser] = useState<User | null>(null);          // explicit when initial is null
type Status = 'idle' | 'loading' | 'success' | 'error';
const [status, setStatus] = useState<Status>('idle');

const inputRef = useRef<HTMLInputElement>(null);              // DOM ref → RefObject<HTMLInputElement | null>
const intervalId = useRef<number | null>(null);               // mutable value ref

const total = useMemo(() => items.reduce((s, i) => s + i.price, 0), [items]);
const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setText(e.target.value), []);
```

Custom hooks: return a tuple `as const` or an object:

```tsx
export function useToggle(initial = false) {
  const [on, setOn] = useState(initial);
  const toggle = useCallback(() => setOn(o => !o), []);
  return [on, toggle] as const;
}
```

## 4. Events and DOM

| Event | Type |
|---|---|
| input/select/textarea change | `React.ChangeEvent<HTMLInputElement>` |
| form submit | `React.FormEvent<HTMLFormElement>` |
| click | `React.MouseEvent<HTMLButtonElement>` |
| key | `React.KeyboardEvent<HTMLInputElement>` |
| focus | `React.FocusEvent<HTMLInputElement>` |

Inline handlers infer types automatically; annotate when the handler is declared separately. Handler-prop shorthand: `React.ChangeEventHandler<HTMLInputElement>`.

## 5. Context and reducers

```tsx
type Theme = 'light' | 'dark';
const ThemeContext = createContext<Theme | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (ctx === null) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
// React 19: <ThemeContext value={theme}>…</ThemeContext>  (Provider still works)
```

Reducer with discriminated-union actions:

```tsx
type State = { items: Item[]; status: 'idle' | 'loading' | 'error' };
type Action =
  | { type: 'added'; item: Item }
  | { type: 'removed'; id: string }
  | { type: 'failed' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'added':   return { ...state, items: [...state.items, action.item] };
    case 'removed': return { ...state, items: state.items.filter(i => i.id !== action.id) };
    case 'failed':  return { ...state, status: 'error' };
    default: {
      const _exhaustive: never = action;   // compile error if a case is missing
      return state;
    }
  }
}
```

## 6. Generics

```tsx
type ListProps<T> = {
  items: T[];
  getKey: (item: T) => string | number;
  renderItem: (item: T) => React.ReactNode;
};
export function List<T>({ items, getKey, renderItem }: ListProps<T>) {
  return <ul>{items.map(i => <li key={getKey(i)}>{renderItem(i)}</li>)}</ul>;
}
```

In `.tsx`, generic arrow functions need `<T,>` to avoid JSX ambiguity.

## 7. Migrating JS → TS (incremental)

1. Install `typescript`, `@types/react`, `@types/react-dom`; add `tsconfig.json` with `"allowJs": true`, `"checkJs": false`, `"strict": false` at first.
2. Make the build pass with TS present (Vite/Next handle `.tsx` natively; Electron Forge Vite plugin too).
3. Rename leaf files first (utils, types, small components) `.js → .ts`, `.jsx → .tsx`. Work upward toward pages/app root.
4. Create `src/types/` for shared domain types (API responses, entities). Validate external data at the boundary (e.g. `zod`) and infer types from schemas.
5. Replace `PropTypes` with prop types; remove `prop-types` when done. Replace `defaultProps` on function components with default parameter values (removed for function components in React 19).
6. Turn on `strict: true` (or `strictNullChecks` first), fix errors file by file. Then `noUncheckedIndexedAccess`.
7. Remove `allowJs` when no `.js/.jsx` remain. Add `tsc --noEmit` to CI and lint with `typescript-eslint`.

Tactics: annotate function boundaries (props, params, returns of exported functions) and let inference do the rest. Use `unknown` + narrowing instead of `any`. Leave `// TODO(ts)` comments for real gaps rather than blanket `any`.

## 8. Anti-patterns
- `any` / `as` casts to silence errors → narrow with type guards or fix the type.
- Non-null `!` on refs during render → check for `null`, or access refs only in handlers/effects.
- Typing `useState([])` without a generic → becomes `never[]`; write `useState<Item[]>([])`.
- Enums → prefer string-literal unions or `as const` objects.
- Duplicating API types by hand everywhere → single source of truth.
- `unknown` travelling inward → `unknown` belongs only at the trust boundary (IPC payloads, JSON, user input) before it is parsed; once validated, pass the narrowed type. `as const` is not a cast.
- Money and entity IDs as bare `number`/`string` where they can be swapped (e.g. a product ID passed as a client ID) → a branded type at that boundary only; plain types everywhere else.
- Non-exhaustive `switch` over a union → end with a `never` check so a new variant fails to compile.
