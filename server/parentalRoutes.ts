import type { Express, Request, Response } from 'express';
import {
  handlePairingManifest,
  handleParentalCapabilities,
  handleRegisterDevice,
  handleSendCommand,
  loadFirebaseAppletConfig,
  verifyFirebaseBearerToken,
} from './parentalCore.ts';

export { loadFirebaseAppletConfig, verifyFirebaseBearerToken };

export function registerParentalRoutes(app: Express) {
  app.get('/api/parental/capabilities', (_req: Request, res: Response) => {
    const result = handleParentalCapabilities();
    return res.status(result.status).json(result.body);
  });

  app.post('/api/parental/pairing-manifest', async (req: Request, res: Response) => {
    const result = await handlePairingManifest(req);
    return res.status(result.status).json(result.body);
  });

  app.post('/api/parental/register-device', async (req: Request, res: Response) => {
    const result = await handleRegisterDevice(req);
    return res.status(result.status).json(result.body);
  });

  app.post('/api/parental/send-command', async (req: Request, res: Response) => {
    const result = await handleSendCommand(req);
    return res.status(result.status).json(result.body);
  });
}
