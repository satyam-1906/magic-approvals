const SHORT_MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Parse an approval's `event_date` string into one or more YYYY-MM-DD local date keys.
 * Supports formats like "28 Feb 2026", "2026-02-28", "24-25 Jan 2026", and standard date strings.
 */
export function parseEventDateKeys(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const str = raw.trim();
  if (!str || /^(tbd|not specified|n\/a)$/i.test(str)) return [];

  // 1. ISO YYYY-MM-DD (or YYYY-MM-DDTHH:mm...)
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(str);
  if (isoMatch) {
    const dt = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    return Number.isNaN(dt.getTime()) ? [] : [toDateKey(dt)];
  }

  // 2. Day range in same month: "24-25 Jan 2026" or "24 - 26 January 2026"
  const rangeSameMonth = /^(\d{1,2})\s*[-–]\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(str);
  if (rangeSameMonth) {
    const d1 = Number(rangeSameMonth[1]);
    const d2 = Number(rangeSameMonth[2]);
    const month = SHORT_MONTH_MAP[rangeSameMonth[3].toLowerCase()];
    const year = Number(rangeSameMonth[4]);
    if (month !== undefined && d1 >= 1 && d2 >= d1 && d2 - d1 <= 14) {
      const keys: string[] = [];
      for (let day = d1; day <= d2; day += 1) {
        keys.push(toDateKey(new Date(year, month, day)));
      }
      return keys;
    }
  }

  // 3. "28 Feb 2026" or "28 February 2026"
  const dmyMatch = /^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/.exec(str);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = SHORT_MONTH_MAP[dmyMatch[2].toLowerCase()];
    const year = Number(dmyMatch[3]);
    if (month !== undefined && day >= 1 && day <= 31) {
      return [toDateKey(new Date(year, month, day))];
    }
  }

  // 4. Fallback native parser
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return [toDateKey(new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()))];
  }

  return [];
}

export function calculateAgeFromDateKey(key: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const dob = fromDateKey(key);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const mDiff = today.getMonth() - dob.getMonth();
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}
