"use client";

import { useState, type PointerEvent } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  GripVertical,
  ListTree,
  Loader2,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  cn,
  formatDeadlineRu,
  getDeadlineStatus,
} from "@/lib/utils";
import type { QuadrantMeta, Task } from "@/types/task";

interface TaskCardSharedProps {
  task: Task;
  quadrantMeta: QuadrantMeta;
  isBreakingDown?: boolean;
  onToggleTask?: (taskId: string) => void;
  onDeleteTask?: (taskId: string) => void;
  onGenerateSubtasks?: (task: Task) => void;
  onToggleSubtask?: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask?: (taskId: string, subtaskId: string) => void;
}

function stopDragPropagation(event: PointerEvent<HTMLElement>) {
  event.stopPropagation();
}

function getDeadlineBadgeClasses(status: ReturnType<typeof getDeadlineStatus>, completed: boolean) {
  if (completed) {
    return "border-white/10 bg-white/[0.03] text-slate-500";
  }
  switch (status) {
    case "overdue":
      return "border-rose-400/35 bg-rose-500/15 text-rose-200";
    case "today":
      return "border-amber-400/35 bg-amber-500/15 text-amber-200";
    case "upcoming":
      return "border-sky-400/25 bg-sky-500/10 text-sky-200";
    default:
      return "border-white/10 bg-white/[0.04] text-slate-400";
  }
}

export function TaskCard({
  task,
  quadrantMeta,
  isBreakingDown = false,
  onToggleTask,
  onDeleteTask,
  onGenerateSubtasks,
  onToggleSubtask,
  onDeleteSubtask,
}: TaskCardSharedProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
      data: { task },
    });

  const [subtasksExpanded, setSubtasksExpanded] = useState(
    task.subtasks.length > 0
  );

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  const deadlineText = formatDeadlineRu(task.deadline);
  const deadlineStatus = getDeadlineStatus(task.deadline);
  const completedSubtasks = task.subtasks.filter((sub) => sub.completed).length;

  return (
    <article
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "glass-card glass-card-hover group relative cursor-grab rounded-xl p-3.5 select-none active:cursor-grabbing",
        quadrantMeta.cardAccentBorder,
        task.completed && "opacity-65",
        isDragging && "opacity-30 ring-1 ring-indigo-400/50"
      )}
    >
      <div className="flex items-start gap-2.5">
        {/* Completion Checkbox */}
        <button
          type="button"
          onPointerDown={stopDragPropagation}
          onClick={() => onToggleTask?.(task.id)}
          aria-label={
            task.completed
              ? `Снять отметку выполнения: ${task.title}`
              : `Отметить выполненной: ${task.title}`
          }
          className={cn(
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all",
            task.completed
              ? "border-emerald-400/70 bg-emerald-500/25 text-emerald-300"
              : "border-white/20 bg-white/[0.04] text-transparent hover:border-indigo-400/60 hover:bg-indigo-500/15"
          )}
        >
          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
        </button>

        {/* Main Content */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h4
              className={cn(
                "text-sm font-medium leading-snug text-slate-100 transition-colors",
                task.completed && "text-slate-400 line-through decoration-slate-500"
              )}
            >
              {task.title}
            </h4>

            <div className="flex shrink-0 items-center gap-1">
              <span
                title="Перетащите в другой квадрант"
                className="rounded p-0.5 text-slate-500 opacity-60 transition group-hover:text-slate-300 group-hover:opacity-100"
              >
                <GripVertical className="h-3.5 w-3.5" />
              </span>
              <button
                type="button"
                onPointerDown={stopDragPropagation}
                onClick={() => onDeleteTask?.(task.id)}
                aria-label={`Удалить задачу: ${task.title}`}
                title="Удалить задачу"
                className="rounded-md p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* AI Priority Reason */}
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <Sparkles className="h-3 w-3 shrink-0 text-indigo-300/80" />
            <span className="truncate" title={task.priorityReason}>
              {task.priorityReason}
            </span>
          </p>

          {/* Badges: Category & Deadline */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-slate-300">
              <Tag className="h-2.5 w-2.5 text-slate-400" />
              {task.category}
            </span>

            {deadlineText && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
                  getDeadlineBadgeClasses(deadlineStatus, task.completed)
                )}
              >
                <Clock className="h-2.5 w-2.5" />
                {deadlineStatus === "overdue" && !task.completed
                  ? `Просрочено · ${deadlineText}`
                  : deadlineText}
              </span>
            )}
          </div>

          {/* Action Row: Subtasks AI & Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {task.subtasks.length === 0 ? (
              <button
                type="button"
                onPointerDown={stopDragPropagation}
                disabled={isBreakingDown}
                onClick={() => {
                  setSubtasksExpanded(true);
                  onGenerateSubtasks?.(task);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-200 transition hover:border-indigo-400/45 hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isBreakingDown ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Разбиваем...</span>
                  </>
                ) : (
                  <>
                    <ListTree className="h-3 w-3" />
                    <span>Разбить на подзадачи</span>
                  </>
                )}
              </button>
            ) : (
              <div className="flex w-full items-center justify-between gap-2">
                <button
                  type="button"
                  onPointerDown={stopDragPropagation}
                  onClick={() => setSubtasksExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.08]"
                >
                  <ListTree className="h-3 w-3 text-indigo-300" />
                  <span>
                    Подзадачи{" "}
                    <span className="font-mono text-indigo-200">
                      {completedSubtasks}/{task.subtasks.length}
                    </span>
                  </span>
                  {subtasksExpanded ? (
                    <ChevronUp className="h-3 w-3 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-3 w-3 text-slate-400" />
                  )}
                </button>

                <button
                  type="button"
                  onPointerDown={stopDragPropagation}
                  disabled={isBreakingDown}
                  onClick={() => {
                    setSubtasksExpanded(true);
                    onGenerateSubtasks?.(task);
                  }}
                  title="Перегенерировать подзадачи через ИИ"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-400 transition hover:bg-white/8 hover:text-indigo-200 disabled:opacity-50"
                >
                  {isBreakingDown ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  <span>Обновить</span>
                </button>
              </div>
            )}
          </div>

          {/* Subtasks List */}
          {task.subtasks.length > 0 && subtasksExpanded && (
            <ul
              onPointerDown={stopDragPropagation}
              className="mt-2 space-y-1.5 border-t border-white/8 pt-2.5"
            >
              {task.subtasks.map((subtask) => (
                <li
                  key={subtask.id}
                  className="group/sub flex items-center justify-between gap-2 rounded-lg bg-white/[0.025] px-2.5 py-1.5 text-xs transition hover:bg-white/[0.05]"
                >
                  <button
                    type="button"
                    onClick={() => onToggleSubtask?.(task.id, subtask.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                        subtask.completed
                          ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-300"
                          : "border-white/20 bg-transparent text-transparent hover:border-indigo-400/60"
                      )}
                    >
                      <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                    </span>
                    <span
                      className={cn(
                        "truncate text-slate-300",
                        subtask.completed && "text-slate-500 line-through"
                      )}
                    >
                      {subtask.title}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSubtask?.(task.id, subtask.id)}
                    aria-label={`Удалить подзадачу: ${subtask.title}`}
                    className="rounded p-0.5 text-slate-500 opacity-0 transition group-hover/sub:opacity-100 hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </article>
  );
}

export function TaskCardOverlay({
  task,
  quadrantMeta,
}: {
  task: Task;
  quadrantMeta: QuadrantMeta;
}) {
  return (
    <article
      className={cn(
        "glass-card cursor-grabbing rounded-xl p-3.5 shadow-2xl ring-1 ring-indigo-400/50",
        quadrantMeta.cardAccentBorder,
        "rotate-[1deg] scale-[1.02]"
      )}
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-white/25 bg-white/10">
          {task.completed && <Check className="h-3.5 w-3.5 text-emerald-300" />}
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h4 className="text-sm font-medium text-white">{task.title}</h4>
          <p className="flex items-center gap-1.5 text-xs text-slate-300">
            <Sparkles className="h-3 w-3 shrink-0 text-indigo-300" />
            <span className="truncate">{task.priorityReason}</span>
          </p>
        </div>
      </div>
    </article>
  );
}
