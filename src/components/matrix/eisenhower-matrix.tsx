"use client";

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { QuadrantColumn } from "@/components/matrix/quadrant-column";
import { TaskCardOverlay } from "@/components/matrix/task-card";
import { QUADRANTS, type Quadrant, type Task } from "@/types/task";

interface EisenhowerMatrixProps {
  tasks: Task[];
  breakingDownTaskId: string | null;
  onMoveTask: (taskId: string, targetQuadrant: Quadrant) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onGenerateSubtasks: (task: Task) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
}

const VALID_QUADRANT_IDS = new Set<string>(QUADRANTS.map((q) => q.id));

export function EisenhowerMatrix({
  tasks,
  breakingDownTaskId,
  onMoveTask,
  onToggleTask,
  onDeleteTask,
  onGenerateSubtasks,
  onToggleSubtask,
  onDeleteSubtask,
}: EisenhowerMatrixProps) {
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 180,
        tolerance: 6,
      },
    }),
    useSensor(KeyboardSensor)
  );

  const activeTask = activeTaskId
    ? tasks.find((task) => task.id === activeTaskId) ?? null
    : null;

  const activeQuadrantMeta = activeTask
    ? QUADRANTS.find((q) => q.id === activeTask.quadrant) ?? QUADRANTS[0]
    : QUADRANTS[0];

  const handleDragStart = (event: DragStartEvent) => {
    setActiveTaskId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTaskId(null);

    if (!over) return;

    const targetId = String(over.id);
    if (!VALID_QUADRANT_IDS.has(targetId)) return;

    const draggedTask = tasks.find((task) => task.id === String(active.id));
    if (!draggedTask) return;

    const targetQuadrant = targetId as Quadrant;
    if (draggedTask.quadrant !== targetQuadrant) {
      onMoveTask(draggedTask.id, targetQuadrant);
    }
  };

  const handleDragCancel = () => {
    setActiveTaskId(null);
  };

  return (
    <DndContext
      id="eisenhower-matrix-dnd"
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {QUADRANTS.map((quadrant) => {
          const quadrantTasks = tasks.filter(
            (task) => task.quadrant === quadrant.id
          );

          return (
            <QuadrantColumn
              key={quadrant.id}
              quadrant={quadrant}
              tasks={quadrantTasks}
              breakingDownTaskId={breakingDownTaskId}
              onToggleTask={onToggleTask}
              onDeleteTask={onDeleteTask}
              onGenerateSubtasks={onGenerateSubtasks}
              onToggleSubtask={onToggleSubtask}
              onDeleteSubtask={onDeleteSubtask}
            />
          );
        })}
      </div>

      <DragOverlay dropAnimation={{ duration: 180, easing: "ease-out" }}>
        {activeTask ? (
          <TaskCardOverlay
            task={activeTask}
            quadrantMeta={activeQuadrantMeta}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
