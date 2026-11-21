"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  LayoutGrid,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { BrainDump } from "@/components/brain-dump";
import { DailyProgress } from "@/components/daily-progress";
import { EisenhowerMatrix } from "@/components/matrix/eisenhower-matrix";
import {
  analyzeBrainDump,
  deleteSubtask,
  deleteTask,
  fetchTasks,
  generateTaskSubtasks,
  patchSubtask,
  patchTask,
  seedDemoTasks,
  type BackendMeta,
} from "@/lib/api-client";
import {
  cn,
  computeDailyProgress,
  getLast7Days,
  getTaskDayKey,
  parseLocalDateKey,
  toLocalDateKey,
} from "@/lib/utils";
import { QUADRANTS, type Quadrant, type Task } from "@/types/task";

const emptySubscribe = () => () => {};

function getClientTodayKey(): string {
  return toLocalDateKey(new Date());
}

interface ToastState {
  message: string;
  tone: "success" | "error";
}

export function TaskWorkspace() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const todayKey = useSyncExternalStore(
    emptySubscribe,
    getClientTodayKey,
    () => ""
  );

  const [tasks, setTasks] = useState<Task[]>([]);
  const [backendMeta, setBackendMeta] = useState<BackendMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);
  const [selectedDateOverride, setSelectedDateOverride] = useState<
    string | null
  >(null);
  const [filterBySelectedDate, setFilterBySelectedDate] = useState(false);
  const [isParsingBrainDump, setIsParsingBrainDump] = useState(false);
  const [breakingDownTaskId, setBreakingDownTaskId] = useState<string | null>(
    null
  );
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, tone: "success" | "error" = "success") => {
      setToast({ message, tone });
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, tone === "error" ? 4500 : 3000);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;

    async function loadInitialTasks() {
      try {
        const data = await fetchTasks();
        if (cancelled) return;
        setTasks(data.tasks);
        setBackendMeta(data.meta);
      } catch (error) {
        if (cancelled) return;
        showToast(
          error instanceof Error
            ? error.message
            : "Не удалось загрузить задачи.",
          "error"
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialTasks();

    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const selectedDate = selectedDateOverride ?? todayKey;

  const last7Days = useMemo(() => {
    if (!isClient || !todayKey) return [];
    return getLast7Days(parseLocalDateKey(todayKey));
  }, [isClient, todayKey]);

  const dailyProgress = useMemo(() => {
    if (!isClient || last7Days.length === 0) return [];
    return computeDailyProgress(tasks, last7Days);
  }, [isClient, last7Days, tasks]);

  const visibleTasks = useMemo(() => {
    if (!filterBySelectedDate || !selectedDate) {
      return tasks;
    }
    return tasks.filter((task) => getTaskDayKey(task) === selectedDate);
  }, [tasks, filterBySelectedDate, selectedDate]);

  const handleSelectDate = (date: string) => {
    if (selectedDate === date && filterBySelectedDate) {
      setFilterBySelectedDate(false);
      return;
    }
    setSelectedDateOverride(date);
    setFilterBySelectedDate(true);
  };

  const handleClearDateFilter = () => {
    setSelectedDateOverride(todayKey);
    setFilterBySelectedDate(false);
  };

  const handleAnalyzeBrainDump = async (text: string): Promise<boolean> => {
    setIsParsingBrainDump(true);
    try {
      const localDate = todayKey || toLocalDateKey(new Date());
      const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

      const result = await analyzeBrainDump({
        text,
        localDate,
        timezone,
      });

      setTasks((prev) => [...result.tasks, ...prev]);
      setBackendMeta((prev) =>
        prev
          ? { ...prev, geminiConfigured: true, preferredModel: result.model }
          : prev
      );
      setFilterBySelectedDate(false);
      showToast(
        result.tasks.length === 1
          ? `Добавлена 1 задача (${result.model})`
          : `Добавлено задач: ${result.tasks.length} (${result.model})`
      );
      return true;
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Не удалось разобрать задачи через ИИ.",
        "error"
      );
      return false;
    } finally {
      setIsParsingBrainDump(false);
    }
  };

  const handleToggleTask = async (taskId: string) => {
    const target = tasks.find((task) => task.id === taskId);
    if (!target) return;

    const nextCompleted = !target.completed;
    const nowIso = new Date().toISOString();
    const previousTasks = tasks;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              completed: nextCompleted,
              completedAt: nextCompleted ? nowIso : null,
            }
          : task
      )
    );

    try {
      const updated = await patchTask(taskId, { completed: nextCompleted });
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? updated : task))
      );
    } catch (error) {
      setTasks(previousTasks);
      showToast(
        error instanceof Error ? error.message : "Не удалось обновить задачу.",
        "error"
      );
    }
  };

  const handleMoveTask = async (taskId: string, targetQuadrant: Quadrant) => {
    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, quadrant: targetQuadrant } : task
      )
    );

    try {
      const updated = await patchTask(taskId, { quadrant: targetQuadrant });
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? updated : task))
      );
      const meta = QUADRANTS.find((q) => q.id === targetQuadrant);
      if (meta) {
        showToast(`Перенесено в «${meta.title}»`);
      }
    } catch (error) {
      setTasks(previousTasks);
      showToast(
        error instanceof Error ? error.message : "Не удалось перенести задачу.",
        "error"
      );
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    const previousTasks = tasks;
    setTasks((prev) => prev.filter((task) => task.id !== taskId));

    try {
      await deleteTask(taskId);
      showToast("Задача удалена");
    } catch (error) {
      setTasks(previousTasks);
      showToast(
        error instanceof Error ? error.message : "Не удалось удалить задачу.",
        "error"
      );
    }
  };

  const handleGenerateSubtasks = async (task: Task) => {
    setBreakingDownTaskId(task.id);
    try {
      const result = await generateTaskSubtasks(task.id);
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, subtasks: result.subtasks } : item
        )
      );
      setBackendMeta((prev) =>
        prev
          ? { ...prev, geminiConfigured: true, preferredModel: result.model }
          : prev
      );
      showToast(`Создано подзадач: ${result.subtasks.length} (${result.model})`);
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Не удалось разбить задачу на подзадачи.",
        "error"
      );
    } finally {
      setBreakingDownTaskId(null);
    }
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    const parent = tasks.find((task) => task.id === taskId);
    const target = parent?.subtasks.find((sub) => sub.id === subtaskId);
    if (!target) return;

    const nextCompleted = !target.completed;
    const previousTasks = tasks;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              subtasks: task.subtasks.map((sub) =>
                sub.id === subtaskId
                  ? { ...sub, completed: nextCompleted }
                  : sub
              ),
            }
          : task
      )
    );

    try {
      const updated = await patchSubtask(subtaskId, {
        completed: nextCompleted,
      });
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                subtasks: task.subtasks.map((sub) =>
                  sub.id === subtaskId ? updated : sub
                ),
              }
            : task
        )
      );
    } catch (error) {
      setTasks(previousTasks);
      showToast(
        error instanceof Error
          ? error.message
          : "Не удалось обновить подзадачу.",
        "error"
      );
    }
  };

  const handleDeleteSubtask = async (taskId: string, subtaskId: string) => {
    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              subtasks: task.subtasks.filter((sub) => sub.id !== subtaskId),
            }
          : task
      )
    );

    try {
      await deleteSubtask(subtaskId);
    } catch (error) {
      setTasks(previousTasks);
      showToast(
        error instanceof Error
          ? error.message
          : "Не удалось удалить подзадачу.",
        "error"
      );
    }
  };

  const handleSeedExamples = async () => {
    setIsSeeding(true);
    try {
      const seeded = await seedDemoTasks();
      setTasks(seeded);
      setFilterBySelectedDate(false);
      setSelectedDateOverride(todayKey);
      showToast("Примеры задач загружены в базу данных");
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Не удалось загрузить примеры задач.",
        "error"
      );
    } finally {
      setIsSeeding(false);
    }
  };

  const showSkeletons = !isClient || isLoading;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300 shadow-[0_0_25px_-6px_rgba(99,102,241,0.65)]">
            <LayoutGrid className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-white sm:text-xl">
              AI Tasks Manager
            </h1>
            <p className="text-xs text-slate-400">
              Матрица Эйзенхауэра · Brain Dump · Дневной прогресс
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {backendMeta && (
            <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs text-slate-300">
              <Database className="h-3.5 w-3.5 text-sky-300" />
              {backendMeta.dbMode === "turso"
                ? "Turso Cloud"
                : "SQLite · Turso-ready"}
            </span>
          )}

          {backendMeta && (
            <span
              className={cn(
                "glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs",
                backendMeta.geminiConfigured
                  ? "text-indigo-200"
                  : "border-amber-400/30 bg-amber-500/10 text-amber-200"
              )}
            >
              {backendMeta.geminiConfigured ? (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
                  Gemini · {backendMeta.preferredModel}
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                  Добавьте GEMINI_API_KEY
                </>
              )}
            </span>
          )}

          <button
            type="button"
            onClick={() => void handleSeedExamples()}
            disabled={isSeeding}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isSeeding ? "Загрузка..." : "Загрузить примеры"}
          </button>
        </div>
      </header>

      {/* Daily Progress Counter */}
      {!showSkeletons ? (
        <DailyProgress
          items={dailyProgress}
          todayKey={todayKey}
          selectedDate={selectedDate}
          filterBySelectedDate={filterBySelectedDate}
          onSelectDate={handleSelectDate}
          onClearDateFilter={handleClearDateFilter}
        />
      ) : (
        <div className="glass-panel h-28 animate-pulse rounded-2xl p-5" />
      )}

      {/* Brain Dump Smart Input */}
      <BrainDump
        isParsing={isParsingBrainDump}
        onAnalyze={handleAnalyzeBrainDump}
      />

      {/* 2x2 Eisenhower Matrix */}
      <main className="flex-1 pb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-sm font-medium text-slate-300">
            Матрица Эйзенхауэра 2×2{" "}
            <span className="text-slate-500">
              · перетаскивайте карточки между квадратами
            </span>
          </h2>
          <span className="font-mono text-xs text-slate-400">
            Показано задач: {visibleTasks.length}
          </span>
        </div>

        {!showSkeletons ? (
          <EisenhowerMatrix
            tasks={visibleTasks}
            breakingDownTaskId={breakingDownTaskId}
            onMoveTask={(taskId, target) => void handleMoveTask(taskId, target)}
            onToggleTask={(taskId) => void handleToggleTask(taskId)}
            onDeleteTask={(taskId) => void handleDeleteTask(taskId)}
            onGenerateSubtasks={(task) => void handleGenerateSubtasks(task)}
            onToggleSubtask={(taskId, subtaskId) =>
              void handleToggleSubtask(taskId, subtaskId)
            }
            onDeleteSubtask={(taskId, subtaskId) =>
              void handleDeleteSubtask(taskId, subtaskId)
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {QUADRANTS.map((quadrant) => (
              <div
                key={quadrant.id}
                className="glass-panel h-[280px] animate-pulse rounded-2xl p-4"
              />
            ))}
          </div>
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "glass-panel fixed right-5 bottom-5 z-50 flex max-w-md items-center gap-2 rounded-xl px-4 py-2.5 text-sm text-slate-100 shadow-2xl",
            toast.tone === "error"
              ? "border-rose-400/40 bg-rose-950/75"
              : "border-emerald-400/30"
          )}
        >
          {toast.tone === "error" ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
