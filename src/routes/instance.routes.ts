import { Router, type Request, type Response } from 'express';
import type { EvolutionClient } from '../evolution-client.js';

export function instanceRouter(client: EvolutionClient): Router {
  const router = Router();

  router.post('/', async (req: Request, res: Response) => {
    const { instanceName } = req.body as { instanceName?: string };
    if (!instanceName) {
      res.status(400).json({ error: 'instanceName is required' });
      return;
    }
    try {
      const data = await client.createInstance(instanceName);
      res.json({
        instanceName: data.instance.instanceName,
        instanceId: data.instance.instanceId,
        status: data.instance.status,
        token: data.hash,
        qrcode: data.qrcode,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  });

  router.get('/:name/qrcode', async (req: Request, res: Response) => {
    const { name } = req.params;
    try {
      const data = await client.getQrCode(name);
      res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  });

  router.get('/:name/status', async (req: Request, res: Response) => {
    const { name } = req.params;
    try {
      const data = await client.getConnectionState(name);
      res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  });

  return router;
}
