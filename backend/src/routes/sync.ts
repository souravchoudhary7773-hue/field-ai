/**
 * Sync routes — Manual updates, usage upload, offline queue replay
 * GET  /api/sync/check — List available manual updates
 * POST /api/sync/upload — Upload offline usage logs
 * GET  /api/sync/manuals/:mode — Download manual metadata
 */
import { Router, Request, Response } from 'express';

const router = Router();

// Available manual versions (in production, this comes from DB / Cloudflare R2)
const MANUAL_CATALOG = {
  technician: [
    { id: 'carrier-xc21', name: 'Carrier XC21', version: '2024.01', sizeBytes: 8_400_000, cdn: 'https://cdn.fieldai.app/manuals/carrier-xc21.pdf' },
    { id: 'trane-xr15', name: 'Trane XR15', version: '2024.02', sizeBytes: 5_200_000, cdn: 'https://cdn.fieldai.app/manuals/trane-xr15.pdf' },
    { id: 'solaredge-se3800', name: 'SolarEdge SE3800H', version: '2024.02', sizeBytes: 6_100_000, cdn: 'https://cdn.fieldai.app/manuals/solaredge-se3800.pdf' },
    { id: 'enphase-iq8', name: 'Enphase IQ8', version: '2024.01', sizeBytes: 4_800_000, cdn: 'https://cdn.fieldai.app/manuals/enphase-iq8.pdf' },
  ],
  adventure: [
    { id: 'redcross-firstaid', name: 'Red Cross First Aid 2023', version: '2023.01', sizeBytes: 18_200_000, cdn: 'https://cdn.fieldai.app/manuals/redcross-firstaid.pdf' },
    { id: 'wms-wilderness', name: 'Wilderness Medical Guidelines', version: '2023.06', sizeBytes: 24_500_000, cdn: 'https://cdn.fieldai.app/manuals/wms-wilderness.pdf' },
    { id: 'noaa-survival', name: 'NOAA Survival Guide', version: '2022.08', sizeBytes: 12_000_000, cdn: 'https://cdn.fieldai.app/manuals/noaa-survival.pdf' },
  ],
};

// GET /api/sync/check?mode=technician&clientVersion=2024.01
router.get('/check', (req: Request, res: Response) => {
  const mode = (req.query.mode as string) ?? 'technician';
  const catalog = MANUAL_CATALOG[mode as 'technician' | 'adventure'] ?? [];

  res.json({
    mode,
    updates: catalog,
    checkedAt: new Date().toISOString(),
    serverVersion: '1.0.0',
  });
});

// GET /api/sync/manuals/:mode
router.get('/manuals/:mode', (req: Request, res: Response) => {
  const { mode } = req.params;
  const catalog = MANUAL_CATALOG[mode as 'technician' | 'adventure'];
  if (!catalog) return res.status(400).json({ error: 'Invalid mode' });

  res.json({
    mode,
    count: catalog.length,
    manuals: catalog,
    updatedAt: new Date().toISOString(),
  });
});

// POST /api/sync/upload — Upload offline usage logs
router.post('/upload', async (req: Request, res: Response) => {
  try {
    const { logs, deviceId, mode } = req.body;
    if (!Array.isArray(logs)) return res.status(400).json({ error: 'logs must be an array' });

    // In production: store to MongoDB, forward to analytics service
    console.log(`[SYNC] Received ${logs.length} log entries from device ${deviceId}`);

    res.json({
      received: logs.length,
      syncedAt: new Date().toISOString(),
    });
  } catch (e) {
    res.status(500).json({ error: 'Sync upload failed' });
  }
});

export default router;
