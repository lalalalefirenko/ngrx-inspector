import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Action, ActionsSubject, ScannedActionsSubject, Store, provideStore } from '@ngrx/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from 'rxjs';
import { provideNgRxInspector } from '../providers';
import { NgrxInspectorBridge } from './ngrx-inspector-bridge.service';

function counter(state = 0, action: Action): number {
  if (action.type === 'increment') return state + 1;
  if (action.type === 'nested') return state + 10;
  return state;
}

describe('NgRx Inspector bridge', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideStore({ count: counter }), provideNgRxInspector()],
    });
    vi.spyOn(window, 'postMessage').mockImplementation(() => {});
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function setCapture(detail: unknown) {
    window.dispatchEvent(new CustomEvent('ngrx-inspector:capture', { detail }));
  }

  function respondOnStartup(active: boolean) {
    window.addEventListener('ngrx-inspector:ready', () => setCapture(active), { once: true });
  }

  it('skips snapshots while paused and resumes without replaying or hiding gaps', () => {
    respondOnStartup(false);
    const store = TestBed.inject(Store);
    for (let i = 0; i < 1000; i++) store.dispatch({ type: 'increment' });
    expect(vi.mocked(window.postMessage).mock.calls.length).toBe(0);

    setCapture(true);
    store.dispatch({ type: 'increment' });
    setCapture(false);
    setCapture('true');
    store.dispatch({ type: 'increment' });
    setCapture(true);
    store.dispatch({ type: 'increment' });

    expect(vi.mocked(window.postMessage).mock.calls.map(([message]) => message.payload)).toEqual([
      expect.objectContaining({ id: 1001, state: { count: 1001 } }),
      expect.objectContaining({ id: 1003, state: { count: 1003 } }),
    ]);
  });

  it('sends the initial snapshot immediately if the panel is already listening', () => {
    respondOnStartup(true);
    TestBed.inject(Store);
    expect(window.postMessage).toHaveBeenCalledOnce();
    expect(vi.mocked(window.postMessage).mock.calls[0][0].payload.id).toBe(0);
  });

  it('removes its capture listener when the root injector is destroyed', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    TestBed.inject(Store);
    TestBed.resetTestingModule();
    expect(remove).toHaveBeenCalledWith('ngrx-inspector:capture', expect.any(Function));
  });

  it('sends the current action and state as the initial snapshot', () => {
    TestBed.inject(Store);

    expect(window.postMessage).toHaveBeenCalledWith(
      {
        source: 'ngrx-inspector',
        payload: {
          id: 0,
          type: TestBed.inject(ActionsSubject).value.type,
          payload: TestBed.inject(ActionsSubject).value,
          state: { count: 0 },
          timestamp: expect.any(Number),
        },
      },
      '*',
    );
  });

  it('starts through the public provider and sends the action with the reduced state', () => {
    const store = TestBed.inject(Store);
    const action = { type: 'increment', amount: 1 };
    vi.mocked(window.postMessage).mockClear();

    store.dispatch(action);

    expect(window.postMessage).toHaveBeenCalledExactlyOnceWith(
      {
        source: 'ngrx-inspector',
        payload: {
          id: expect.any(Number),
          type: 'increment',
          payload: action,
          state: { count: 1 },
          timestamp: expect.any(Number),
        },
      },
      '*',
    );
  });

  it('pairs each action with its own state when a subscriber dispatches another action', () => {
    const store = TestBed.inject(Store);
    const subscription = TestBed.inject(ScannedActionsSubject).subscribe((action) => {
      if (action.type === 'increment') {
        store.dispatch({ type: 'nested' });
      }
    });
    vi.mocked(window.postMessage).mockClear();

    store.dispatch({ type: 'increment' });

    expect(vi.mocked(window.postMessage).mock.calls.map(([message]) => message.payload)).toEqual([
      expect.objectContaining({ type: 'increment', state: { count: 1 } }),
      expect.objectContaining({ type: 'nested', state: { count: 11 } }),
    ]);
    subscription.unsubscribe();
  });

  it('assigns consecutive identifiers to dispatched actions', () => {
    const store = TestBed.inject(Store);
    vi.mocked(window.postMessage).mockClear();

    store.dispatch({ type: 'increment' });
    store.dispatch({ type: 'increment' });

    const messages = vi.mocked(window.postMessage).mock.calls.map(([message]) => message.payload);
    expect(messages[1].id).toBe(messages[0].id + 1);
  });

  it('handles uncloneable payloads without an unhandled application error', async () => {
    const store = TestBed.inject(Store);
    const previousHandler = config.onUnhandledError;
    const unhandledError = vi.fn();
    config.onUnhandledError = unhandledError;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(window.postMessage)
      .mockClear()
      .mockImplementationOnce(() => {
        throw new DOMException('The action contains a function', 'DataCloneError');
      });

    try {
      store.dispatch({ type: 'uncloneable' });
      store.dispatch({ type: 'increment' });
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(unhandledError).not.toHaveBeenCalled();
      expect(window.postMessage).toHaveBeenLastCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({ type: 'increment', state: { count: 1 } }),
        }),
        '*',
      );
      expect(console.warn).toHaveBeenCalledOnce();
    } finally {
      config.onUnhandledError = previousHandler;
    }
  });

  it('unsubscribes when the Angular injector is destroyed', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideStore({ count: counter })] });
    const store = TestBed.inject(Store);
    const injector = createEnvironmentInjector(
      [NgrxInspectorBridge, provideNgRxInspector()],
      TestBed.inject(EnvironmentInjector),
    );
    try {
      vi.mocked(window.postMessage).mockClear();
      store.dispatch({ type: 'increment' });
      expect(window.postMessage).toHaveBeenCalledOnce();
      injector.destroy();
      vi.mocked(window.postMessage).mockClear();

      store.dispatch({ type: 'increment' });

      expect(window.postMessage).not.toHaveBeenCalled();
    } finally {
      if (!injector.destroyed) injector.destroy();
    }
  });
});

describe('Inactive NgRx Inspector', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('can initialize without a browser window or NgRx store', () => {
    TestBed.configureTestingModule({});

    expect(() =>
      TestBed.runInInjectionContext(() => {
        vi.stubGlobal('window', undefined);
        try {
          return new NgrxInspectorBridge();
        } finally {
          vi.unstubAllGlobals();
        }
      }),
    ).not.toThrow();
  });

  it('does not require an NgRx store in production mode', () => {
    TestBed.configureTestingModule({});

    expect(() =>
      TestBed.runInInjectionContext(() => {
        vi.stubGlobal('ngDevMode', false);
        try {
          return new NgrxInspectorBridge();
        } finally {
          vi.unstubAllGlobals();
        }
      }),
    ).not.toThrow();
  });
});
