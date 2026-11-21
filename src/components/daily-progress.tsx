"use client";

import { CalendarDays, CheckCircle2, FilterX, TrendingUp } from "lucide-react";
import { cn, formatShortDayRu } from "@/lib/utils";
import type { DailyProgressItem } from "@/types/task";

interface DailyProgressProps {
  items: DailyProgressItem[];
  todayKey: string;
  selectedDate: string;
  filterBySelectedDate: boolean;
  onSelectDate: (date: string) => void;
  onClearDateFilter: () => void;
}

function formatTasksGenitiveRu(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return "задачи";
  }
  return "задач";
}

export function DailyProgress({
  items,
  todayKey,
  selectedDate,
  filterBySelectedDate,
  onSelectDate,
  onClearDateFilter,
}: DailyProgressProps) {
  const activeItem =
    items.find((item) => item.date === selectedDate) ??
    items.find((item) => item.date === todayKey) ??
    items[0] ?? {
      date: todayKey,
      total: 0,
      completed: 0,
      percentage: 0,
    };

  const activeDayMeta = activeItem.date
    ? formatShortDayRu(activeItem.date, todayKey)
    : { weekday: "", dayLabel: "Сегодня", isToday: true };

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (activeItem.percentage / 100) * circumference;

  return (
    <section
      aria-label="Счётчик прогресса по дням"
      className="glass-panel rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Selected day radial & summary */}
        <div className="flex items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="5"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="url(#progressGradient)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
              />
              <defs>
                <linearGradient
                  id="progressGradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#818cf8" />
                  <stop offset="55%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
              </defs>
            </svg>
            <span className="font-mono text-sm font-semibold text-white">
              {activeItem.percentage}%
            </span>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-indigo-300/90 uppercase">
                <TrendingUp className="h-3.5 w-3.5" />
                Прогресс дня
              </span>
              <span className="glass-pill rounded-full px-2 py-0.5 text-[11px] text-slate-300">
                {activeDayMeta.isToday
                  ? `Сегодня · ${activeDayMeta.dayLabel}`
                  : `${activeDayMeta.weekday} · ${activeDayMeta.dayLabel}`}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-base font-semibold text-slate-100 sm:text-lg">
                {activeItem.total > 0 ? (
                  <>
                    Выполнено{" "}
                    <span className="font-mono text-emerald-300">
                      {activeItem.completed}
                    </span>{" "}
                    из{" "}
                    <span className="font-mono text-slate-200">
                      {activeItem.total}
                    </span>{" "}
                    {formatTasksGenitiveRu(activeItem.total)}
                  </>
                ) : (
                  <span className="text-slate-300">
                    На этот день задач пока нет
                  </span>
                )}
              </p>

              {filterBySelectedDate && (
                <button
                  type="button"
                  onClick={onClearDateFilter}
                  className="inline-flex items-center gap-1 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/25"
                >
                  <FilterX className="h-3 w-3" />
                  Показать все дни
                </button>
              )}
            </div>

            {/* Linear bar */}
            <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/8">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 transition-all duration-500 ease-out"
                style={{ width: `${activeItem.percentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* 7-day strip */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
              Лента по дням (клик фильтрует матрицу)
            </span>
            {filterBySelectedDate && (
              <span className="text-indigo-300">Фильтр активен</span>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {items.map((item) => {
              const { weekday, dayLabel, isToday } = formatShortDayRu(
                item.date,
                todayKey
              );
              const isSelected = item.date === selectedDate;
              const isCompleteDay = item.total > 0 && item.percentage === 100;

              return (
                <button
                  key={item.date}
                  type="button"
                  onClick={() => onSelectDate(item.date)}
                  title={`${dayLabel}: ${item.completed}/${item.total} (${item.percentage}%)`}
                  className={cn(
                    "group relative flex flex-col items-center justify-between rounded-xl border px-2 py-2 text-center transition-all",
                    isSelected
                      ? "border-indigo-400/55 bg-indigo-500/18 shadow-[0_0_20px_-6px_rgba(99,102,241,0.55)]"
                      : "border-white/8 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]"
                  )}
                >
                  <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider">
                    <span
                      className={cn(
                        isToday ? "text-sky-300" : "text-slate-400"
                      )}
                    >
                      {weekday}
                    </span>
                    {isCompleteDay && (
                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400" />
                    )}
                  </div>

                  <span className="mt-0.5 text-[11px] text-slate-300">
                    {dayLabel.split(" ")[0]}
                  </span>

                  <span
                    className={cn(
                      "mt-1 font-mono text-xs font-semibold",
                      item.total === 0
                        ? "text-slate-500"
                        : item.percentage === 100
                          ? "text-emerald-300"
                          : isSelected
                            ? "text-indigo-200"
                            : "text-slate-200"
                    )}
                  >
                    {item.total > 0 ? `${item.percentage}%` : "—"}
                  </span>

                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/8">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        item.percentage === 100
                          ? "bg-emerald-400"
                          : "bg-indigo-400"
                      )}
                      style={{
                        width: `${item.total > 0 ? item.percentage : 0}%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
