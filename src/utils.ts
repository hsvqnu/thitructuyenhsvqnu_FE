/**
 * Formats a date string (e.g. "YYYY-MM-DD" or ISO strings) into "dd/mm/yyyy" format.
 * Example: "2002-10-15" becomes "15/10/2002".
 */
export function formatDateToDDMMYY(dateString: string | undefined | null): string {
  if (!dateString) return '';
  
  // Try to match YYYY-MM-DD
  const match = dateString.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [_, year, month, day] = match;
    return `${day}/${month}/${year}`;
  }
  
  // Try to parse using Date
  const d = new Date(dateString);
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear());
    return `${day}/${month}/${year}`;
  }
  
  return dateString;
}

/**
 * Formats a date-time string (e.g. "YYYY-MM-DD HH:mm:ss") into "dd/mm/yyyy HH:mm" format.
 */
export function formatDateTimeToDDMMYY(dateTimeString: string | undefined | null): string {
  if (!dateTimeString) return '';
  
  // Try to extract date and time parts
  const parts = dateTimeString.trim().split(/\s+/);
  if (parts.length >= 2) {
    const datePart = formatDateToDDMMYY(parts[0]);
    const timePart = parts[1].substring(0, 5); // Take "HH:mm" from "HH:mm:ss"
    return `${datePart} ${timePart}`;
  }
  
  const d = new Date(dateTimeString);
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear());
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }
  
  return formatDateToDDMMYY(dateTimeString);
}

/**
 * Generates the list of cohorts (Khóa học) dynamically.
 * K48 is the cohort for academic year 2025-2026 (enrollment year 2025).
 * Starting September 2026 (the academic year 2026-2027), K49 is automatically added.
 */
export function getAvailableCohorts(): string[] {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-indexed

  // Cohort baseline:
  // Enrollment year 2025 corresponds to K48.
  // Enrollment year 2022 corresponds to K45.
  // Let's determine the latest enrollment year based on the current date:
  let latestEnrollmentYear = currentYear;
  if (currentMonth < 9) {
    latestEnrollmentYear = currentYear - 1;
  }

  const latestCohortNum = 48 + (latestEnrollmentYear - 2025);

  const cohorts: string[] = [];
  // Generate cohorts starting from K45 up to the latest calculated cohort
  for (let c = 45; c <= latestCohortNum; c++) {
    cohorts.push(`K${c}`);
  }
  return cohorts;
}

export const CLASS_GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/**
 * Returns the current local date-time formatted as "YYYY-MM-DD HH:mm:ss"
 * in the local device/browser timezone.
 */
export function getLocalCurrentDateTimeString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const date = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${date} ${hours}:${minutes}:${seconds}`;
}

/**
 * Returns the current local date-time formatted as "YYYY-MM-DD HH:mm"
 * in the local device/browser timezone.
 */
export function getLocalCurrentDateTimeShortString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const date = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${date} ${hours}:${minutes}`;
}

/**
 * Formats a duration in minutes (possibly decimal) as "MM:SS"
 * e.g., 3.33 -> 03:20, 8.33 -> 08:20, -0.67 -> 00:00
 */
export function formatDurationToMMSS(minutes: number | string | undefined | null): string {
  if (minutes === undefined || minutes === null) return "00:00";
  const numMinutes = typeof minutes === 'string' ? parseFloat(minutes) : minutes;
  if (isNaN(numMinutes) || numMinutes <= 0) return "00:00";
  
  const totalSeconds = Math.round(numMinutes * 60);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}


