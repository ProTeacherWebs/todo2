import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { z } from "zod";
import { clampPriorityReason } from "@/lib/utils";
import type { Quadrant } from "@/types/task";

const DEFAULT_FLASH_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
] as const;

let cachedWorkingModel: string | null = null;

export class GeminiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiConfigError";
  }
}

export class GeminiApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiApiError";
  }
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getPreferredGeminiModel(): string {
  const envModel = process.env.GEMINI_MODEL?.trim();
  return cachedWorkingModel || envModel || DEFAULT_FLASH_MODELS[0];
}

function getModelCandidates(): string[] {
  const envModel = process.env.GEMINI_MODEL?.trim();
  const ordered = [
    ...(cachedWorkingModel ? [cachedWorkingModel] : []),
    ...(envModel ? [envModel] : []),
    ...DEFAULT_FLASH_MODELS,
  ];
  return Array.from(new Set(ordered.filter(Boolean)));
}

function isModelUnavailableError(error: unknown): boolean {
  const raw =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : String(error ?? "");
  const lower = raw.toLowerCase();
  return (
    lower.includes("404") ||
    lower.includes("not_found") ||
    lower.includes("not found") ||
    lower.includes("is not supported") ||
    lower.includes("deprecated") ||
    lower.includes("unsupported model")
  );
}

function isAuthError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const lower = raw.toLowerCase();
  return (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied") ||
    lower.includes("401") ||
    lower.includes("403")
  );
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigError(
      "GEMINI_API_KEY не задан на сервере. Добавьте ключ в файл .env.local и перезапустите сервер."
    );
  }
  return new GoogleGenAI({ apiKey });
}

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

async function generateStructuredJson<T>(options: {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
  zodSchema: z.ZodType<T>;
}): Promise<{ data: T; model: string }> {
  const ai = getClient();
  const candidates = getModelCandidates();
  let lastError: unknown = null;

  for (const model of candidates) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: options.prompt,
        config: {
          systemInstruction: options.systemInstruction,
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: options.responseSchema,
        },
      });

      const rawText = response.text;
      if (!rawText || !rawText.trim()) {
        throw new GeminiApiError("Gemini вернул пустой ответ.");
      }

      const parsedJson = JSON.parse(stripJsonCodeFences(rawText)) as unknown;
      const validated = options.zodSchema.parse(parsedJson);
      cachedWorkingModel = model;
      return { data: validated, model };
    } catch (error) {
      lastError = error;

      if (isAuthError(error)) {
        throw new GeminiApiError(
          "Неверный или неактивный GEMINI_API_KEY. Проверьте ключ в .env.local."
        );
      }

      if (isModelUnavailableError(error)) {
        if (cachedWorkingModel === model) {
          cachedWorkingModel = null;
        }
        continue;
      }

      throw new GeminiApiError(
        "Не удалось обработать запрос через Gemini API. Попробуйте ещё раз."
      );
    }
  }

  const fallbackHint =
    lastError instanceof Error && lastError.message
      ? ` (${lastError.message.slice(0, 120)})`
      : "";
  throw new GeminiApiError(
    `Ни одна из моделей Gemini Flash (${candidates.join(", ")}) не ответила${fallbackHint}.`
  );
}

const brainDumpZodSchema = z.object({
  tasks: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(240),
        quadrant: z.enum([
          "urgent_important",
          "not_urgent_important",
          "urgent_not_important",
          "not_urgent_not_important",
        ]),
        category: z.string().trim().min(1).max(40),
        deadline: z.string().nullable(),
        priorityReason: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(15),
});

const brainDumpResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    tasks: {
      type: Type.ARRAY,
      description: "Список извлечённых задач пользователя.",
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "Краткая, понятная формулировка задачи на русском языке.",
          },
          quadrant: {
            type: Type.STRING,
            enum: [
              "urgent_important",
              "not_urgent_important",
              "urgent_not_important",
              "not_urgent_not_important",
            ],
            description: "Квадрант матрицы Эйзенхауэра.",
          },
          category: {
            type: Type.STRING,
            description:
              "Одна короткая категория (Работа, Личное, Здоровье, Финансы, Дом, Учёба или Другое).",
          },
          deadline: {
            type: Type.STRING,
            nullable: true,
            description:
              "Дедлайн в формате ISO 8601 (например, 2026-11-22T15:00:00) либо null, если срок не указан.",
          },
          priorityReason: {
            type: Type.STRING,
            description: "Причина выбранного приоритета на русском языке, строго до 7 слов.",
          },
        },
        required: ["title", "quadrant", "category", "deadline", "priorityReason"],
      },
    },
  },
  required: ["tasks"],
};

export interface ExtractedBrainDumpTask {
  title: string;
  quadrant: Quadrant;
  category: string;
  deadline: string | null;
  priorityReason: string;
}

function normalizeIsoDeadline(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") return null;

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed.toISOString();
}

export async function parseBrainDumpWithGemini(input: {
  text: string;
  localDate: string;
  timezone: string;
}): Promise<{ tasks: ExtractedBrainDumpTask[]; model: string }> {
  const systemInstruction = [
    "Ты — интеллектуальный ассистент планирования задач по матрице Эйзенхауэра.",
    `Текущая локальная дата пользователя: ${input.localDate}. Часовой пояс: ${input.timezone}.`,
    "Извлеки из свободного текста пользователя все конкретные задачи (от 1 до 15).",
    "Правила:",
    "1. Заголовок задачи (title) пиши кратко и по делу на русском языке.",
    "2. Определи квадрант (quadrant): urgent_important, not_urgent_important, urgent_not_important или not_urgent_not_important.",
    "3. Определи категорию (category): Работа, Личное, Здоровье, Финансы, Дом, Учёба или Другое.",
    "4. Если в тексте упоминается срок («сегодня», «завтра», «к пятнице», время «до 15:00» и т.д.), преобразуй его в точную дату/время ISO 8601 относительно текущей даты. Если время не указано, ставь 18:00 локального времени. Если срока нет — верни null.",
    "5. Поле priorityReason — краткое обоснование приоритета на русском языке, СТРОГО не более 7 слов.",
  ].join("\n");

  const { data, model } = await generateStructuredJson({
    systemInstruction,
    prompt: `Разбери следующий текст на задачи:\n"""\n${input.text}\n"""`,
    responseSchema: brainDumpResponseSchema,
    zodSchema: brainDumpZodSchema,
  });

  const normalizedTasks: ExtractedBrainDumpTask[] = data.tasks.map((item) => ({
    title: item.title,
    quadrant: item.quadrant,
    category: item.category,
    deadline: normalizeIsoDeadline(item.deadline),
    priorityReason:
      clampPriorityReason(item.priorityReason) || "Приоритет оценён ИИ",
  }));

  return { tasks: normalizedTasks, model };
}

const subtasksZodSchema = z.object({
  subtasks: z.array(z.string().trim().min(1).max(200)).min(2).max(6),
});

const subtasksResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    subtasks: {
      type: Type.ARRAY,
      description: "Список от 3 до 5 конкретных подзадач на русском языке.",
      items: {
        type: Type.STRING,
      },
    },
  },
  required: ["subtasks"],
};

export async function generateSubtasksWithGemini(task: {
  title: string;
  category: string;
  priorityReason: string;
  quadrant: Quadrant;
}): Promise<{ subtasks: string[]; model: string }> {
  const systemInstruction = [
    "Ты — помощник по декомпозиции задач.",
    "Разбей переданную задачу на 3–5 конкретных, последовательных и понятных подзадач на русском языке.",
    "Каждая подзадача должна начинаться с глагола и быть краткой (до 10 слов).",
  ].join("\n");

  const prompt = [
    `Задача: ${task.title}`,
    `Категория: ${task.category}`,
    `Квадрант: ${task.quadrant}`,
    `Обоснование приоритета: ${task.priorityReason}`,
  ].join("\n");

  const { data, model } = await generateStructuredJson({
    systemInstruction,
    prompt,
    responseSchema: subtasksResponseSchema,
    zodSchema: subtasksZodSchema,
  });

  return { subtasks: data.subtasks, model };
}
