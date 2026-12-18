/**
 * Jadwal penutupan sementara pendaftaran Liga PKM UTY 2026.
 * Seluruh timestamp menggunakan offset eksplisit WIB (+07:00 / Asia/Jakarta)
 * agar evaluasi waktu di server (Vercel UTC) dan browser pengguna selalu akurat ke WIB.
 */
export const WIB_TIME_ZONE = 'Asia/Jakarta';

export const REGISTRATION_CLOSE_START_WIB = '2026-12-19T00:00:00+07:00';
export const REGISTRATION_REOPEN_AT_WIB = '2026-12-20T00:00:00+07:00';

export const REGISTRATION_CLOSE_START_MS = Date.parse(REGISTRATION_CLOSE_START_WIB);
export const REGISTRATION_REOPEN_AT_MS = Date.parse(REGISTRATION_REOPEN_AT_WIB);

export const REGISTRATION_CLOSED_MESSAGE =
  'Pendaftaran Liga PKM UTY 2026 sedang ditutup sementara mulai 19 Desember 2026 pukul 00.00 WIB dan akan dibuka kembali pada 20 Desember 2026 pukul 00.00 WIB.';

export const REGISTRATION_UPCOMING_CLOSURE_MESSAGE =
  'Pendaftaran akan ditutup sementara mulai 19 Desember 2026 pukul 00.00 WIB dan dibuka kembali pada 20 Desember 2026 pukul 00.00 WIB.';

export interface RegistrationScheduleState {
  isClosed: boolean;
  isUpcomingClosure: boolean;
  closeStartMs: number;
  reopenAtMs: number;
  remainingToReopenMs: number;
  currentWibFormatted: string;
}

export function isRegistrationClosed(nowMs: number = Date.now()): boolean {
  return nowMs >= REGISTRATION_CLOSE_START_MS && nowMs < REGISTRATION_REOPEN_AT_MS;
}

export function formatWibDateTime(ms: number): string {
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms));

  return `${formatted} WIB`;
}

export function formatCountdown(remainingMs: number): string {
  const safeSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

export function getRegistrationScheduleState(
  nowMs: number = Date.now()
): RegistrationScheduleState {
  const isClosed = isRegistrationClosed(nowMs);
  const isUpcomingClosure = nowMs < REGISTRATION_CLOSE_START_MS;
  const remainingToReopenMs = isClosed
    ? Math.max(0, REGISTRATION_REOPEN_AT_MS - nowMs)
    : 0;

  return {
    isClosed,
    isUpcomingClosure,
    closeStartMs: REGISTRATION_CLOSE_START_MS,
    reopenAtMs: REGISTRATION_REOPEN_AT_MS,
    remainingToReopenMs,
    currentWibFormatted: formatWibDateTime(nowMs),
  };
}
