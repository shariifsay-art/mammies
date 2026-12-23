import { getBillingStatus } from '../../server/billingCore.ts';

interface VercelApiRequest {
  method?: string;
}

interface VercelApiResponse {
  status: (code: number) => VercelApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

export default async function handler(req: VercelApiRequest, res: VercelApiResponse) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(getBillingStatus());
}
