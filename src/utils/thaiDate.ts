import type { Timestamp } from 'firebase/firestore';

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

export function toBuddhistYear(gregorianYear: number): number {
  return gregorianYear + 543;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a Thai Buddhist Era (พ.ศ.) label.
 */
export function formatThaiDateBE(
  isoDate: string | null,
  variant: 'full' | 'short' = 'short',
): string {
  if (!isoDate) {
    return 'ยังไม่มีการบันทึก';
  }

  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return isoDate;
  }

  const [year, monthIndexOneBased, day] = parts;
  const monthIdx = monthIndexOneBased - 1;
  const months = variant === 'full' ? THAI_MONTHS_FULL : THAI_MONTHS_SHORT;
  const monthName = months[monthIdx];

  if (!monthName) {
    return isoDate;
  }

  const buddhistYear = toBuddhistYear(year);
  return variant === 'full'
    ? `${day} ${monthName} พ.ศ. ${buddhistYear}`
    : `${day} ${monthName} ${buddhistYear}`;
}

/**
 * Formats a Firestore Timestamp into a Thai Buddhist Era (พ.ศ.) date string.
 */
export function formatTimestampBE(
  timestamp: Timestamp | null | undefined,
  options: { readonly includeTime?: boolean; readonly variant?: 'full' | 'short' } = {},
): string {
  if (!timestamp) {
    return 'ยังไม่มีการบันทึก';
  }

  const date = timestamp.toDate();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const datePart = formatThaiDateBE(`${yyyy}-${mm}-${dd}`, options.variant ?? 'short');

  if (!options.includeTime) {
    return datePart;
  }

  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${datePart} เวลา ${hh}:${min} น.`;
}
