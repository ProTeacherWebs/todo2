import { NextResponse } from "next/server";
import { createSeedTasks } from "@/data/mock-tasks";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/init";
import { getAllTasksWithSubtasks } from "@/db/queries";
import { subtasks, tasks } from "@/db/schema";

export async function POST() {
  try {
    await ensureDatabaseReady();

    const seedTasks = createSeedTasks(new Date());

    await db.transaction(async (tx) => {
      await tx.delete(subtasks);
      await tx.delete(tasks);

      for (const task of seedTasks) {
        await tx.insert(tasks).values({
          id: task.id,
          title: task.title,
          quadrant: task.quadrant,
          category: task.category,
          priorityReason: task.priorityReason,
          deadline: task.deadline,
          scheduledDate: task.scheduledDate,
          completed: task.completed,
          completedAt: task.completedAt,
          position: task.position,
          createdAt: task.createdAt,
        });

        for (const sub of task.subtasks) {
          await tx.insert(subtasks).values({
            id: sub.id,
            taskId: task.id,
            title: sub.title,
            completed: sub.completed,
            position: sub.position,
          });
        }
      }
    });

    const loaded = await getAllTasksWithSubtasks();
    return NextResponse.json({ tasks: loaded }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks/seed failed:", error);
    return NextResponse.json(
      { error: "Не удалось загрузить демонстрационные задачи в базу." },
      { status: 500 }
    );
  }
}
