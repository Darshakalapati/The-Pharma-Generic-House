'use client';

import * as React from 'react';

/** Where one set-up step stands: still to do, done, or not offered on this phone. */
export type SetupStep = 'todo' | 'done' | 'none';

export interface SetupSteps {
  /** Keeping the card on the home screen. */
  home: SetupStep;
  /** Monthly reminders. */
  reminders: SetupStep;
}

const NONE: SetupSteps = { home: 'none', reminders: 'none' };

let steps: SetupSteps = NONE;
const listeners = new Set<() => void>();

/**
 * The add-to-home tip and the reminders box each know their own state (is the
 * card on the home screen, are reminders on). They report it here, so the
 * "steps left" strip under the passbook can count what is still to do without
 * working it out a second time.
 */
export function reportSetupStep(step: keyof SetupSteps, value: SetupStep): void {
  if (steps[step] === value) return;
  steps = { ...steps, [step]: value };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSetupSteps(): SetupSteps {
  return React.useSyncExternalStore(
    subscribe,
    () => steps,
    () => NONE
  );
}
