import { Queue, Worker, type Job } from 'bullmq';
import { config } from '../config.js';
import type { EvolutionClient } from '../evolution-client.js';
import type { SendMessageJobData } from '../types.js';

const QUEUE_NAME = 'send-message';

const RETRY_DELAYS = [5_000, 15_000, 45_000, 120_000, 300_000];

function redisConnection() {
  const url = new URL(config.redisUrl);
  return {
    host: url.hostname,
    port: parseInt(url.port || '6379', 10),
    password: url.password || undefined,
    db: url.pathname ? parseInt(url.pathname.slice(1) || '0', 10) : 0,
    maxRetriesPerRequest: null as null,
  };
}

let queue: Queue;
let worker: Worker;

export function initQueue(client: EvolutionClient): void {
  const connection = redisConnection();

  queue = new Queue(QUEUE_NAME, {
    connection,
    defaultJobOptions: {
      attempts: 5,
      backoff: { type: 'custom' },
      removeOnComplete: { count: 1000, age: 3600 },
      removeOnFail: { count: 500, age: 86400 },
    },
  });

  worker = new Worker(
    QUEUE_NAME,
    async (job: Job) => {
      const { instanceName, number, text } = job.data as SendMessageJobData;
      await client.sendText(instanceName, number, text);
    },
    {
      connection: redisConnection(),
      concurrency: config.queueConcurrency,
      limiter: {
        max: config.queueRateLimit,
        duration: 1000,
      },
      settings: {
        backoffStrategy: (attemptsMade: number) =>
          RETRY_DELAYS[attemptsMade - 1] ?? RETRY_DELAYS[RETRY_DELAYS.length - 1],
      },
    },
  );
}

export async function addMessageJob(data: SendMessageJobData): Promise<string> {
  const job = await queue.add('send', data);
  return job.id!;
}

export async function addMessageJobs(jobs: SendMessageJobData[]): Promise<string[]> {
  const bulk = jobs.map((data) => ({ name: 'send', data }));
  const added = await queue.addBulk(bulk);
  return added.map((j) => j.id!);
}

export function getQueue(): Queue {
  return queue;
}

export async function closeQueue(): Promise<void> {
  await worker.close();
  await queue.close();
}
