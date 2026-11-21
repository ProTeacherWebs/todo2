"use client";

import { useDroppable } from "@dnd-kit/core";
import { TaskCard } from "@/components/matrix/task-card";
import { cn } from "@/lib/utils";
import type { QuadrantMeta, Task } from "@/types/task";

interface QuadrantColumnProps {
  quadrant: QuadrantMeta;
  tasks: Task[];
  breakingDownTaskId: string | null;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onGenerateSubtasks: (task: Task) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
}

export function QuadrantColumn({
  quadrant,
  tasks,
  breakingDownTaskId,
  onToggleTask,
  onDeleteTask,
  onGenerateSubtasks,
  onToggleSubtask,
  onDeleteSubtask,
}: QuadrantColumnProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: quadrant.id,
  });

  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    return a.position - b.position;
  });

  return (
    <section
      ref={setNodeRef}
      aria-label={quadrant.title}
      className={cn(
        "glass-panel flex min-h-[280px] flex-col rounded-2xl p-4 transition-all duration-200",
        isOver && quadrant.ringActive
      )}
    >
      {/* Quadrant Header */}
      <header className="mb-3.5 flex items-center justify-between gap-2 border-b border-white/8 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn("h-2.5 w-2.5 shrink-0 rounded-full", quadrant.accentDot)}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-white sm:text-base">
                {quadrant.title}
              </h3>
              <span
                className={cn(
                  "rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                  quadrant.badgeBg,
                  quadrant.badgeText
                )}
              >
                {quadrant.code}
              </span>
            </div>
            <p className="text-xs text-slate-400">{quadrant.subtitle}</p>
          </div>
        </div>

        <span className="glass-pill shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs text-slate-300">
          {tasks.length}
        </span>
      </header>

      {/* Tasks List or Drop Placeholder */}
      {sortedTasks.length > 0 ? (
        <div className="flex flex-1 flex-col gap-2.5">
          {sortedTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              quadrantMeta={quadrant}
              isBreakingDown={breakingDownTaskId === task.id}
              onToggleTask={onToggleTask}
              onDeleteTask={onDeleteTask}
              onGenerateSubtasks={onGenerateSubtasks}
              onToggleSubtask={onToggleSubtask}
              onDeleteSubtask={onDeleteSubtask}
            />
          ))}
        </div>
      ) : (
        <div
          className={cn(
            "flex flex-1 items-center justify-center rounded-xl border border-dashed p-6 text-center transition-colors",
            isOver
              ? "border-indigo-400/50 bg-indigo-500/10 text-indigo-200"
              : "border-white/10 bg-white/[0.015] text-slate-500"
          )}
        >
          <p className="max-w-[220px] text-xs leading-relaxed">
            {isOver ? "Отпустите карточку, чтобы перенести сюда" : quadrant.emptyHint}
          </p>
        </div>
      )}
    </section>
  );
}
