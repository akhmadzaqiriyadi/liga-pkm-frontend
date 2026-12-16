import { NextRequest, NextResponse } from 'next/server';
import {
  buildAppsScriptUrl,
  getBackendSecret,
  normalizeSubmission,
  parseUpstreamJson,
} from '@/lib/backendApi';

export const maxDuration = 30;

interface SummaryCounts {
  pending: number;
  reviewed: number;
  approved: number;
  rejected: number;
}

interface SubmissionsUpstreamPayload {
  success?: boolean;
  status_code?: number;
  message?: string;
  data?: {
    items?: Record<string, unknown>[];
    total?: number;
    totalAll?: number;
    summary?: SummaryCounts;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
}

function isRealSubmission(item: Record<string, unknown>): boolean {
  return (
    String(item.id ?? '').trim() !== '' &&
    String(item.namaKetua ?? '').trim() !== ''
  );
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10);
    const search = searchParams.get('search')?.trim() || '';
    const status = searchParams.get('status')?.trim() || '';
    const bidang = searchParams.get('bidang')?.trim() || '';

    // Request up to 500 raw rows when filtering legacy Apps Script responses so ghost rows never skew totals
    const url = buildAppsScriptUrl('submissions', {
      secret: getBackendSecret(),
      page: '1',
      limit: '500',
      search: undefined,
      status: undefined,
      bidang: undefined,
    });

    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
      cache: 'no-store',
    });

    const parsed = await parseUpstreamJson<SubmissionsUpstreamPayload>(res);
    if (!parsed.ok) {
      return NextResponse.json(
        {
          success: true,
          data: {
            items: [],
            total: 0,
            totalAll: 0,
            summary: { pending: 0, reviewed: 0, approved: 0, rejected: 0 },
            page: 1,
            limit,
            totalPages: 0,
          },
          message: parsed.error,
        },
        { status: 200 }
      );
    }

    const data = parsed.data;
    if (!data?.success) {
      return NextResponse.json(data, { status: data?.status_code || 401 });
    }

    const rawItems = Array.isArray(data?.data?.items) ? data.data.items : [];
    const realItems = rawItems.map(normalizeSubmission).filter(isRealSubmission);

    const summary: SummaryCounts = { pending: 0, reviewed: 0, approved: 0, rejected: 0 };
    for (const item of realItems) {
      const st = String(item.status || 'pending') as keyof SummaryCounts;
      if (st in summary) {
        summary[st] += 1;
      }
    }

    const q = search.toLowerCase();
    const filtered = realItems.filter((item) => {
      if (status && String(item.status || '') !== status) return false;
      if (bidang && String(item.bidangPkm || '') !== bidang) return false;
      if (q) {
        const hay = [
          item.namaKetua,
          item.npmKetua,
          item.noWhatsappKetua,
          item.judulDiusulkan,
          item.dosenPendamping,
        ]
          .map((v) => String(v ?? '').toLowerCase())
          .join(' ');
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const totalAll = realItems.length;
    const totalPages = Math.ceil(total / limit);
    const paginatedItems = filtered.slice((page - 1) * limit, page * limit);

    return NextResponse.json(
      {
        success: true,
        status_code: 200,
        message: 'Submissions retrieved successfully',
        data: {
          items: paginatedItems,
          total,
          totalAll,
          summary,
          page,
          limit,
          totalPages,
        },
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Koneksi upstream gagal';
    return NextResponse.json(
      {
        success: true,
        data: {
          items: [],
          total: 0,
          totalAll: 0,
          summary: { pending: 0, reviewed: 0, approved: 0, rejected: 0 },
          page: 1,
          limit: 10,
          totalPages: 0,
        },
        message: `Offline mode: ${message}`,
      },
      { status: 200 }
    );
  }
}
