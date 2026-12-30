# NgRx Inspector

DevTools bridge for inspecting **NgRx actions** and **state changes** in Chrome.

This lightweight Angular library connects your application to the [**NgRx Inspector** Chrome DevTools extension](https://chromewebstore.google.com/detail/ngrx-inspector/bmhafdgiifbmjgdpmbicgcfjglmcmlma), enabling real-time monitoring of dispatched actions and store state.

---

## Features

- Inspect all dispatched NgRx actions
- View full store state snapshots
- Real-time action stream monitoring
- Lightweight and zero-config
- Tree-shakable and dev-mode only
- Works with standalone Angular apps

---

## Installation

### Install the companion bridge library:

```bash
npm install ngrx-inspector
```

### Register the provider:

```js
import { provideNgRxInspector } from 'ngrx-inspector';

bootstrapApplication(AppComponent, {
  providers: [provideNgRxInspector()],
});
```

Register the provider once at the application root, alongside your existing `provideStore(...)`
configuration. The bridge is inactive during server rendering and in production.

With a capture-aware extension, the bridge announces itself without sending store data.
It posts actions and their reduced state only while the Inspector panel is subscribed.
If already subscribed at startup, the panel also receives the initial snapshot.
Opening or returning to the panel captures the next action. Skipped actions are not buffered
or replayed, and their IDs remain gaps in the history.

If the extension is absent or does not reply at startup, the bridge keeps the original behavior
for compatibility and posts the initial snapshot and every subsequent action.

Actions and state must be structured-cloneable for `window.postMessage`. If a value cannot be sent,
the bridge logs a warning, skips that message, and continues monitoring.

## Author

Lev Alefirenko

LinkedIn: https://www.linkedin.com/in/lev-alefirenko
