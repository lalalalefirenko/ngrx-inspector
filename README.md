# NgRx Inspector

This lightweight Angular library connects your application to the [**NgRx Inspector** Chrome DevTools extension](https://chromewebstore.google.com/detail/ngrx-inspector/bmhafdgiifbmjgdpmbicgcfjglmcmlma), enabling real-time monitoring of dispatched actions and store state.

The library sends dispatched NgRx actions to the extension, allowing you to inspect action flow and payloads directly in Chrome DevTools.

## Installation

### Chrome Extension

Install the Chrome DevTools extension:

https://chromewebstore.google.com/detail/ngrx-inspector/bmhafdgiifbmjgdpmbicgcfjglmcmlma

### The library:

```bash
npm install ngrx-inspector
```

Register the provider in your application:

```ts
import { provideNgRxInspector } from 'ngrx-inspector';

bootstrapApplication(AppComponent, {
  providers: [
    provideNgRxInspector(),
  ],
});
```

Or, if you're using `ApplicationConfig`:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideNgRxInspector } from 'ngrx-inspector';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNgRxInspector(),
  ],
};
```

Once connected, open the **NgRx Inspector** tab in Chrome DevTools to view dispatched actions.

Register `provideNgRxInspector()` once in the root application providers, alongside your existing
`provideStore(...)` configuration. The bridge runs only in development mode in a browser; it does
not initialize the store on the server or in production.

With a capture-aware extension, the bridge announces itself without sending store data.
It posts actions and their reduced state only while the Inspector panel is subscribed.
If already subscribed at startup, the panel also receives the initial snapshot.
Opening or returning to the panel captures the next action. Skipped actions are not buffered
or replayed, and their IDs remain gaps in the history.

If the extension is absent or does not reply at startup, the bridge keeps the original behavior
for compatibility and posts the initial snapshot and every subsequent action.

Actions and state must support the browser's structured clone algorithm. If a value cannot be sent
with `window.postMessage`, the bridge logs a warning, skips that message, and continues monitoring.

## Features

- Inspect dispatched NgRx actions
- View action payloads
- Lightweight setup
- Works alongside existing NgRx applications

## Development

Use Node.js **22.22.3+ in v22**, **24.15.0+ in v24**, or **26+**, and npm.

```bash
npm ci
npm run build
npm run test:ci
npm run typecheck
```

The production library is written to `dist/ngrx-inspector`. Use `npm run watch` to rebuild the
library during development, or `npm test` to run tests in watch mode in an interactive terminal.
This workspace contains a library and has no application development server.

The toolchain uses the Angular 20 compiler, ng-packagr, TypeScript 5.9, and Vitest with jsdom.
Production builds use partial-Ivy with Angular 20 to support consuming applications on newer majors.
`@angular/common`, `@angular/compiler`, and `@angular/platform-browser` are development dependencies
for Angular compilation and the test environment; the bridge does not require them as direct peers.

## Author

**Lev Alefirenko**

Linkedin: https://www.linkedin.com/in/lev-alefirenko/
