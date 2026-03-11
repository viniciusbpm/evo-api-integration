import { QueueEvents } from 'bullmq';
import { config } from '../config.js';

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

export function initQueueEvents(): void {
  const events = new QueueEvents('send-message', {
    connection: redisConnection(),
  });

  events.on('completed', ({ jobId }) => {
    console.log(`[queue] Job ${jobId} completed`);
  });

  events.on('failed', ({ jobId, failedReason }) => {
    console.error(`[queue] Job ${jobId} failed: ${failedReason}`);
  });

  events.on('stalled', ({ jobId }) => {
    console.warn(`[queue] Job ${jobId} stalled`);
  });
}
