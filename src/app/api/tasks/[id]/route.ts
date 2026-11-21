import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/init";
import { getTaskWithSubtasksById } from "@/db/queries";
import { subtasks, tasks } from "@/db/schema";
import { clampPriorityReason } from "@/lib/utils";

const patchTaskSchema = z.object({
  title: z.string().trim().min(1).max(240).optional(),
  quadrant: z
    .enum([
      "urgent_important",
      "not_urgent_important",
      "urgent_not_important",
      "not_urgent_not_important",
    ])
    .optional(),
  completed: z.boolean().optional(),
  position: z.number().int().min(0).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  deadline: z.string().nullable().optional(),
  priorityReason: z.string().trim().min(1).max(160).optional(),
});

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const body = (await request.json()) as unknown;
    const parsed = patchTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некорректные поля для обновления задачи." },
        { status: 400 }
      );
    }

    await ensureDatabaseReady();

    const [existing] = await db.select().from(tasks).where(eq(tasks.id, id));
    if (!existing) {
      return NextResponse.json(
        { error: "Задача не найдена." },
        { status: 404 }
      );
    }

    const updates: Partial<typeof tasks.$inferInsert> = {};

    if (parsed.data.title !== undefined) updates.title = parsed.data.title;
    if (parsed.data.quadrant !== undefined) updates.quadrant = parsed.data.quadrant;
    if (parsed.data.position !== undefined) updates.position = parsed.data.position;
    if (parsed.data.category !== undefined) updates.category = parsed.data.category;
    if (parsed.data.priorityReason !== undefined) {
      updates.priorityReason = clampPriorityReason(parsed.data.priorityReason);
    }
    if (parsed.data.deadline !== undefined) {
      if (parsed.data.deadline === null) {
        updates.deadline = null;
      } else {
        const dt = new Date(parsed.data.deadline);
        updates.deadline = Number.isNaN(dt.getTime()) ? null : dt.toISOString();
      }
    }
    if (parsed.data.completed !== undefined) {
      updates.completed = parsed.data.completed;
      updates.completedAt = parsed.data.completed
        ? new Date().toISOString()
        : null;
    }

    if (Object.keys(updates).length > 0) {
      await db.update(tasks).set(updates).where(eq(tasks.id, id));
    }

    const updated = await getTaskWithSubtasksById(id);
    return NextResponse.json({ task: updated });
  } catch (error) {
    console.error("PATCH /api/tasks/[id] failed:", error);
    return NextResponse.json(
      { error: "Не удалось обновить задачу." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    await ensureDatabaseReady();

    const [existing] = await db.select().from(tasks).where(eq(tasks.id, id));
    if (!existing) {
      return NextResponse.json(
        { error: "Задача не найдена." },
        { status: 404 }
      );
    }

    // Delete child subtasks explicitly before task row for remote HTTP Turso compatibility
    await db.delete(subtasks).where(eq(subtasks.taskId, id));
    await db.delete(tasks).where(eq(tasks.id, id));

    return NextResponse.json({ deletedId: id });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] failed:", error);
    return NextResponse.json(
      { error: "Не удалось удалить задачу." },
      { status: 500 }
    );
  }
}
