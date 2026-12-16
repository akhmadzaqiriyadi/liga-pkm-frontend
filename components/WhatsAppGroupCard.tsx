import { Button } from '@/components/ui/button';

export const WHATSAPP_GROUP_URL =
  'https://chat.whatsapp.com/Cu3FCyk3HWKG1HAHlixtkW?s=cl&p=a&iam=2';

/**
 * Callout berisi tautan grup WhatsApp peserta yang ditampilkan setelah tim terdaftar.
 */
export function WhatsAppGroupCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`rounded-lg border border-emerald-200 bg-emerald-50/90 p-4 space-y-3 ${className}`.trim()}
    >
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
          Grup Informasi Resmi
        </p>
        <p className="text-sm font-semibold text-emerald-950">
          Gabung Grup WhatsApp Peserta Liga PKM 2026
        </p>
        <p className="text-xs sm:text-sm text-emerald-900/90 leading-relaxed">
          Silakan bergabung ke grup WhatsApp peserta untuk mendapatkan informasi terbaru, jadwal
          teknis, dan pengumuman lanjutan terkait lomba PKM.
        </p>
      </div>
      <a
        href={WHATSAPP_GROUP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block w-full sm:w-auto"
      >
        <Button
          type="button"
          className="w-full sm:w-auto h-10 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
        >
          Gabung Grup WhatsApp
        </Button>
      </a>
    </div>
  );
}
