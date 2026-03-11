import 'dotenv/config';
import express from 'express';
import { config } from './config.js';
import { EvolutionClient } from './evolution-client.js';
import { initQueue, closeQueue, getQueue } from './queue/message.queue.js';
import { initQueueEvents } from './queue/queue.events.js';
import { instanceRouter } from './routes/instance.routes.js';
import { webhookRouter } from './routes/webhook.routes.js';

const app = express();
app.use(express.json());

const client = new EvolutionClient();

initQueue(client);
initQueueEvents();

app.use('/instance', instanceRouter(client));
app.use('/webhook', webhookRouter());

app.get('/health', async (_req, res) => {
  const q = getQueue();
  const [waiting, active, failed] = await Promise.all([
    q.getWaitingCount(),
    q.getActiveCount(),
    q.getFailedCount(),
  ]);
  res.json({ status: 'ok', queue: { waiting, active, failed } });
});

const server = app.listen(config.port, () => {
  console.log(`[server] Listening on http://localhost:${config.port}`);
});

async function shutdown(): Promise<void> {
  console.log('[server] Shutting down...');
  server.close();
  await closeQueue();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
