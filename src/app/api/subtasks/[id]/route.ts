import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/init";
import { subtasks } from "@/db/schema";

const patchSubtaskSchema = z.object({
  completed: z.boolean().optional(),
  title: z.string().trim().min(1).max(200).optional(),
});

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const body = (await request.json()) as unknown;
    const parsed = patchSubtaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некорректные данные подзадачи." },
        { status: 400 }
      );
    }

    await ensureDatabaseReady();

    const [existing] = await db
      .select()
      .from(subtasks)
      .where(eq(subtasks.id, id));

    if (!existing) {
      return NextResponse.json(
        { error: "Подзадача не найдена." },
        { status: 404 }
      );
    }

    const updates: Partial<typeof subtasks.$inferInsert> = {};
    if (parsed.data.completed !== undefined) {
      updates.completed = parsed.data.completed;
    }
    if (parsed.data.title !== undefined) {
      updates.title = parsed.data.title;
    }

    if (Object.keys(updates).length > 0) {
      await db.update(subtasks).set(updates).where(eq(subtasks.id, id));
    }

    const [updated] = await db
      .select()
      .from(subtasks)
      .where(eq(subtasks.id, id));

    return NextResponse.json({
      subtask: {
        id: updated.id,
        taskId: updated.taskId,
        title: updated.title,
        completed: Boolean(updated.completed),
        position: updated.position,
      },
    });
  } catch (error) {
    console.error("PATCH /api/subtasks/[id] failed:", error);
    return NextResponse.json(
      { error: "Не удалось обновить подзадачу." },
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

    const [existing] = await db
      .select()
      .from(subtasks)
      .where(eq(subtasks.id, id));

    if (!existing) {
      return NextResponse.json(
        { error: "Подзадача не найдена." },
        { status: 404 }
      );
    }

    await db.delete(subtasks).where(eq(subtasks.id, id));
    return NextResponse.json({ deletedId: id });
  } catch (error) {
    console.error("DELETE /api/subtasks/[id] failed:", error);
    return NextResponse.json(
      { error: "Не удалось удалить подзадачу." },
      { status: 500 }
    );
  }
}
