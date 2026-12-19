export function getBackendBaseUrl(): string {
  const raw =
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://kreanovasi.uty.ac.id/api/v1/liga-pkm';
  return raw.replace(/\/+$/, '');
}

export function getBackendSecret(): string {
  return (
    process.env.PKM_SECRET ||
    process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_SECRET_KEY ||
    'ligapkm-uty-secret-2026'
  );
}

export function buildAppsScriptUrl(
  action: string,
  params: Record<string, string | undefined> = {}
): string {
  const url = new URL(getBackendBaseUrl());
  url.searchParams.set('action', action);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}

export function normalizeSubmission(item: Record<string, unknown>): Record<string, unknown> {
  if (!item || typeof item !== 'object') return item;
  if (!item.prodiKetua && item.prodiketua) {
    return { ...item, prodiKetua: item.prodiketua };
  }
  return item;
}

export function isRealSubmission(item: Record<string, unknown>): boolean {
  return (
    Boolean(item && typeof item === 'object') &&
    String(item.id ?? '').trim() !== '' &&
    String(item.namaKetua ?? '').trim() !== ''
  );
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_SUBMISSION_STATUSES = new Set(['pending', 'reviewed', 'approved', 'rejected']);

function mapOrderedRowToSubmission(values: unknown[]): Record<string, unknown> | null {
  if (!Array.isArray(values) || values.length < 16) return null;
  const id = String(values[0] ?? '').trim();
  const namaKetua = String(values[1] ?? '').trim();
  if (!UUID_RE.test(id) || !namaKetua) return null;

  const n = values.length;
  const rawStatus = String(values[n - 2] ?? '').trim();
  const status = VALID_SUBMISSION_STATUSES.has(rawStatus) ? rawStatus : 'pending';

  return {
    id,
    namaKetua,
    npmKetua: String(values[2] ?? '').trim(),
    prodiKetua: String(values[3] ?? '').trim(),
    noWhatsappKetua: String(values[4] ?? '').trim(),
    namaAnggota1: String(values[5] ?? '').trim(),
    npmAnggota1: String(values[6] ?? '').trim(),
    namaAnggota2: String(values[7] ?? '').trim(),
    npmAnggota2: String(values[8] ?? '').trim(),
    judulDiusulkan: String(values[n - 7] ?? '').trim(),
    bidangPkm: String(values[n - 6] ?? '').trim(),
    skemaSdgs: String(values[n - 5] ?? '').trim(),
    dosenPendamping: String(values[n - 4] ?? '').trim(),
    deskripsiIde: String(values[n - 3] ?? '').trim(),
    status,
    reviewerNotes: '',
    createdAt: String(values[n - 1] ?? '').trim(),
  };
}

/**
 * Memulihkan daftar pengajuan secara otomatis apabila baris header (baris 1) di Google Sheets
 * tidak sengaja terhapus sehingga Apps Script menggunakan baris data pertama sebagai nama key JSON.
 */
export function extractSubmissionsWithRecovery(rawItems: Record<string, unknown>[]): {
  items: Record<string, unknown>[];
  headerMissing: boolean;
} {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { items: [], headerMissing: false };
  }

  const hasNormalHeaders = rawItems.some(
    (item) => item && typeof item === 'object' && ('id' in item || 'namaKetua' in item)
  );
  if (hasNormalHeaders) {
    return {
      items: rawItems.map(normalizeSubmission).filter(isRealSubmission),
      headerMissing: false,
    };
  }

  const firstKeys = Object.keys(rawItems[0] || {});
  if (!UUID_RE.test(String(firstKeys[0] ?? '').trim())) {
    return { items: [], headerMissing: false };
  }

  const recovered: Record<string, unknown>[] = [];
  const headerRowItem = mapOrderedRowToSubmission(firstKeys);
  if (headerRowItem) {
    recovered.push(headerRowItem);
  }

  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue;
    const mapped = mapOrderedRowToSubmission(Object.values(raw));
    if (mapped) {
      recovered.push(mapped);
    }
  }

  return { items: recovered, headerMissing: true };
}

export async function parseUpstreamJson<T = Record<string, unknown>>(
  res: Response
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const contentType = res.headers.get('content-type') || '';
  if (res.status === 468 || contentType.includes('text/html')) {
    return {
      ok: false,
      error: `Upstream mengembalikan HTML/WAF (HTTP ${res.status}).`,
    };
  }
  try {
    const data = (await res.json()) as T;
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      error: 'Response dari server upstream bukan JSON yang valid.',
    };
  }
}
