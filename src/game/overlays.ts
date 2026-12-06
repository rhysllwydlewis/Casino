import { store, type OverlayState } from './store';

/** A tiny promise-based overlay manager: the controller awaits an overlay, the component resolves it. */
let pending: { resolve: () => void; reject: (e: unknown) => void } | null = null;

export class Cancelled extends Error {
  constructor() {
    super('cancelled');
  }
}

export function showOverlay(o: NonNullable<OverlayState>): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    pending = { resolve, reject };
    store.set({ overlay: o });
  });
}

export function closeOverlay() {
  const p = pending;
  pending = null;
  store.set({ overlay: null });
  p?.resolve();
}

export function cancelOverlays() {
  const p = pending;
  pending = null;
  store.set({ overlay: null });
  p?.reject(new Cancelled());
}

/** Callbacks the overlay components use to pay out and to make sound; wired by the controller. */
export const hooks = {
  credit: (_pence: number): void => undefined,
};
