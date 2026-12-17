import { startApp } from "@lenso/core";
import { createD1Plugin } from "@lenso/db/d1";
import { createR2StoragePlugin } from "@lenso/storage/r2";
import { createTaskQueue, defineTask } from "@lenso/tasks";
import { createD1TaskProvider } from "@lenso/tasks/d1";
import { z } from "zod";

import { reconcileFailedUploads } from "./reconcile";
import * as schema from "./schema";

const maintenanceTask = (handler: () => Promise<{ deleted: number }>) =>
  defineTask({
    handler,
    input: z.strictObject({ slot: z.number().int().nonnegative() }),
    maxAttempts: 3,
    name: "reconcile-resource-uploads",
    result: (value) => value,
    retry: { delaySeconds: 1 },
  });
const drain = async (
  queue: ReturnType<typeof createTaskQueue>,
  task: ReturnType<typeof maintenanceTask>,
  scheduledTime: number
) => {
  const slot = Math.floor(scheduledTime / 60_000);
  const id = await queue.enqueue(
    task,
    { slot },
    { deduplicationKey: `upload-cleanup:${slot}` }
  );
  await queue.runBatch({ concurrency: 1, maxJobs: 3, timeoutMs: 30_000 });
  const status = await queue.get(id);
  if (status?.state !== "succeeded") {
    throw new Error(
      "Upload maintenance did not complete; inspect durable task state"
    );
  }
  return status;
};
export const runMaintenance = async (env: Env, scheduledTime: number) => {
  const database = createD1Plugin({
    binding: env.DB,
    id: "maintenance-database",
    schema,
  });
  const storage = createR2StoragePlugin({
    binding: env.FILES,
    id: "resource-files",
  });
  const running = await startApp({ plugins: [database, storage] });
  const task = maintenanceTask(() =>
    reconcileFailedUploads(running.get(database), running.get(storage))
  );
  const queue = createTaskQueue({
    provider: await createD1TaskProvider({
      database: env.DB,
      queueName: "resource-maintenance",
    }),
    tasks: [task],
  });
  try {
    return await drain(queue, task, scheduledTime);
  } finally {
    await queue.close();
    await running.stop();
  }
};
