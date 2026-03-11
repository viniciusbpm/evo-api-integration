import { Router, type Request, type Response } from 'express';
import { addMessageJob, addMessageJobs, getQueue } from '../queue/message.queue.js';
import { config } from '../config.js';

export function webhookRouter(): Router {
  const router = Router();

  router.post('/send-message', async (req: Request, res: Response) => {
    const { number, text, instanceName } = req.body as {
      number?: string;
      text?: string;
      instanceName?: string;
    };

    if (!number || !text) {
      res.status(400).json({ error: 'number and text are required' });
      return;
    }

    try {
      const jobId = await addMessageJob({
        instanceName: instanceName ?? config.defaultInstanceName,
        number,
        text,
      });
      res.status(202).json({ jobId, status: 'queued' });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  });

  router.post('/send-message/batch', async (req: Request, res: Response) => {
    const { messages, instanceName } = req.body as {
      messages?: Array<{ number: string; text: string }>;
      instanceName?: string;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'messages array is required and must not be empty' });
      return;
    }

    const invalid = messages.find((m) => !m.number || !m.text);
    if (invalid) {
      res.status(400).json({ error: 'each message must have number and text' });
      return;
    }

    try {
      const resolvedInstance = instanceName ?? config.defaultInstanceName;
      const jobs = messages.map((m) => ({
        instanceName: resolvedInstance,
        number: m.number,
        text: m.text,
      }));
      const jobIds = await addMessageJobs(jobs);
      res.status(202).json({ jobIds, count: jobIds.length, status: 'queued' });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  });

  router.get('/send-message/:jobId', async (req: Request, res: Response) => {
    const { jobId } = req.params;
    try {
      const job = await getQueue().getJob(jobId);
      if (!job) {
        res.status(404).json({ error: 'Job not found' });
        return;
      }
      const state = await job.getState();
      res.json({
        jobId,
        state,
        data: job.data,
        failedReason: job.failedReason ?? undefined,
        attemptsMade: job.attemptsMade,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  });

  return router;
}
