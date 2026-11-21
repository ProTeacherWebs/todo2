import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { DailyProgressItem, Task } from "@/types/task";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function addDays(date: Date, delta: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + delta);
  return next;
}

export function getLast7Days(baseDate: Date): string[] {
  const keys: string[] = [];
  for (let offset = -5; offset <= 1; offset += 1) {
    keys.push(toLocalDateKey(addDays(baseDate, offset)));
  }
  return keys;
}

export function getTaskDayKey(task: Task): string {
  if (task.deadline) {
    const parsed = new Date(task.deadline);
    if (!Number.isNaN(parsed.getTime())) {
      return toLocalDateKey(parsed);
    }
  }
  return task.scheduledDate;
}

export function computeDailyProgress(
  tasks: Task[],
  days: string[]
): DailyProgressItem[] {
  return days.map((date) => {
    const dayTasks = tasks.filter((task) => getTaskDayKey(task) === date);
    const total = dayTasks.length;
    const completed = dayTasks.filter((task) => task.completed).length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      date,
      total,
      completed,
      percentage,
    };
  });
}

export type DeadlineStatus = "overdue" | "today" | "upcoming" | "none";

export function getDeadlineStatus(
  deadlineIso: string | null,
  referenceDate: Date = new Date()
): DeadlineStatus {
  if (!deadlineIso) return "none";
  const deadlineDate = new Date(deadlineIso);
  if (Number.isNaN(deadlineDate.getTime())) return "none";

  const todayKey = toLocalDateKey(referenceDate);
  const deadlineKey = toLocalDateKey(deadlineDate);

  if (deadlineDate.getTime() < referenceDate.getTime() && deadlineKey <= todayKey) {
    if (deadlineKey < todayKey) return "overdue";
    // Same day but time already passed
    return "overdue";
  }

  if (deadlineKey === todayKey) {
    return "today";
  }

  return "upcoming";
}

const WEEKDAYS_SHORT_RU = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const MONTHS_SHORT_RU = [
  "янв",
  "фев",
  "мар",
  "апр",
  "мая",
  "июн",
  "июл",
  "авг",
  "сен",
  "окт",
  "ноя",
  "дек",
];

export function formatShortDayRu(
  dateKey: string,
  todayKey: string
): { weekday: string; dayLabel: string; isToday: boolean } {
  const date = parseLocalDateKey(dateKey);
  const weekday = WEEKDAYS_SHORT_RU[date.getDay()] ?? "";
  const dayLabel = `${date.getDate()} ${MONTHS_SHORT_RU[date.getMonth()] ?? ""}`;
  return {
    weekday,
    dayLabel,
    isToday: dateKey === todayKey,
  };
}

export function formatDeadlineRu(
  deadlineIso: string | null,
  todayDate: Date = new Date()
): string | null {
  if (!deadlineIso) return null;
  const date = new Date(deadlineIso);
  if (Number.isNaN(date.getTime())) return null;

  const todayKey = toLocalDateKey(todayDate);
  const tomorrowKey = toLocalDateKey(addDays(todayDate, 1));
  const yesterdayKey = toLocalDateKey(addDays(todayDate, -1));
  const targetKey = toLocalDateKey(date);

  const timePart = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
  const hasMeaningfulTime = timePart !== "23:59" && timePart !== "00:00";

  let dayText = `${date.getDate()} ${MONTHS_SHORT_RU[date.getMonth()] ?? ""}`;
  if (targetKey === todayKey) dayText = "Сегодня";
  else if (targetKey === tomorrowKey) dayText = "Завтра";
  else if (targetKey === yesterdayKey) dayText = "Вчера";

  return hasMeaningfulTime ? `${dayText}, ${timePart}` : dayText;
}

export function clampPriorityReason(reason: string): string {
  const words = reason.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 7).join(" ");
}

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
