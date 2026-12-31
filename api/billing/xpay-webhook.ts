import { handleXpayWebhookRequest } from '../../server/billingCore.ts';

export const config = {
  api: {
    bodyParser: false,
  },
};

interface VercelApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  on?: (event: string, listener: (chunk?: Buffer | string) => void) => void;
}

interface VercelApiResponse {
  status: (code: number) => VercelApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

async function readRawBody(req: VercelApiRequest): Promise<string> {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  if (typeof req.on !== 'function') return '';

  return await new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on!('data', (chunk) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8'));
      }
    });
    req.on!('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on!('error', (err) => reject(err as unknown as Error));
  });
}

export default async function handler(req: VercelApiRequest, res: VercelApiResponse) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const rawBody = await readRawBody(req);
  let parsedBody: unknown = null;
  if (rawBody) {
    try {
      parsedBody = JSON.parse(rawBody);
    } catch {
      parsedBody = null;
    }
  }

  const result = await handleXpayWebhookRequest({
    headers: req.headers || {},
    body: parsedBody,
    rawBody,
  });

  return res.status(result.status).json(result.body);
}
