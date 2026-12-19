import { NextRequest, NextResponse } from 'next/server';
import {
  buildAppsScriptUrl,
  extractSubmissionsWithRecovery,
  getBackendSecret,
  normalizeSubmission,
  parseUpstreamJson,
} from '@/lib/backendApi';

interface DetailResponse {
  success?: boolean;
  status_code?: number;
  message?: string;
  data?: Record<string, unknown>;
}

interface ListFallbackResponse {
  success?: boolean;
  data?: {
    items?: Record<string, unknown>[];
  };
}

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const url = buildAppsScriptUrl('submission_detail', {
      secret: getBackendSecret(),
      id,
    });

    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });

    const parsed = await parseUpstreamJson<DetailResponse>(res);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, message: parsed.error }, { status: 502 });
    }

    const data = parsed.data;
    if (data?.success && data?.data && typeof data.data === 'object') {
      data.data = normalizeSubmission(data.data);
      return NextResponse.json(data, { status: data?.status_code || 200 });
    }

    // Fallback pemulihan jika baris header Google Sheets terhapus sehingga action=submission_detail gagal.
    const listUrl = buildAppsScriptUrl('submissions', {
      secret: getBackendSecret(),
      page: '1',
      limit: '500',
    });
    const listRes = await fetch(listUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    });
    const listParsed = await parseUpstreamJson<ListFallbackResponse>(listRes);
    if (listParsed.ok && listParsed.data?.success) {
      const { items } = extractSubmissionsWithRecovery(listParsed.data.data?.items || []);
      const found = items.find((it) => String(it.id || '') === id);
      if (found) {
        return NextResponse.json({ success: true, status_code: 200, data: found }, { status: 200 });
      }
    }

    return NextResponse.json(data, { status: data?.status_code || 404 });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil detail submission dari server backend.' },
      { status: 502 }
    );
  }
}
