'use client';

import { useSyncExternalStore } from 'react';
import {
  getEnvLockdownConfig,
  getRegistrationScheduleState,
  type LockdownConfig,
  type RegistrationScheduleState,
} from '@/lib/registrationSchedule';

interface ScheduleSnapshot {
  nowMs: number;
  config: LockdownConfig;
}

let serverOffsetMs = 0;
let activeConfig: LockdownConfig = getEnvLockdownConfig();
let cachedSnapshot: ScheduleSnapshot = {
  nowMs: Date.now(),
  config: activeConfig,
};

const listeners = new Set<() => void>();
let intervalId: number | null = null;
let visibilityBound = false;
let lastSyncAt = 0;

function emitSnapshot() {
  cachedSnapshot = {
    nowMs: Date.now() + serverOffsetMs,
    config: activeConfig,
  };
  listeners.forEach((listener) => listener());
}

async function syncWithServerWib() {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastSyncAt < 30_000) return;
  lastSyncAt = now;

  try {
    const res = await fetch('/api/liga-pkm/lockdown', { cache: 'no-store' });
    if (!res.ok) return;
    const json = (await res.json()) as {
      serverNowMs?: number;
      config?: LockdownConfig;
    };

    if (typeof json.serverNowMs === 'number') {
      serverOffsetMs = json.serverNowMs - Date.now();
    }
    if (
      json.config &&
      typeof json.config.closeStartMs === 'number' &&
      typeof json.config.reopenAtMs === 'number'
    ) {
      activeConfig = json.config;
    }
    emitSnapshot();
  } catch {
    // Fallback ke evaluasi +07:00 lokal jika request sinkronisasi gagal sementara.
  }
}

function handleVisibilityChange() {
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
    void syncWithServerWib();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (typeof window !== 'undefined') {
    if (intervalId === null) {
      queueMicrotask(() => {
        emitSnapshot();
        void syncWithServerWib();
      });
      intervalId = window.setInterval(emitSnapshot, 1000);
    }
    if (!visibilityBound && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
      visibilityBound = true;
    }
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== 'undefined') {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
      if (visibilityBound && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        visibilityBound = false;
      }
    }
  };
}

function getSnapshot(): ScheduleSnapshot {
  return cachedSnapshot;
}

function getServerSnapshot(): ScheduleSnapshot | null {
  return null;
}

/**
 * Hook client-side yang aman dari SSR hydration mismatch untuk memantau status
 * penutupan pendaftaran secara real-time berdasarkan waktu WIB server.
 */
export function useRegistrationSchedule(): RegistrationScheduleState & { isHydrated: boolean } {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (snapshot === null) {
    return {
      isHydrated: false,
      ...getRegistrationScheduleState(Date.parse('2026-12-19T00:00:00+07:00'), activeConfig),
      isClosed: false,
      isUpcomingClosure: false,
      remainingToReopenMs: 0,
      currentWibFormatted: '',
    };
  }

  return {
    isHydrated: true,
    ...getRegistrationScheduleState(snapshot.nowMs, snapshot.config),
  };
}
