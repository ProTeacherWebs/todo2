export type Quadrant =
  | "urgent_important"
  | "not_urgent_important"
  | "urgent_not_important"
  | "not_urgent_not_important";

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  completed: boolean;
  position: number;
}

export interface Task {
  id: string;
  title: string;
  quadrant: Quadrant;
  category: string;
  priorityReason: string;
  deadline: string | null;
  scheduledDate: string; // YYYY-MM-DD
  completed: boolean;
  completedAt: string | null;
  position: number;
  subtasks: Subtask[];
  createdAt: string;
}

export interface DailyProgressItem {
  date: string; // YYYY-MM-DD
  total: number;
  completed: number;
  percentage: number; // 0..100
}

export interface QuadrantMeta {
  id: Quadrant;
  code: string;
  title: string;
  subtitle: string;
  accentDot: string;
  badgeBg: string;
  badgeText: string;
  ringActive: string;
  cardAccentBorder: string;
  emptyHint: string;
}

export const QUADRANTS: QuadrantMeta[] = [
  {
    id: "urgent_important",
    code: "Q1",
    title: "Срочно и важно",
    subtitle: "Сделать сейчас",
    accentDot: "bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.75)]",
    badgeBg: "bg-rose-500/15 border-rose-400/25",
    badgeText: "text-rose-200",
    ringActive: "border-rose-400/60 bg-rose-500/10 shadow-[0_0_30px_-8px_rgba(244,63,94,0.45)]",
    cardAccentBorder: "border-l-2 border-l-rose-400/70",
    emptyHint: "Перетащите сюда горящие и важные дела",
  },
  {
    id: "not_urgent_important",
    code: "Q2",
    title: "Не срочно и важно",
    subtitle: "Запланировать",
    accentDot: "bg-indigo-400 shadow-[0_0_10px_rgba(129,140,248,0.75)]",
    badgeBg: "bg-indigo-500/15 border-indigo-400/25",
    badgeText: "text-indigo-200",
    ringActive: "border-indigo-400/60 bg-indigo-500/10 shadow-[0_0_30px_-8px_rgba(99,102,241,0.45)]",
    cardAccentBorder: "border-l-2 border-l-indigo-400/70",
    emptyHint: "Стратегические задачи, учёба и здоровье",
  },
  {
    id: "urgent_not_important",
    code: "Q3",
    title: "Срочно и не важно",
    subtitle: "Делегировать",
    accentDot: "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.7)]",
    badgeBg: "bg-amber-500/15 border-amber-400/25",
    badgeText: "text-amber-200",
    ringActive: "border-amber-400/60 bg-amber-500/10 shadow-[0_0_30px_-8px_rgba(245,158,11,0.4)]",
    cardAccentBorder: "border-l-2 border-l-amber-400/70",
    emptyHint: "Мелкие срочные поручения и бытовые звонки",
  },
  {
    id: "not_urgent_not_important",
    code: "Q4",
    title: "Не срочно и не важно",
    subtitle: "Убрать или потом",
    accentDot: "bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.65)]",
    badgeBg: "bg-sky-500/15 border-sky-400/25",
    badgeText: "text-sky-200",
    ringActive: "border-sky-400/60 bg-sky-500/10 shadow-[0_0_30px_-8px_rgba(56,189,248,0.4)]",
    cardAccentBorder: "border-l-2 border-l-sky-400/60",
    emptyHint: "Идеи без срока и необязательные мелочи",
  },
];
