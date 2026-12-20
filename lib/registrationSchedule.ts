/**
 * Jadwal penutupan sementara pendaftaran Liga PKM UTY 2026 berbasis WIB (Asia/Jakarta, UTC+7).
 * Dapat dikonfigurasi secara dinamis lewat Environment Variables (LOCKDOWN_START_WIB,
 * LOCKDOWN_END_WIB, LOCKDOWN_FORCE, atau varian NEXT_PUBLIC_*) tanpa menyentuh kode maupun Apps Script.
 */
export const WIB_TIME_ZONE = 'Asia/Jakarta';

export const DEFAULT_LOCKDOWN_START_WIB = '2026-12-19T11:15:00+07:00';
export const DEFAULT_LOCKDOWN_END_WIB = '2026-12-20T00:00:00+07:00';

export type LockdownForceMode = 'auto' | 'force_closed' | 'force_open';

export interface LockdownConfig {
  closeStartMs: number;
  reopenAtMs: number;
  forceMode: LockdownForceMode;
}

export interface RegistrationScheduleState {
  isClosed: boolean;
  isUpcomingClosure: boolean;
  forceMode: LockdownForceMode;
  closeStartMs: number;
  reopenAtMs: number;
  remainingToReopenMs: number;
  currentWibFormatted: string;
  closeStartLabelWib: string;
  closeStartCompactWib: string;
  reopenAtLabelWib: string;
  reopenAtCompactWib: string;
  closedMessage: string;
  upcomingClosureMessage: string;
}

/**
 * Mem-parsing input tanggal/waktu apa pun dan memaksa interpretasi WIB (+07:00)
 * jika string belum mencantumkan offset zona waktu, agar tidak pernah dianggap UTC.
 */
export function parseWibDateTime(raw: string | undefined, fallbackWibIso: string): number {
  const fallbackMs = Date.parse(fallbackWibIso);
  const trimmed = raw?.trim();
  if (!trimmed) return fallbackMs;

  let normalized = trimmed.replace(' ', 'T');

  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    normalized = `${normalized}T00:00:00+07:00`;
  } else {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)) {
      normalized = `${normalized}:00`;
    }
    const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
    if (!hasTimezone) {
      normalized = `${normalized}+07:00`;
    }
  }

  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? fallbackMs : parsed;
}

function parseForceMode(raw: string | undefined): LockdownForceMode {
  const val = raw?.trim().toLowerCase();
  if (val === 'true' || val === '1' || val === 'on' || val === 'closed') {
    return 'force_closed';
  }
  if (val === 'false' || val === '0' || val === 'off' || val === 'open') {
    return 'force_open';
  }
  return 'auto';
}

export function getEnvLockdownConfig(): LockdownConfig {
  const startRaw =
    (typeof process !== 'undefined' ? process.env.LOCKDOWN_START_WIB : undefined) ||
    process.env.NEXT_PUBLIC_LOCKDOWN_START_WIB;
  const endRaw =
    (typeof process !== 'undefined' ? process.env.LOCKDOWN_END_WIB : undefined) ||
    process.env.NEXT_PUBLIC_LOCKDOWN_END_WIB;
  const forceRaw =
    (typeof process !== 'undefined' ? process.env.LOCKDOWN_FORCE : undefined) ||
    process.env.NEXT_PUBLIC_LOCKDOWN_FORCE;

  const hasCustomWindow = Boolean(startRaw?.trim() || endRaw?.trim());
  const forceMode = forceRaw?.trim()
    ? parseForceMode(forceRaw)
    : hasCustomWindow
      ? 'auto'
      : 'force_open';

  return {
    closeStartMs: parseWibDateTime(startRaw, DEFAULT_LOCKDOWN_START_WIB),
    reopenAtMs: parseWibDateTime(endRaw, DEFAULT_LOCKDOWN_END_WIB),
    forceMode,
  };
}

export function isRegistrationClosed(
  nowMs: number = Date.now(),
  config: LockdownConfig = getEnvLockdownConfig()
): boolean {
  if (config.forceMode === 'force_closed') return true;
  if (config.forceMode === 'force_open') return false;
  return nowMs >= config.closeStartMs && nowMs < config.reopenAtMs;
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

export function formatWibCompact(ms: number): string {
  const datePart = new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(ms));
  const timePart = new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms));

  return `${datePart} · ${timePart} WIB`;
}

export function formatCountdown(remainingMs: number): string {
  const safeSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(safeSeconds / 86400);
  const hours = Math.floor((safeSeconds % 86400) / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const hms = [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
  return days > 0 ? `${days} hari ${hms}` : hms;
}

export function getRegistrationScheduleState(
  nowMs: number = Date.now(),
  config: LockdownConfig = getEnvLockdownConfig()
): RegistrationScheduleState {
  const isClosed = isRegistrationClosed(nowMs, config);
  const isUpcomingClosure =
    config.forceMode === 'auto' && nowMs < config.closeStartMs && config.closeStartMs < config.reopenAtMs;
  const remainingToReopenMs =
    isClosed && config.forceMode !== 'force_closed'
      ? Math.max(0, config.reopenAtMs - nowMs)
      : 0;

  const closeStartLabelWib = formatWibDateTime(config.closeStartMs);
  const closeStartCompactWib = formatWibCompact(config.closeStartMs);
  const reopenAtLabelWib = formatWibDateTime(config.reopenAtMs);
  const reopenAtCompactWib = formatWibCompact(config.reopenAtMs);

  const closedMessage =
    config.forceMode === 'force_closed'
      ? 'Pendaftaran Liga PKM UTY 2026 sedang ditutup sementara oleh panitia.'
      : `Pendaftaran Liga PKM UTY 2026 sedang ditutup sementara mulai ${closeStartLabelWib} dan akan dibuka kembali pada ${reopenAtLabelWib}.`;

  const upcomingClosureMessage = `Pendaftaran akan ditutup sementara mulai ${closeStartLabelWib} dan dibuka kembali pada ${reopenAtLabelWib}.`;

  return {
    isClosed,
    isUpcomingClosure,
    forceMode: config.forceMode,
    closeStartMs: config.closeStartMs,
    reopenAtMs: config.reopenAtMs,
    remainingToReopenMs,
    currentWibFormatted: formatWibDateTime(nowMs),
    closeStartLabelWib,
    closeStartCompactWib,
    reopenAtLabelWib,
    reopenAtCompactWib,
    closedMessage,
    upcomingClosureMessage,
  };
}
