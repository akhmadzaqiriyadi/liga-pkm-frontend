import { NextResponse } from 'next/server';
import {
  getEnvLockdownConfig,
  getRegistrationScheduleState,
} from '@/lib/registrationSchedule';

export const dynamic = 'force-dynamic';

/**
 * Mengembalikan waktu server WIB saat ini dan jadwal lockdown aktif
 * agar browser peserta selalu sinkron dengan waktu WIB server (bukan jam perangkat).
 */
export async function GET() {
  const serverNowMs = Date.now();
  const config = getEnvLockdownConfig();
  const state = getRegistrationScheduleState(serverNowMs, config);

  return NextResponse.json(
    {
      success: true,
      serverNowMs,
      config,
      state,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}
