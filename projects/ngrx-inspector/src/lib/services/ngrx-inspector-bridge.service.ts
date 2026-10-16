import { Injectable, inject, isDevMode } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActionsSubject, ScannedActionsSubject, Store } from '@ngrx/store';
import { startWith, withLatestFrom } from 'rxjs';

/** Sends NgRx actions and their reduced state to the DevTools extension. */
@Injectable({ providedIn: 'root' })
export class NgrxInspectorBridge {
  private _id = 0;

  constructor() {
    if (!isDevMode() || typeof window === 'undefined') return;

    const actions = inject(ScannedActionsSubject);
    const store = inject(Store);

    actions
      .pipe(
        // Preserve the initial snapshot, then observe actions after reducers run.
        startWith(inject(ActionsSubject).value),
        withLatestFrom(store),
        takeUntilDestroyed(),
      )
      .subscribe(([action, state]) => {
        try {
          // The Chrome extension listens for messages on the same page.
          window.postMessage(
            {
              source: 'ngrx-inspector',
              payload: {
                id: this._id++,
                type: action.type,
                payload: action,
                state,
                timestamp: Date.now(),
              },
            },
            '*',
          );
        } catch (error) {
          // A diagnostic bridge must not break the app on an uncloneable value.
          console.warn('[NgRx Inspector] Unable to send an action to DevTools.', error);
        }
      });
  }
}
