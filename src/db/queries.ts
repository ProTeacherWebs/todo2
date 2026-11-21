import { asc, desc, eq } from "drizzle-orm";
import { db } from "./index";
import { ensureDatabaseReady } from "./init";
import { subtasks, tasks, type SubtaskRow, type TaskRow } from "./schema";
import type { Subtask, Task } from "@/types/task";

function mapSubtaskRow(row: SubtaskRow): Subtask {
  return {
    id: row.id,
    taskId: row.taskId,
    title: row.title,
    completed: Boolean(row.completed),
    position: row.position,
  };
}

function mapTaskRow(row: TaskRow, taskSubtasks: Subtask[]): Task {
  return {
    id: row.id,
    title: row.title,
    quadrant: row.quadrant,
    category: row.category,
    priorityReason: row.priorityReason,
    deadline: row.deadline ?? null,
    scheduledDate: row.scheduledDate,
    completed: Boolean(row.completed),
    completedAt: row.completedAt ?? null,
    position: row.position,
    subtasks: taskSubtasks,
    createdAt: row.createdAt,
  };
}

export async function getAllTasksWithSubtasks(): Promise<Task[]> {
  await ensureDatabaseReady();

  const [taskRows, subtaskRows] = await Promise.all([
    db
      .select()
      .from(tasks)
      .orderBy(asc(tasks.position), desc(tasks.createdAt)),
    db.select().from(subtasks).orderBy(asc(subtasks.position)),
  ]);

  const subtasksByTask = new Map<string, Subtask[]>();
  for (const row of subtaskRows) {
    const mapped = mapSubtaskRow(row);
    const list = subtasksByTask.get(row.taskId);
    if (list) {
      list.push(mapped);
    } else {
      subtasksByTask.set(row.taskId, [mapped]);
    }
  }

  return taskRows.map((row) =>
    mapTaskRow(row, subtasksByTask.get(row.id) ?? [])
  );
}

export async function getTaskWithSubtasksById(id: string): Promise<Task | null> {
  await ensureDatabaseReady();

  const [taskRow] = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!taskRow) return null;

  const subtaskRows = await db
    .select()
    .from(subtasks)
    .where(eq(subtasks.taskId, id))
    .orderBy(asc(subtasks.position));

  return mapTaskRow(taskRow, subtaskRows.map(mapSubtaskRow));
}
