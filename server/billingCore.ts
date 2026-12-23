import crypto from 'crypto';
import { EXTRA_DEVICE_PRICE_EGP, SUBSCRIPTION_PLANS } from '../src/utils/subscriptionRules.ts';

export type BillingMode = 'unconfigured' | 'sandbox' | 'live';

export interface BillingPlanSpec {
  id: 'pro_1' | 'pro_2' | 'pro_3';
  sku: string;
  priceEgp: number;
  baseDevices: number;
  nameAr: string;
  nameEn: string;
}

export const BILLING_PLAN_SPECS: BillingPlanSpec[] = [
  {
    id: 'pro_1',
    sku: 'mammies_pro_1',
    priceEgp: SUBSCRIPTION_PLANS.pro_1.priceEgp,
    baseDevices: SUBSCRIPTION_PLANS.pro_1.devicesLimit,
    nameAr: SUBSCRIPTION_PLANS.pro_1.nameAr,
    nameEn: SUBSCRIPTION_PLANS.pro_1.nameEn,
  },
  {
    id: 'pro_2',
    sku: 'mammies_pro_2',
    priceEgp: SUBSCRIPTION_PLANS.pro_2.priceEgp,
    baseDevices: SUBSCRIPTION_PLANS.pro_2.devicesLimit,
    nameAr: SUBSCRIPTION_PLANS.pro_2.nameAr,
    nameEn: SUBSCRIPTION_PLANS.pro_2.nameEn,
  },
  {
    id: 'pro_3',
    sku: 'mammies_pro_3',
    priceEgp: SUBSCRIPTION_PLANS.pro_3.priceEgp,
    baseDevices: SUBSCRIPTION_PLANS.pro_3.devicesLimit,
    nameAr: SUBSCRIPTION_PLANS.pro_3.nameAr,
    nameEn: SUBSCRIPTION_PLANS.pro_3.nameEn,
  },
];

export const EXTRA_DEVICE_SKU = 'mammies_extra_device';

export function computeExpectedAmountEgp(planId: string, extraDevices = 0): {
  valid: boolean;
  amountEgp: number;
  devicesLimit: number;
} {
  const spec = BILLING_PLAN_SPECS.find((p) => p.id === planId);
  if (!spec) {
    return { valid: false, amountEgp: 0, devicesLimit: 0 };
  }
  const safeExtras = Math.max(0, Math.min(10, Math.floor(Number(extraDevices) || 0)));
  return {
    valid: true,
    amountEgp: spec.priceEgp + safeExtras * EXTRA_DEVICE_PRICE_EGP,
    devicesLimit: spec.baseDevices + safeExtras,
  };
}

export function getBillingStatus(env: NodeJS.ProcessEnv = process.env) {
  const hasApiKey = Boolean(env.XPAY_API_KEY?.trim());
  const hasCommunityId = Boolean(env.XPAY_COMMUNITY_ID?.trim());
  const hasWebhookSecret = Boolean(env.XPAY_WEBHOOK_SECRET?.trim());
  const hasFirebaseAdmin = Boolean(env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim());

  const configured = hasApiKey && hasCommunityId && hasWebhookSecret;
  const rawMode = (env.XPAY_ENV || '').trim().toLowerCase();
  const mode: BillingMode = !configured
    ? 'unconfigured'
    : rawMode === 'live'
    ? 'live'
    : 'sandbox';

  return {
    provider: 'xpay' as const,
    configured,
    mode,
    autoActivationReady: configured && hasFirebaseAdmin,
    webhookPath: '/api/billing/xpay-webhook',
    extraDevicePriceEgp: EXTRA_DEVICE_PRICE_EGP,
    extraDeviceSku: EXTRA_DEVICE_SKU,
    supportedPlans: BILLING_PLAN_SPECS,
  };
}

export function verifyXpayWebhookSignature(
  rawPayload: string,
  signatureHeader: string | undefined,
  secret: string | undefined
): boolean {
  const cleanSecret = (secret || '').trim();
  if (!cleanSecret || !signatureHeader) return false;

  const provided = signatureHeader.trim().replace(/^sha256=/i, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(provided)) return false;

  const expected = crypto
    .createHmac('sha256', cleanSecret)
    .update(rawPayload, 'utf8')
    .digest('hex')
    .toLowerCase();

  const a = Buffer.from(provided, 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface XpayValidationResult {
  ok: boolean;
  reason?: string;
  planId?: 'pro_1' | 'pro_2' | 'pro_3';
  devicesLimit?: number;
  expectedAmountEgp?: number;
  transactionRef?: string;
  userUid?: string;
}

export function validateXpayActivationPayload(body: unknown): XpayValidationResult {
  if (!body || typeof body !== 'object') {
    return { ok: false, reason: 'Invalid payload format' };
  }

  const data = body as Record<string, unknown>;
  const status = String(data.transaction_status || data.status || '').trim().toUpperCase();
  if (status !== 'SUCCESSFUL' && status !== 'SUCCESS') {
    return { ok: false, reason: 'Transaction is not successful' };
  }

  const planId = String(data.planId || data.plan_id || '').trim() as 'pro_1' | 'pro_2' | 'pro_3';
  const extraRaw = Number(data.extraDevices ?? data.extra_devices ?? 0);
  if (!Number.isFinite(extraRaw) || extraRaw < 0 || extraRaw > 10 || !Number.isInteger(extraRaw)) {
    return { ok: false, reason: 'Invalid extra device count' };
  }

  const pricing = computeExpectedAmountEgp(planId, extraRaw);
  if (!pricing.valid) {
    return { ok: false, reason: 'Unsupported subscription plan' };
  }

  const amountPaid = Number(data.amountEgp ?? data.total_amount ?? data.amount ?? 0);
  if (!Number.isFinite(amountPaid) || Math.round(amountPaid) !== pricing.amountEgp) {
    return { ok: false, reason: 'Paid amount does not match authoritative plan price' };
  }

  const userUid = String(data.userUid || data.user_uid || '').trim();
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(userUid)) {
    return { ok: false, reason: 'Invalid user identifier' };
  }

  const transactionRef = String(data.transactionRef || data.transaction_id || '').trim();
  if (!/^[A-Za-z0-9._:-]{4,128}$/.test(transactionRef)) {
    return { ok: false, reason: 'Invalid transaction reference' };
  }

  return {
    ok: true,
    planId,
    devicesLimit: pricing.devicesLimit,
    expectedAmountEgp: pricing.amountEgp,
    transactionRef,
    userUid,
  };
}

function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string | undefined {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) {
      return Array.isArray(v) ? v[0] : v;
    }
  }
  return undefined;
}

export async function handleXpayWebhookRequest(params: {
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  rawBody?: string;
  env?: NodeJS.ProcessEnv;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const env = params.env || process.env;
  const webhookSecret = env.XPAY_WEBHOOK_SECRET?.trim();

  if (!webhookSecret) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'BILLING_NOT_CONFIGURED',
        message: 'XPay webhook integration is not configured yet.',
      },
    };
  }

  const rawPayload =
    typeof params.rawBody === 'string' && params.rawBody.length > 0
      ? params.rawBody
      : JSON.stringify(params.body ?? {});

  const signature =
    getHeaderValue(params.headers, 'x-xpay-signature') ||
    getHeaderValue(params.headers, 'x-webhook-signature');

  if (!verifyXpayWebhookSignature(rawPayload, signature, webhookSecret)) {
    return {
      status: 401,
      body: {
        ok: false,
        code: 'INVALID_SIGNATURE',
        message: 'Webhook signature verification failed.',
      },
    };
  }

  const validation = validateXpayActivationPayload(params.body);
  if (!validation.ok) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'INVALID_PAYMENT_PAYLOAD',
        message: validation.reason || 'Invalid payment payload.',
      },
    };
  }

  const hasFirebaseAdmin = Boolean(env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim());
  return {
    status: 202,
    body: {
      ok: true,
      code: hasFirebaseAdmin ? 'VERIFIED_READY_FOR_ACTIVATION' : 'VERIFIED_AWAITING_FIREBASE_ADMIN',
      planId: validation.planId,
      devicesLimit: validation.devicesLimit,
      amountEgp: validation.expectedAmountEgp,
      transactionRef: validation.transactionRef,
      autoActivationReady: hasFirebaseAdmin,
    },
  };
}
