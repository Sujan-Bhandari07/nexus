import { BadRequestException } from "@nestjs/common";

const localDateTimePattern =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;
const zonedDateTimePattern =
  /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseProjectDeadline(value: unknown): Date {
  if (value instanceof Date) {
    if (Number.isFinite(value.getTime())) return new Date(value.getTime());
    throw new BadRequestException("Deadline must be a valid date and time.");
  }

  if (typeof value !== "string" || value.trim() === "") {
    throw new BadRequestException("Deadline is required.");
  }

  const input = value.trim();
  const localMatch = localDateTimePattern.exec(input);
  if (localMatch) {
    const [, yearText, monthText, dayText, hourText, minuteText, secondText, fractionText] =
      localMatch;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const hour = Number(hourText);
    const minute = Number(minuteText);
    const second = Number(secondText ?? 0);
    const millisecond = Number((fractionText ?? "").padEnd(3, "0"));

    if (
      !isValidCalendarDate(year, month, day) ||
      hour > 23 ||
      minute > 59 ||
      second > 59
    ) {
      throw new BadRequestException("Deadline must be a valid date and time.");
    }

    // Store timezone-free form values as UTC components so the entered clock time is preserved.
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    date.setUTCHours(hour, minute, second, millisecond);
    return date;
  }

  const zonedMatch = zonedDateTimePattern.exec(input);
  if (zonedMatch) {
    const year = Number(zonedMatch[1]);
    const month = Number(zonedMatch[2]);
    const day = Number(zonedMatch[3]);
    const date = new Date(input);
    if (isValidCalendarDate(year, month, day) && Number.isFinite(date.getTime())) {
      return date;
    }
  }

  throw new BadRequestException("Deadline must be a valid date and time.");
}
