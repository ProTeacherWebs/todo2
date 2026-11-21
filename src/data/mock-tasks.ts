import { addDays, toLocalDateKey } from "@/lib/utils";
import type { Task } from "@/types/task";

function atLocalTime(baseDate: Date, dayOffset: number, hours: number, minutes: number): string {
  const target = addDays(baseDate, dayOffset);
  target.setHours(hours, minutes, 0, 0);
  return target.toISOString();
}

export function createSeedTasks(todayDate: Date): Task[] {
  const todayKey = toLocalDateKey(todayDate);
  const yesterdayKey = toLocalDateKey(addDays(todayDate, -1));
  const twoDaysAgoKey = toLocalDateKey(addDays(todayDate, -2));
  const tomorrowKey = toLocalDateKey(addDays(todayDate, 1));

  return [
    {
      id: "seed-1",
      title: "Отправить финальный отчёт клиенту",
      quadrant: "urgent_important",
      category: "Работа",
      priorityReason: "Жёсткий дедлайн и прямой эффект на проект",
      deadline: atLocalTime(todayDate, 0, 19, 30),
      scheduledDate: todayKey,
      completed: false,
      completedAt: null,
      position: 0,
      createdAt: atLocalTime(todayDate, -1, 10, 0),
      subtasks: [
        {
          id: "seed-1-sub-1",
          taskId: "seed-1",
          title: "Сверить итоговые цифры в таблице",
          completed: true,
          position: 0,
        },
        {
          id: "seed-1-sub-2",
          taskId: "seed-1",
          title: "Добавить короткий вывод и рекомендации",
          completed: false,
          position: 1,
        },
        {
          id: "seed-1-sub-3",
          taskId: "seed-1",
          title: "Отправить письмо и прикрепить PDF",
          completed: false,
          position: 2,
        },
      ],
    },
    {
      id: "seed-2",
      title: "Оплатить интернет и мобильную связь",
      quadrant: "urgent_important",
      category: "Финансы",
      priorityReason: "Без оплаты отключат связь уже сегодня",
      deadline: atLocalTime(todayDate, 0, 21, 0),
      scheduledDate: todayKey,
      completed: true,
      completedAt: atLocalTime(todayDate, 0, 11, 20),
      position: 1,
      createdAt: atLocalTime(todayDate, -1, 12, 0),
      subtasks: [],
    },
    {
      id: "seed-3",
      title: "Составить план тренировок и питания на месяц",
      quadrant: "not_urgent_important",
      category: "Здоровье",
      priorityReason: "Укрепляет энергию и режим на дистанции",
      deadline: atLocalTime(todayDate, 1, 18, 0),
      scheduledDate: tomorrowKey,
      completed: false,
      completedAt: null,
      position: 0,
      createdAt: atLocalTime(todayDate, -2, 14, 0),
      subtasks: [
        {
          id: "seed-3-sub-1",
          taskId: "seed-3",
          title: "Выбрать 3 дня для силовых тренировок",
          completed: false,
          position: 0,
        },
        {
          id: "seed-3-sub-2",
          taskId: "seed-3",
          title: "Собрать список полезных завтраков",
          completed: false,
          position: 1,
        },
      ],
    },
    {
      id: "seed-4",
      title: "Пройти модуль по архитектуре Next.js",
      quadrant: "not_urgent_important",
      category: "Учёба",
      priorityReason: "Повышает скорость разработки ключевых фич",
      deadline: atLocalTime(todayDate, -1, 20, 0),
      scheduledDate: yesterdayKey,
      completed: true,
      completedAt: atLocalTime(todayDate, -1, 19, 15),
      position: 1,
      createdAt: atLocalTime(todayDate, -3, 9, 0),
      subtasks: [],
    },
    {
      id: "seed-5",
      title: "Заказать корм для кота и бытовую химию",
      quadrant: "urgent_not_important",
      category: "Дом",
      priorityReason: "Бытовая рутина требует оформления заказа сегодня",
      deadline: atLocalTime(todayDate, 0, 22, 0),
      scheduledDate: todayKey,
      completed: false,
      completedAt: null,
      position: 0,
      createdAt: atLocalTime(todayDate, 0, 9, 30),
      subtasks: [],
    },
    {
      id: "seed-6",
      title: "Подтвердить встречу в календаре с подрядчиком",
      quadrant: "urgent_not_important",
      category: "Работа",
      priorityReason: "Короткий ответ освободит слот коллегам",
      deadline: atLocalTime(todayDate, -1, 17, 0),
      scheduledDate: yesterdayKey,
      completed: false,
      completedAt: null,
      position: 1,
      createdAt: atLocalTime(todayDate, -2, 16, 0),
      subtasks: [],
    },
    {
      id: "seed-7",
      title: "Разобрать сохранённые статьи и закладки",
      quadrant: "not_urgent_not_important",
      category: "Личное",
      priorityReason: "Не влияет на ключевые цели недели",
      deadline: atLocalTime(todayDate, -2, 20, 0),
      scheduledDate: twoDaysAgoKey,
      completed: true,
      completedAt: atLocalTime(todayDate, -2, 19, 40),
      position: 0,
      createdAt: atLocalTime(todayDate, -4, 15, 0),
      subtasks: [],
    },
    {
      id: "seed-8",
      title: "Подобрать новый фильм на выходные",
      quadrant: "not_urgent_not_important",
      category: "Личное",
      priorityReason: "Лёгкий досуг без жёстких сроков",
      deadline: null,
      scheduledDate: todayKey,
      completed: false,
      completedAt: null,
      position: 1,
      createdAt: atLocalTime(todayDate, 0, 13, 0),
      subtasks: [],
    },
  ];
}
