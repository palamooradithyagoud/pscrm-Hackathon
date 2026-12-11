export const DEFAULT_EXAM_DATE = '2027-01-20';
const EXAM_DATE_STORAGE_KEY = 'rankup_target_exam_date_v1';
const MS_PER_DAY = 86_400_000;

export function loadSavedExamDate(): string {
  try {
    const saved = localStorage.getItem(EXAM_DATE_STORAGE_KEY);
    return saved && /^\d{4}-\d{2}-\d{2}$/.test(saved) ? saved : DEFAULT_EXAM_DATE;
  } catch {
    return DEFAULT_EXAM_DATE;
  }
}

export function saveExamDate(isoDate: string): void {
  try {
    localStorage.setItem(EXAM_DATE_STORAGE_KEY, isoDate);
  } catch {
    // ignore storage quota errors
  }
}

export function computeDaysLeft(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.max(0, Math.round((targetUtc - todayUtc) / MS_PER_DAY));
}

export function formatExamDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
