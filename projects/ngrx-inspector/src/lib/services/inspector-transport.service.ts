import { DestroyRef, Injectable, inject } from '@angular/core';

/** Sends records from the inspected app without depending on a particular store. */
@Injectable({ providedIn: 'root' })
export class InspectorTransport {
  private nextId = 0;
  // Older extensions do not answer the synchronous ready event.
  private capturing = true;

  constructor() {
    const onCapture = (event: Event) => {
      const active = (event as CustomEvent<unknown>).detail;
      if (typeof active === 'boolean') this.capturing = active;
    };
    window.addEventListener('ngrx-inspector:capture', onCapture);
    inject(DestroyRef).onDestroy(() =>
      window.removeEventListener('ngrx-inspector:capture', onCapture),
    );
    window.dispatchEvent(new Event('ngrx-inspector:ready'));
  }

  send(action: { type: string }, state: unknown): void {
    // Count skipped actions so a resumed capture never implies consecutive states.
    const id = this.nextId++;
    if (!this.capturing) return;

    try {
      window.postMessage(
        {
          source: 'ngrx-inspector',
          payload: { id, type: action.type, payload: action, state, timestamp: Date.now() },
        },
        '*',
      );
    } catch (error) {
      // A diagnostic bridge must not break the app on an uncloneable value.
      console.warn('[NgRx Inspector] Unable to send an action to DevTools.', error);
    }
  }
}
