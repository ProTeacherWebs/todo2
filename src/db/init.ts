import { client } from "./index";

let initPromise: Promise<void> | null = null;

async function runMigrations(): Promise<void> {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      quadrant TEXT NOT NULL,
      category TEXT NOT NULL,
      priority_reason TEXT NOT NULL,
      deadline TEXT,
      scheduled_date TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS subtasks (
      id TEXT PRIMARY KEY NOT NULL,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      position INTEGER NOT NULL DEFAULT 0
    )
  `);

  await client.execute(`
    CREATE INDEX IF NOT EXISTS idx_subtasks_task_id ON subtasks(task_id)
  `);
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!initPromise) {
    initPromise = runMigrations().catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  await initPromise;
}
