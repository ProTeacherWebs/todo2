import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/init";
import { subtasks, tasks } from "@/db/schema";
import {
  GeminiApiError,
  GeminiConfigError,
  generateSubtasksWithGemini,
} from "@/lib/gemini";
import { createId } from "@/lib/utils";
import type { Subtask } from "@/types/task";

const subtasksRequestSchema = z.object({
  taskId: z.string().trim().min(1),
});

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const parsed = subtasksRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Не указан идентификатор задачи." },
        { status: 400 }
      );
    }

    await ensureDatabaseReady();

    const [taskRow] = await db
      .select()
      .from(tasks)
      .where(eq(tasks.id, parsed.data.taskId));

    if (!taskRow) {
      return NextResponse.json(
        { error: "Задача не найдена в базе данных." },
        { status: 404 }
      );
    }

    const { subtasks: stepTitles, model } = await generateSubtasksWithGemini({
      title: taskRow.title,
      category: taskRow.category,
      priorityReason: taskRow.priorityReason,
      quadrant: taskRow.quadrant,
    });

    const createdSubtasks: Subtask[] = stepTitles.map((title, idx) => ({
      id: createId(),
      taskId: taskRow.id,
      title,
      completed: false,
      position: idx,
    }));

    await db.transaction(async (tx) => {
      await tx.delete(subtasks).where(eq(subtasks.taskId, taskRow.id));
      for (const sub of createdSubtasks) {
        await tx.insert(subtasks).values({
          id: sub.id,
          taskId: sub.taskId,
          title: sub.title,
          completed: sub.completed,
          position: sub.position,
        });
      }
    });

    return NextResponse.json(
      { subtasks: createdSubtasks, model },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof GeminiConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof GeminiApiError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    console.error("POST /api/ai/subtasks failed:", error);
    return NextResponse.json(
      { error: "Ошибка при создании подзадач." },
      { status: 500 }
    );
  }
}
