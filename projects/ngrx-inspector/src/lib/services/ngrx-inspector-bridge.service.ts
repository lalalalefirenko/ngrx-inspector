import { Injectable, inject, isDevMode } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActionsSubject, ScannedActionsSubject, Store } from '@ngrx/store';
import { startWith, withLatestFrom } from 'rxjs';
import { InspectorTransport } from './inspector-transport.service';

/** Sends NgRx actions and their reduced state to the DevTools extension. */
@Injectable({ providedIn: 'root' })
export class NgrxInspectorBridge {
  constructor() {
    if (!isDevMode() || typeof window === 'undefined') return;

    const actions = inject(ScannedActionsSubject);
    const store = inject(Store);
    const transport = inject(InspectorTransport);

    actions
      .pipe(
        // Preserve the initial snapshot, then observe actions after reducers run.
        startWith(inject(ActionsSubject).value),
        withLatestFrom(store),
        takeUntilDestroyed(),
      )
      .subscribe(([action, state]) => transport.send(action, state));
  }
}
