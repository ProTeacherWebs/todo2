import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getDbMode } from "@/db";
import { ensureDatabaseReady } from "@/db/init";
import { getAllTasksWithSubtasks, getTaskWithSubtasksById } from "@/db/queries";
import { tasks } from "@/db/schema";
import { getPreferredGeminiModel, isGeminiConfigured } from "@/lib/gemini";
import { clampPriorityReason, createId, toLocalDateKey } from "@/lib/utils";

export const dynamic = "force-dynamic";

const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(240),
  quadrant: z
    .enum([
      "urgent_important",
      "not_urgent_important",
      "urgent_not_important",
      "not_urgent_not_important",
    ])
    .default("not_urgent_important"),
  category: z.string().trim().min(1).max(40).default("Личное"),
  priorityReason: z.string().trim().min(1).max(160).default("Добавлено вручную"),
  deadline: z.string().nullable().optional(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function GET() {
  try {
    const allTasks = await getAllTasksWithSubtasks();
    return NextResponse.json({
      tasks: allTasks,
      meta: {
        dbMode: getDbMode(),
        geminiConfigured: isGeminiConfigured(),
        preferredModel: getPreferredGeminiModel(),
      },
    });
  } catch (error) {
    console.error("GET /api/tasks failed:", error);
    return NextResponse.json(
      { error: "Не удалось загрузить задачи из базы данных." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const parsed = createTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некорректные данные задачи." },
        { status: 400 }
      );
    }

    await ensureDatabaseReady();

    const id = createId();
    const now = new Date();
    const deadlineIso = parsed.data.deadline
      ? (() => {
          const dt = new Date(parsed.data.deadline);
          return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
        })()
      : null;

    const scheduledDate =
      parsed.data.scheduledDate ??
      (deadlineIso ? toLocalDateKey(new Date(deadlineIso)) : toLocalDateKey(now));

    await db.insert(tasks).values({
      id,
      title: parsed.data.title,
      quadrant: parsed.data.quadrant,
      category: parsed.data.category,
      priorityReason: clampPriorityReason(parsed.data.priorityReason),
      deadline: deadlineIso,
      scheduledDate,
      completed: false,
      completedAt: null,
      position: 0,
      createdAt: now.toISOString(),
    });

    const created = await getTaskWithSubtasksById(id);
    return NextResponse.json({ task: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks failed:", error);
    return NextResponse.json(
      { error: "Не удалось сохранить задачу в базу данных." },
      { status: 500 }
    );
  }
}
