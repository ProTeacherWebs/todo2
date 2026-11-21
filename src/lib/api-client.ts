import type { Quadrant, Subtask, Task } from "@/types/task";

export interface BackendMeta {
  dbMode: "turso" | "local";
  geminiConfigured: boolean;
  preferredModel: string;
}

export interface TasksResponse {
  tasks: Task[];
  meta: BackendMeta;
}

async function requestJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      data.error || `Ошибка сервера (${response.status}). Попробуйте ещё раз.`
    );
  }

  return data as T;
}

export async function fetchTasks(): Promise<TasksResponse> {
  return requestJson<TasksResponse>("/api/tasks", { method: "GET" });
}

export async function seedDemoTasks(): Promise<Task[]> {
  const data = await requestJson<{ tasks: Task[] }>("/api/tasks/seed", {
    method: "POST",
  });
  return data.tasks;
}

export async function patchTask(
  taskId: string,
  payload: Partial<{
    title: string;
    quadrant: Quadrant;
    completed: boolean;
    position: number;
    category: string;
    deadline: string | null;
    priorityReason: string;
  }>
): Promise<Task> {
  const data = await requestJson<{ task: Task }>(`/api/tasks/${taskId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data.task;
}

export async function deleteTask(taskId: string): Promise<void> {
  await requestJson<{ deletedId: string }>(`/api/tasks/${taskId}`, {
    method: "DELETE",
  });
}

export async function patchSubtask(
  subtaskId: string,
  payload: Partial<{ completed: boolean; title: string }>
): Promise<Subtask> {
  const data = await requestJson<{ subtask: Subtask }>(
    `/api/subtasks/${subtaskId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return data.subtask;
}

export async function deleteSubtask(subtaskId: string): Promise<void> {
  await requestJson<{ deletedId: string }>(`/api/subtasks/${subtaskId}`, {
    method: "DELETE",
  });
}

export async function analyzeBrainDump(input: {
  text: string;
  localDate: string;
  timezone: string;
}): Promise<{ tasks: Task[]; model: string }> {
  return requestJson<{ tasks: Task[]; model: string }>("/api/ai/brain-dump", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function generateTaskSubtasks(
  taskId: string
): Promise<{ subtasks: Subtask[]; model: string }> {
  return requestJson<{ subtasks: Subtask[]; model: string }>(
    "/api/ai/subtasks",
    {
      method: "POST",
      body: JSON.stringify({ taskId }),
    }
  );
}
