import { handleVerifyXpaySessionsRequest } from '../../server/billingCore.ts';

interface VercelApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelApiResponse {
  status: (code: number) => VercelApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

export default async function handler(req: VercelApiRequest, res: VercelApiResponse) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const parsedBody =
    typeof req.body === 'string'
      ? (() => {
          try {
            return JSON.parse(req.body);
          } catch {
            return null;
          }
        })()
      : req.body;

  const result = await handleVerifyXpaySessionsRequest({
    headers: req.headers || {},
    body: parsedBody,
  });

  res.setHeader('Cache-Control', 'no-store');
  return res.status(result.status).json(result.body);
}
