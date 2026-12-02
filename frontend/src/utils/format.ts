export const GENERATED_IMAGES = {
  hero: '/src/assets/images/hero_community_life_1795762836810.jpg',
  service: '/src/assets/images/service_domestic_help_1795762837414.jpg',
  property: '/src/assets/images/property_1bhk_apartment_1795762838073.jpg',
  security: '/src/assets/images/security_community_watch_1795762838794.jpg',
} as const;

export function formatINR(amount: number | undefined | null): string {
  const num = typeof amount === 'number' && !Number.isNaN(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function getTodayIST(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function formatDateTimeIST(isoOrDate: string | undefined): string {
  if (!isoOrDate) return '—';
  const dt = new Date(isoOrDate);
  if (Number.isNaN(dt.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(dt) + ' IST';
}

export function formatDateIST(dateStr: string | undefined): string {
  if (!dateStr) return '—';
  // If YYYY-MM-DD, interpret in IST
  const iso = dateStr.length === 10 ? `${dateStr}T09:00:00+05:30` : dateStr;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}
