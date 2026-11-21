import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/init";
import { tasks } from "@/db/schema";
import {
  GeminiApiError,
  GeminiConfigError,
  parseBrainDumpWithGemini,
} from "@/lib/gemini";
import { createId, toLocalDateKey } from "@/lib/utils";
import type { Task } from "@/types/task";

const brainDumpRequestSchema = z.object({
  text: z.string().trim().min(2, "Текст слишком короткий").max(4000),
  localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
});

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const parsed = brainDumpRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Введите хотя бы пару слов для разбора задач." },
        { status: 400 }
      );
    }

    const fallbackDate = toLocalDateKey(new Date());
    const localDate = parsed.data.localDate ?? fallbackDate;
    const timezone = parsed.data.timezone ?? "UTC";

    const { tasks: aiTasks, model } = await parseBrainDumpWithGemini({
      text: parsed.data.text,
      localDate,
      timezone,
    });

    await ensureDatabaseReady();

    const nowIso = new Date().toISOString();
    const createdTasks: Task[] = aiTasks.map((item, idx) => {
      const scheduledDate = item.deadline
        ? toLocalDateKey(new Date(item.deadline))
        : localDate;

      return {
        id: createId(),
        title: item.title,
        quadrant: item.quadrant,
        category: item.category,
        priorityReason: item.priorityReason,
        deadline: item.deadline,
        scheduledDate,
        completed: false,
        completedAt: null,
        position: idx,
        subtasks: [],
        createdAt: nowIso,
      };
    });

    await db.transaction(async (tx) => {
      for (const task of createdTasks) {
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
      }
    });

    return NextResponse.json({ tasks: createdTasks, model }, { status: 201 });
  } catch (error) {
    if (error instanceof GeminiConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof GeminiApiError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    console.error("POST /api/ai/brain-dump failed:", error);
    return NextResponse.json(
      { error: "Ошибка при разборе задач." },
      { status: 500 }
    );
  }
}
