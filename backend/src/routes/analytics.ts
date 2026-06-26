/**
 * Analytics routes — Ingest telemetry, usage data, and performance metrics
 * POST /api/analytics/track
 * GET  /api/analytics/summary
 */
import { Router, Request, Response } from 'express';
import { z } from 'zod';

const router = Router();

const trackSchema = z.object({
  deviceId: z.string(),
  events: z.array(
    z.object({
      name: z.string(),
      timestamp: z.string(),
      properties: z.record(z.any()).optional(),
    })
  ),
});

// POST /api/analytics/track
router.post('/track', async (req: Request, res: Response) => {
  try {
    const body = trackSchema.parse(req.body);
    
    // In production, this would go into TimescaleDB, ClickHouse, or PostHog
    console.log(`[ANALYTICS] Received ${body.events.length} events from ${body.deviceId}`);
    
    res.status(202).json({ success: true, ingested: body.events.length });
  } catch (e: any) {
    if (e.name === 'ZodError') return res.status(400).json({ error: e.errors });
    res.status(500).json({ error: 'Failed to process analytics' });
  }
});

// GET /api/analytics/summary
// Usually protected for admin dashboards
router.get('/summary', async (req: Request, res: Response) => {
  res.json({
    activeDevices: 142,
    queriesToday: 4200,
    offlinePercentage: 85,
    topSearches: ['E1 error', 'compressor humming', 'sprained ankle', 'water purification'],
  });
});

export default router;
