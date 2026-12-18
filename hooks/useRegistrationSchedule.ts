'use client';

import { useSyncExternalStore } from 'react';
import {
  getRegistrationScheduleState,
  type RegistrationScheduleState,
} from '@/lib/registrationSchedule';

let currentNowMs = Date.now();
const listeners = new Set<() => void>();
let intervalId: number | null = null;

function notifyAll() {
  currentNowMs = Date.now();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (typeof window !== 'undefined' && intervalId === null) {
    queueMicrotask(notifyAll);
    intervalId = window.setInterval(notifyAll, 1000);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && intervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };
}

function getSnapshot(): number {
  return currentNowMs;
}

function getServerSnapshot(): number | null {
  return null;
}

/**
 * Hook client-side yang aman dari SSR hydration mismatch untuk memantau
 * status penutupan pendaftaran secara real-time berdasarkan WIB (+07:00).
 */
export function useRegistrationSchedule(): RegistrationScheduleState & { isHydrated: boolean } {
  const nowMs = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (nowMs === null) {
    return {
      isHydrated: false,
      isClosed: false,
      isUpcomingClosure: false,
      closeStartMs: 0,
      reopenAtMs: 0,
      remainingToReopenMs: 0,
      currentWibFormatted: '',
    };
  }

  return {
    isHydrated: true,
    ...getRegistrationScheduleState(nowMs),
  };
}
