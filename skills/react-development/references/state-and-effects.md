# State, refs, effects and custom hooks

Source chapters: "Adding Interactivity", "Managing State", "Escape Hatches" on https://react.dev/learn

## Contents
1. Choosing the state structure
2. Reacting to input with state (state machines)
3. Sharing, preserving and resetting state
4. Reducers and context
5. Refs
6. Effects: when and how
7. You might not need an effect
8. Effect dependencies
9. Custom hooks

## 1. Choosing the state structure (5 principles)
1. **Group related state** that always changes together (`{x, y}` instead of `x` and `y`).
2. **Avoid contradictions**: replace `isSending` + `isSent` with `status: 'typing' | 'sending' | 'sent'`.
3. **Avoid redundant state**: `fullName` is computed from `firstName` + `lastName` in render.
4. **Avoid duplication**: store `selectedId`, not a copy of the selected object.
5. **Avoid deep nesting**: normalize (`byId` map + `ids` array) for tree-like data.

Don't mirror props into state (`useState(props.color)`) unless you intentionally want only the initial value — then name it `initialColor`.

## 2. Reacting to input with state
Declarative UI process: identify visual states → determine what triggers changes (human/computer inputs) → represent with `useState` → remove non-essential state → connect event handlers. Model as a finite set of statuses rather than independent booleans.

## 3. Sharing, preserving, resetting
- **Lifting state up**: move state to the closest common parent; pass value + `onChange` down. Each piece of state has a single "source of truth".
- Controlled vs uncontrolled: controlled = driven by props; uncontrolled = owns its local state.
- React preserves state while the same component type renders at the **same position** in the tree. Different type at the same position → state resets.
- Force a reset with `key`: `<Chat key={contactId} contact={contact} />`.

## 4. Reducers and context
Use `useReducer` when many handlers update the same state or the update logic is complex. Reducers are pure: `(state, action) => newState`, no side effects. Actions describe *what happened* (`'task_added'`), not *how to set state*.

Context avoids prop drilling for data many components need (theme, current user, routing, a feature's state). Before using context, consider passing props or using `children` composition.

Scaling pattern (reducer + context):

```tsx
const TasksContext = createContext<Task[] | null>(null);
const TasksDispatchContext = createContext<React.Dispatch<Action> | null>(null);

export function TasksProvider({ children }: { children: React.ReactNode }) {
  const [tasks, dispatch] = useReducer(tasksReducer, initialTasks);
  return (
    <TasksContext value={tasks}>
      <TasksDispatchContext value={dispatch}>{children}</TasksDispatchContext>
    </TasksContext>
  );
}
export const useTasks = () => assertCtx(useContext(TasksContext), 'useTasks');
export const useTasksDispatch = () => assertCtx(useContext(TasksDispatchContext), 'useTasksDispatch');
```

For large global/server state, prefer dedicated tools (TanStack Query for server cache; Zustand/Redux Toolkit for complex client state) — follow what the project already uses.

## 5. Refs
- `useRef` stores a value that persists across renders **without** triggering re-render (timeout IDs, previous values, DOM nodes).
- Don't read or write `ref.current` during render (except lazy init). Use refs in handlers and effects.
- DOM: `<input ref={inputRef} />` then `inputRef.current?.focus()` in a handler.
- Ref callbacks can return a cleanup function (React 19).
- Expose a limited imperative API with `useImperativeHandle` only when necessary.
- `flushSync` when you must read the DOM right after a state update (rare).

## 6. Effects
Effects run **after** commit to synchronize with external systems: network connections, subscriptions, browser APIs, non-React widgets, analytics on mount.

```tsx
useEffect(() => {
  const connection = createConnection(serverUrl, roomId);
  connection.connect();
  return () => connection.disconnect();   // cleanup mirrors setup
}, [serverUrl, roomId]);
```

- Think in **synchronization cycles** (start → stop), not component lifecycle.
- In development StrictMode runs setup → cleanup → setup; if that breaks things, the cleanup is missing.
- Fetching in an effect needs an `ignore` flag or `AbortController`:

```tsx
useEffect(() => {
  const controller = new AbortController();
  fetch(`/api/users/${id}`, { signal: controller.signal })
    .then(r => r.json())
    .then(setUser)
    .catch(err => { if (err.name !== 'AbortError') setError(err); });
  return () => controller.abort();
}, [id]);
```
Prefer a framework data API or TanStack Query for real apps (caching, dedupe, retries).

## 7. You might not need an effect

| Situation | Instead of an effect |
|---|---|
| Value computable from props/state | Compute during render |
| Expensive calculation | `useMemo` (or rely on React Compiler) |
| Reset all state when a prop changes | `key` on the component |
| Adjust part of state when a prop changes | Compute from props, or store an id and derive |
| Logic caused by a user action (POST, toast, navigation) | Event handler |
| Chain of effects setting state | Compute in the handler that started it |
| Notify parent of state change | Call parent's callback in the same handler, or lift state |
| Subscribe to external store | `useSyncExternalStore` |
| App-wide init once | Module-level code or a `didInit` guard |

## 8. Effect dependencies
- Dependencies aren't chosen — they're whatever reactive values the effect reads. To change deps, change the code.
- Move non-reactive objects/functions **outside** the component or **inside** the effect.
- Read latest values without re-triggering with **`useEffectEvent`** (stable in React 19.2):

```tsx
const onConnected = useEffectEvent(() => showNotification('Connected!', theme));
useEffect(() => {
  const c = createConnection(roomId);
  c.on('connected', () => onConnected());
  c.connect();
  return () => c.disconnect();
}, [roomId]);   // theme is not a dependency
```
- Use updater functions (`setX(x => …)`) to drop state from deps.
- Never suppress the linter; it hides real bugs (stale closures).

## 9. Custom hooks
- Extract when the same effect/stateful logic appears in multiple components, or to give intent a name (`useOnlineStatus`, `useChatRoom`, `useDebouncedValue`).
- Hooks share logic, not state. Pass reactive values as arguments; the hook re-syncs when they change.
- Avoid "lifecycle" hooks like `useMount`; name hooks by purpose.
- Keep them pure and focused; return the minimal API.

```tsx
export function useOnlineStatus() {
  return useSyncExternalStore(
    cb => { addEventListener('online', cb); addEventListener('offline', cb);
            return () => { removeEventListener('online', cb); removeEventListener('offline', cb); }; },
    () => navigator.onLine,
    () => true,
  );
}
```
