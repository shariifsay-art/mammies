import crypto from 'crypto';
import { EXTRA_DEVICE_PRICE_EGP, SUBSCRIPTION_PLANS } from '../src/utils/subscriptionRules.ts';
import { loadFirebaseAppletConfig } from './parentalCore.ts';

export type BillingMode = 'unconfigured' | 'sandbox' | 'live';
export type PaidPlanId = 'pro_1' | 'pro_2' | 'pro_3';

export interface BillingPlanSpec {
  id: PaidPlanId;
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
const DEFAULT_XPAY_API_BASE_URL = 'https://api.xpay.app';
const DEFAULT_WEBHOOK_TOLERANCE_SEC = 300;

interface ServiceAccountCreds {
  client_email: string;
  private_key: string;
  project_id?: string;
}

export interface VerifiedCheckoutMember {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}

export interface XpayValidationResult {
  ok: boolean;
  ignored?: boolean;
  reason?: string;
  eventType?: string;
  eventId?: string;
  planId?: PaidPlanId;
  extraDevices?: number;
  devicesLimit?: number;
  expectedAmountEgp?: number;
  transactionRef?: string;
  userUid?: string;
  customerEmail?: string;
  customerName?: string;
}

export function getXpaySecretKey(env: NodeJS.ProcessEnv = process.env): string {
  return (env.XPAY_SECRET_KEY || env.XPAY_API_KEY || '').trim();
}

export function getXpayApiBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const raw = (env.XPAY_API_BASE_URL || DEFAULT_XPAY_API_BASE_URL).trim();
  return raw.replace(/\/+$/, '');
}

export function computeExpectedAmountEgp(planId: string, extraDevices = 0): {
  valid: boolean;
  amountEgp: number;
  devicesLimit: number;
  extraDevices: number;
} {
  const spec = BILLING_PLAN_SPECS.find((p) => p.id === planId);
  if (!spec) {
    return { valid: false, amountEgp: 0, devicesLimit: 0, extraDevices: 0 };
  }
  const safeExtras = Math.max(0, Math.min(10, Math.floor(Number(extraDevices) || 0)));
  return {
    valid: true,
    amountEgp: spec.priceEgp + safeExtras * EXTRA_DEVICE_PRICE_EGP,
    devicesLimit: spec.baseDevices + safeExtras,
    extraDevices: safeExtras,
  };
}

export function getBillingStatus(env: NodeJS.ProcessEnv = process.env) {
  const secretKey = getXpaySecretKey(env);
  const hasSecretKey = Boolean(secretKey);
  const hasWebhookSecret = Boolean(env.XPAY_WEBHOOK_SECRET?.trim());
  const hasFirebaseAdmin = Boolean(parseServiceAccount(env));

  const configured = hasSecretKey && hasWebhookSecret;
  const rawMode = (env.XPAY_ENV || '').trim().toLowerCase();
  const isLiveKey = secretKey.startsWith('sk_live_');
  const mode: BillingMode = !configured
    ? 'unconfigured'
    : isLiveKey || rawMode === 'live'
    ? 'live'
    : 'sandbox';

  return {
    provider: 'xpay' as const,
    configured,
    mode,
    checkoutReady: configured,
    autoActivationReady: configured,
    activationMode: hasFirebaseAdmin ? ('firestore_admin_and_xpay_verify' as const) : ('xpay_session_verify' as const),
    webhookPath: '/api/billing/xpay-webhook',
    checkoutPath: '/api/billing/xpay-checkout',
    verifyPath: '/api/billing/verify-sessions',
    extraDevicePriceEgp: EXTRA_DEVICE_PRICE_EGP,
    extraDeviceSku: EXTRA_DEVICE_SKU,
    supportedPlans: BILLING_PLAN_SPECS,
  };
}

function parseServiceAccount(env: NodeJS.ProcessEnv = process.env): ServiceAccountCreds | null {
  const raw = env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as ServiceAccountCreds;
    if (parsed.client_email && parsed.private_key) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  if (!/^[a-f0-9]{64}$/.test(aHex) || !/^[a-f0-9]{64}$/.test(bHex)) return false;
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies XPay webhook signatures in either:
 * 1) Modern `app.xpay.app` format: `t=<unix_seconds>,v1=<hmac_sha256_hex>`
 *    signing `${timestamp}.${rawPayload}` with replay-window enforcement.
 * 2) Direct raw hex / `sha256=<hmac_sha256_hex>` signing `rawPayload`.
 */
export function verifyXpayWebhookSignature(
  rawPayload: string,
  signatureHeader: string | undefined,
  secret: string | undefined,
  options?: { nowSec?: number; toleranceSec?: number }
): boolean {
  const cleanSecret = (secret || '').trim();
  const cleanHeader = (signatureHeader || '').trim();
  if (!cleanSecret || !cleanHeader) return false;

  // Modern format: t=1717000123,v1=abcdef...[,v1=...]
  if (cleanHeader.includes('v1=') && cleanHeader.includes('t=')) {
    const parts = cleanHeader.split(',').map((p) => p.trim()).filter(Boolean);
    const tsPart = parts.find((p) => p.startsWith('t='));
    const sigParts = parts.filter((p) => p.startsWith('v1='));
    if (!tsPart || sigParts.length === 0) return false;

    const tsStr = tsPart.slice(2).trim();
    if (!/^\d+$/.test(tsStr)) return false;
    const timestamp = Number(tsStr);
    const nowSec = options?.nowSec ?? Math.floor(Date.now() / 1000);
    const toleranceSec = options?.toleranceSec ?? DEFAULT_WEBHOOK_TOLERANCE_SEC;

    if (!Number.isFinite(timestamp) || Math.abs(nowSec - timestamp) > toleranceSec) {
      return false;
    }

    const signedPayload = `${tsStr}.${rawPayload}`;
    const expected = crypto
      .createHmac('sha256', cleanSecret)
      .update(signedPayload, 'utf8')
      .digest('hex')
      .toLowerCase();

    return sigParts.some((part) => {
      const provided = part.slice(3).trim().toLowerCase();
      return timingSafeHexEqual(provided, expected);
    });
  }

  // Fallback raw hex or sha256=<hex>
  const provided = cleanHeader.replace(/^sha256=/i, '').toLowerCase();
  const expected = crypto
    .createHmac('sha256', cleanSecret)
    .update(rawPayload, 'utf8')
    .digest('hex')
    .toLowerCase();

  return timingSafeHexEqual(provided, expected);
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

const SUPPORTED_SUCCESS_EVENTS = new Set([
  'checkout.session.completed',
  'payment_intent.success',
  'payment_intent.succeeded',
  'intent.success',
  'charge.succeeded',
  'subscription.cycle_charged',
]);

function normalizePaidAmountEgp(obj: Record<string, unknown>, isMinorUnits: boolean): number {
  const rawTotal = obj.amountTotal ?? obj.amount_total ?? obj.amountReceived ?? obj.amount_received;
  if (rawTotal !== undefined && rawTotal !== null) {
    const num = Number(rawTotal);
    return Number.isFinite(num) ? (isMinorUnits ? num / 100 : num) : NaN;
  }
  if (obj.amountEgp !== undefined && obj.amountEgp !== null) {
    return Number(obj.amountEgp);
  }
  if (obj.total_amount !== undefined && obj.total_amount !== null) {
    return Number(obj.total_amount);
  }
  if (obj.amount !== undefined && obj.amount !== null) {
    const num = Number(obj.amount);
    return Number.isFinite(num) ? (isMinorUnits ? num / 100 : num) : NaN;
  }
  return NaN;
}

/**
 * Validates either:
 * 1) Modern `app.xpay.app` webhook event envelopes (`{ id, type, data: { object: ... } }`)
 * 2) Legacy/flat payloads (`{ transaction_status, planId, extraDevices, amountEgp, userUid, transactionRef }`)
 */
export function validateXpayActivationPayload(body: unknown): XpayValidationResult {
  if (!body || typeof body !== 'object') {
    return { ok: false, reason: 'Invalid payload format' };
  }

  const root = body as Record<string, unknown>;
  const eventType = typeof root.type === 'string' ? root.type.trim().toLowerCase() : '';
  const dataObj =
    root.data && typeof root.data === 'object'
      ? ((root.data as Record<string, unknown>).object as Record<string, unknown> | undefined)
      : undefined;

  // Modern app.xpay.app event envelope
  if (eventType && dataObj && typeof dataObj === 'object') {
    if (!SUPPORTED_SUCCESS_EVENTS.has(eventType)) {
      return {
        ok: true,
        ignored: true,
        eventType,
        reason: `Ignored non-activation event: ${eventType}`,
      };
    }

    const paymentStatus = String(
      dataObj.paymentStatus ?? dataObj.payment_status ?? ''
    ).trim().toLowerCase();
    const objStatus = String(dataObj.status ?? '').trim().toLowerCase();

    const isPaid =
      paymentStatus === 'paid' ||
      objStatus === 'succeeded' ||
      objStatus === 'success' ||
      objStatus === 'successful' ||
      objStatus === 'paid';

    if (!isPaid) {
      return {
        ok: true,
        ignored: true,
        eventType,
        reason: `Payment not yet settled (status=${objStatus || paymentStatus || 'unknown'})`,
      };
    }

    const currency = String(dataObj.currency ?? 'EGP').trim().toUpperCase();
    if (currency !== 'EGP') {
      return { ok: false, eventType, reason: `Unsupported currency: ${currency}` };
    }

    const metadata =
      dataObj.metadata && typeof dataObj.metadata === 'object'
        ? (dataObj.metadata as Record<string, unknown>)
        : {};

    const planId = String(metadata.planId ?? metadata.plan_id ?? '').trim() as PaidPlanId;
    const extraRaw = Number(metadata.extraDevices ?? metadata.extra_devices ?? 0);
    if (!Number.isFinite(extraRaw) || extraRaw < 0 || extraRaw > 10 || !Number.isInteger(extraRaw)) {
      return { ok: false, eventType, reason: 'Invalid extra device count in metadata' };
    }

    const pricing = computeExpectedAmountEgp(planId, extraRaw);
    if (!pricing.valid) {
      return { ok: false, eventType, reason: 'Unsupported subscription plan in metadata' };
    }

    const amountPaidEgp = normalizePaidAmountEgp(dataObj, true);
    if (!Number.isFinite(amountPaidEgp) || Math.round(amountPaidEgp) !== pricing.amountEgp) {
      return {
        ok: false,
        eventType,
        reason: 'Paid amount does not match authoritative plan price',
      };
    }

    const userUid = String(metadata.userUid ?? metadata.user_uid ?? dataObj.clientReferenceId ?? dataObj.client_reference_id ?? '').trim();
    if (!/^[A-Za-z0-9_-]{6,128}$/.test(userUid)) {
      return { ok: false, eventType, reason: 'Invalid user identifier in metadata' };
    }

    const rawTxRef = String(dataObj.id ?? root.id ?? '').trim();
    if (!/^[A-Za-z0-9._:-]{4,128}$/.test(rawTxRef)) {
      return { ok: false, eventType, reason: 'Invalid transaction reference' };
    }

    const customerDetails =
      dataObj.customerDetails && typeof dataObj.customerDetails === 'object'
        ? (dataObj.customerDetails as Record<string, unknown>)
        : dataObj.customer_details && typeof dataObj.customer_details === 'object'
        ? (dataObj.customer_details as Record<string, unknown>)
        : {};

    return {
      ok: true,
      eventType,
      eventId: typeof root.id === 'string' ? root.id.trim() : rawTxRef,
      planId,
      extraDevices: pricing.extraDevices,
      devicesLimit: pricing.devicesLimit,
      expectedAmountEgp: pricing.amountEgp,
      transactionRef: rawTxRef,
      userUid,
      customerEmail: String(metadata.email ?? customerDetails.email ?? dataObj.customerEmail ?? '').trim(),
      customerName: String(metadata.name ?? customerDetails.name ?? '').trim(),
    };
  }

  // Direct / flat payload format
  const status = String(root.transaction_status || root.status || '').trim().toUpperCase();
  if (status !== 'SUCCESSFUL' && status !== 'SUCCESS' && status !== 'PAID') {
    return { ok: false, reason: 'Transaction is not successful' };
  }

  const planId = String(root.planId || root.plan_id || '').trim() as PaidPlanId;
  const extraRaw = Number(root.extraDevices ?? root.extra_devices ?? 0);
  if (!Number.isFinite(extraRaw) || extraRaw < 0 || extraRaw > 10 || !Number.isInteger(extraRaw)) {
    return { ok: false, reason: 'Invalid extra device count' };
  }

  const pricing = computeExpectedAmountEgp(planId, extraRaw);
  if (!pricing.valid) {
    return { ok: false, reason: 'Unsupported subscription plan' };
  }

  const amountPaid = normalizePaidAmountEgp(root, false);
  if (!Number.isFinite(amountPaid) || Math.round(amountPaid) !== pricing.amountEgp) {
    return { ok: false, reason: 'Paid amount does not match authoritative plan price' };
  }

  const userUid = String(root.userUid || root.user_uid || '').trim();
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(userUid)) {
    return { ok: false, reason: 'Invalid user identifier' };
  }

  const transactionRef = String(root.transactionRef || root.transaction_id || '').trim();
  if (!/^[A-Za-z0-9._:-]{4,128}$/.test(transactionRef)) {
    return { ok: false, reason: 'Invalid transaction reference' };
  }

  return {
    ok: true,
    eventType: 'direct',
    eventId: transactionRef,
    planId,
    extraDevices: pricing.extraDevices,
    devicesLimit: pricing.devicesLimit,
    expectedAmountEgp: pricing.amountEgp,
    transactionRef,
    userUid,
    customerEmail: String(root.email ?? '').trim(),
    customerName: String(root.name ?? '').trim(),
  };
}

let cachedDatastoreToken: { token: string; expiresAt: number } | null = null;

async function getGoogleDatastoreAccessToken(sa: ServiceAccountCreds): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedDatastoreToken && cachedDatastoreToken.expiresAt > nowSec + 60) {
    return cachedDatastoreToken.token;
  }

  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claimSet = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  ).toString('base64url');

  const signatureInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signatureInput);
  const signature = signer.sign(sa.private_key, 'base64url');
  const jwt = `${signatureInput}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    const text = await tokenRes.text();
    throw new Error(`Firestore OAuth2 error: ${tokenRes.status} ${text.slice(0, 200)}`);
  }

  const data = (await tokenRes.json()) as { access_token: string; expires_in?: number };
  cachedDatastoreToken = {
    token: data.access_token,
    expiresAt: nowSec + (data.expires_in || 3500),
  };
  return data.access_token;
}

export function sanitizeFirestoreDocId(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `xpay_${Date.now()}`;
}

export async function activateSubscriptionInFirestore(params: {
  validation: Required<Pick<XpayValidationResult, 'planId' | 'devicesLimit' | 'expectedAmountEgp' | 'transactionRef' | 'userUid'>> & {
    extraDevices?: number;
    customerEmail?: string;
    customerName?: string;
    eventId?: string;
  };
  env?: NodeJS.ProcessEnv;
}): Promise<{ activated: boolean; alreadyProcessed?: boolean; requestDocId: string }> {
  const env = params.env || process.env;
  const sa = parseServiceAccount(env);
  if (!sa) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');
  }

  const fbConfig = loadFirebaseAppletConfig();
  const projectId = sa.project_id || fbConfig.projectId;
  const databaseId = fbConfig.firestoreDatabaseId || '(default)';
  if (!projectId) {
    throw new Error('Firebase projectId is missing.');
  }

  const accessToken = await getGoogleDatastoreAccessToken(sa);
  const { validation } = params;
  const requestDocId = sanitizeFirestoreDocId(`xpay_${validation.transactionRef}`);
  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents`;

  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  // Idempotency check: skip if this XPay transaction was already approved
  const existingReqRes = await fetch(`${baseDocUrl}/subscription_requests/${encodeURIComponent(requestDocId)}`, {
    method: 'GET',
    headers: authHeaders,
  });

  if (existingReqRes.ok) {
    const existingDoc = (await existingReqRes.json()) as {
      fields?: { status?: { stringValue?: string } };
    };
    if (existingDoc.fields?.status?.stringValue === 'approved') {
      return { activated: false, alreadyProcessed: true, requestDocId };
    }
  } else if (existingReqRes.status !== 404) {
    const text = await existingReqRes.text();
    throw new Error(`Firestore read failed (${existingReqRes.status}): ${text.slice(0, 200)}`);
  }

  const nowIso = new Date().toISOString();
  const planSpec = BILLING_PLAN_SPECS.find((p) => p.id === validation.planId);
  const extraCount = validation.extraDevices || 0;
  const planTitle = planSpec
    ? extraCount > 0
      ? `${planSpec.nameAr} (+${extraCount} جهاز إضافي)`
      : planSpec.nameAr
    : validation.planId;

  // 1. Upgrade user's plan server-side
  const userUpdateUrl =
    `${baseDocUrl}/users/${encodeURIComponent(validation.userUid)}` +
    `?updateMask.fieldPaths=plan&updateMask.fieldPaths=updatedAt`;

  const userRes = await fetch(userUpdateUrl, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      fields: {
        plan: { stringValue: validation.planId },
        updatedAt: { timestampValue: nowIso },
      },
    }),
  });

  if (!userRes.ok) {
    const text = await userRes.text();
    throw new Error(`Firestore user plan update failed (${userRes.status}): ${text.slice(0, 200)}`);
  }

  // 2. Write approved receipt record matching firestore.rules schema
  const reqWriteUrl = `${baseDocUrl}/subscription_requests/${encodeURIComponent(requestDocId)}`;
  const reqRes = await fetch(reqWriteUrl, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      fields: {
        uid: { stringValue: validation.userUid },
        name: { stringValue: (validation.customerName || 'مشتركة ماميز').slice(0, 120) },
        email: { stringValue: (validation.customerEmail || 'paid@mammies.app').slice(0, 200) },
        phone: { stringValue: '' },
        plan: { stringValue: validation.planId },
        planTitle: { stringValue: planTitle.slice(0, 100) },
        amountEgp: { integerValue: String(validation.expectedAmountEgp) },
        transferRefNumber: { stringValue: validation.transactionRef.slice(0, 120) },
        status: { stringValue: 'approved' },
        adminNotes: {
          stringValue: `تفعيل تلقائي بعد تأكيد الدفع الإلكتروني (${validation.devicesLimit} جهاز${extraCount > 0 ? ` · يشمل ${extraCount} إضافي` : ''})`.slice(0, 500),
        },
        approvedAt: { timestampValue: nowIso },
        createdAt: { timestampValue: nowIso },
        updatedAt: { timestampValue: nowIso },
      },
    }),
  });

  if (!reqRes.ok) {
    const text = await reqRes.text();
    throw new Error(`Firestore receipt write failed (${reqRes.status}): ${text.slice(0, 200)}`);
  }

  return { activated: true, alreadyProcessed: false, requestDocId };
}

export async function handleXpayWebhookRequest(params: {
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  rawBody?: string;
  env?: NodeJS.ProcessEnv;
  activate?: typeof activateSubscriptionInFirestore;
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
    getHeaderValue(params.headers, 'xpay-signature') ||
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

  if (validation.ignored) {
    return {
      status: 200,
      body: {
        ok: true,
        code: 'EVENT_IGNORED',
        eventType: validation.eventType,
        message: validation.reason || 'Event ignored.',
      },
    };
  }

  const hasFirebaseAdmin = Boolean(parseServiceAccount(env));
  if (!hasFirebaseAdmin && !params.activate) {
    return {
      status: 202,
      body: {
        ok: true,
        code: 'VERIFIED_AWAITING_FIREBASE_ADMIN',
        planId: validation.planId,
        devicesLimit: validation.devicesLimit,
        amountEgp: validation.expectedAmountEgp,
        transactionRef: validation.transactionRef,
        autoActivationReady: false,
      },
    };
  }

  try {
    const activateFn = params.activate || activateSubscriptionInFirestore;
    const activation = await activateFn({
      validation: {
        planId: validation.planId!,
        devicesLimit: validation.devicesLimit!,
        expectedAmountEgp: validation.expectedAmountEgp!,
        transactionRef: validation.transactionRef!,
        userUid: validation.userUid!,
        extraDevices: validation.extraDevices,
        customerEmail: validation.customerEmail,
        customerName: validation.customerName,
        eventId: validation.eventId,
      },
      env,
    });

    return {
      status: 200,
      body: {
        ok: true,
        code: activation.alreadyProcessed ? 'ALREADY_ACTIVATED' : 'SUBSCRIPTION_ACTIVATED',
        planId: validation.planId,
        devicesLimit: validation.devicesLimit,
        amountEgp: validation.expectedAmountEgp,
        transactionRef: validation.transactionRef,
        requestDocId: activation.requestDocId,
        autoActivationReady: true,
      },
    };
  } catch (err) {
    return {
      status: 500,
      body: {
        ok: false,
        code: 'ACTIVATION_FAILED',
        message: err instanceof Error ? err.message : 'Subscription activation failed.',
      },
    };
  }
}

export async function verifyAuthenticatedMemberToken(
  headers: Record<string, string | string[] | undefined>,
  firebaseApiKey: string
): Promise<VerifiedCheckoutMember | null> {
  const authHeader = getHeaderValue(headers, 'authorization') || '';
  if (!authHeader.startsWith('Bearer ') || !firebaseApiKey) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        displayName?: string;
        emailVerified?: boolean;
        providerUserInfo?: Array<{ providerId?: string }>;
      }>;
    };
    const u = json.users?.[0];
    if (!u?.localId || !u.email) return null;
    const isPasswordProvider = u.providerUserInfo?.some((p) => p.providerId === 'password') ?? false;
    if (!u.emailVerified && !isPasswordProvider) return null;
    return {
      uid: u.localId,
      email: u.email,
      displayName: u.displayName || u.email.split('@')[0] || 'أم',
      emailVerified: Boolean(u.emailVerified),
    };
  } catch {
    return null;
  }
}

export function buildXpayCheckoutPayload(params: {
  planId: PaidPlanId;
  extraDevices: number;
  user: VerifiedCheckoutMember;
  originUrl: string;
}): {
  valid: boolean;
  reason?: string;
  pricing?: ReturnType<typeof computeExpectedAmountEgp>;
  payload?: Record<string, unknown>;
} {
  const pricing = computeExpectedAmountEgp(params.planId, params.extraDevices);
  if (!pricing.valid) {
    return { valid: false, reason: 'Unsupported subscription plan' };
  }
  const spec = BILLING_PLAN_SPECS.find((p) => p.id === params.planId)!;
  const cleanOrigin = params.originUrl.replace(/\/+$/, '');
  const productName =
    pricing.extraDevices > 0
      ? `ماميز - ${spec.nameAr} (+${pricing.extraDevices} جهاز إضافي)`
      : `ماميز - ${spec.nameAr}`;

  return {
    valid: true,
    pricing,
    payload: {
      uiMode: 'hosted',
      lineItems: [
        {
          priceData: {
            unitAmount: pricing.amountEgp * 100,
            currency: 'EGP',
            productData: {
              name: productName,
            },
          },
          quantity: 1,
        },
      ],
      customerEmail: params.user.email,
      clientReferenceId: params.user.uid,
      metadata: {
        userUid: params.user.uid,
        email: params.user.email,
        name: params.user.displayName.slice(0, 80),
        planId: params.planId,
        extraDevices: String(pricing.extraDevices),
        expectedAmountEgp: String(pricing.amountEgp),
      },
      afterCompletion: {
        type: 'redirect',
        redirect: {
          url: `${cleanOrigin}/?tab=store&payment=success&session_id={CHECKOUT_SESSION_ID}`,
        },
      },
    },
  };
}

export async function handleCreateXpayCheckoutRequest(params: {
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  env?: NodeJS.ProcessEnv;
  fetchFn?: typeof fetch;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const env = params.env || process.env;
  const secretKey = getXpaySecretKey(env);
  const webhookSecret = env.XPAY_WEBHOOK_SECRET?.trim();

  if (!secretKey || !webhookSecret) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'BILLING_NOT_CONFIGURED',
        message: 'الدفع الإلكتروني غير مفعّل بعد على الخادم.',
      },
    };
  }

  const fbConfig = loadFirebaseAppletConfig();
  const member = await verifyAuthenticatedMemberToken(params.headers, fbConfig.apiKey);
  if (!member) {
    return {
      status: 401,
      body: {
        ok: false,
        code: 'UNAUTHORIZED',
        message: 'يرجى تسجيل الدخول بحسابكِ أولاً لإتمام الاشتراك.',
      },
    };
  }

  const body = (params.body && typeof params.body === 'object' ? params.body : {}) as Record<string, unknown>;
  const planId = String(body.planId || '').trim() as PaidPlanId;
  const extraDevices = Number(body.extraDevices ?? 0);
  if (!Number.isFinite(extraDevices) || extraDevices < 0 || extraDevices > 10 || !Number.isInteger(extraDevices)) {
    return {
      status: 400,
      body: { ok: false, code: 'INVALID_EXTRA_DEVICES', message: 'عدد الأجهزة الإضافية غير صالح.' },
    };
  }

  const originHeader = getHeaderValue(params.headers, 'origin') || '';
  const safeOrigin = /^https?:\/\/(localhost(:\d+)?|(www\.)?mamez\.app|mammies-[a-z0-9-]+\.vercel\.app|[a-z0-9.-]+\.run\.app)$/i.test(originHeader)
    ? originHeader
    : 'https://www.mamez.app';

  const built = buildXpayCheckoutPayload({
    planId,
    extraDevices,
    user: member,
    originUrl: safeOrigin,
  });
  if (!built.valid || !built.payload || !built.pricing) {
    return {
      status: 400,
      body: { ok: false, code: 'INVALID_PLAN', message: built.reason || 'الباقة المختارة غير صالحة.' },
    };
  }

  const doFetch = params.fetchFn || fetch;
  const apiUrl = `${getXpayApiBaseUrl(env)}/checkout/sessions`;

  try {
    const res = await doFetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(built.payload),
    });

    const responseJson = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const errMsg = String(
        (responseJson.error as Record<string, unknown> | undefined)?.message ||
          responseJson.message ||
          `XPay API returned ${res.status}`
      );
      return {
        status: 502,
        body: { ok: false, code: 'CHECKOUT_PROVIDER_ERROR', message: errMsg },
      };
    }

    const checkoutUrl = String(responseJson.url || '');
    const sessionId = String(responseJson.id || '');
    if (!checkoutUrl) {
      return {
        status: 502,
        body: {
          ok: false,
          code: 'CHECKOUT_URL_MISSING',
          message: 'تعذّر إنشاء رابط الدفع في الوقت الحالي.',
        },
      };
    }

    return {
      status: 200,
      body: {
        ok: true,
        checkoutUrl,
        sessionId,
        planId,
        devicesLimit: built.pricing.devicesLimit,
        amountEgp: built.pricing.amountEgp,
      },
    };
  } catch (err) {
    return {
      status: 502,
      body: {
        ok: false,
        code: 'CHECKOUT_NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'تعذّر الاتصال ببوابة الدفع.',
      },
    };
  }
}

export interface VerifiedEntitlement {
  planId: PaidPlanId;
  extraDevices: number;
  devicesLimit: number;
  amountEgp: number;
  sessionId: string;
  verifiedAt: string;
}

const PLAN_RANK: Record<PaidPlanId, number> = {
  pro_1: 1,
  pro_2: 2,
  pro_3: 3,
};

/**
 * Queries XPay's live Checkout Sessions API server-side for the authenticated
 * Firebase member. Verifies paid status, EGP currency, authoritative pricing,
 * and ownership (metadata.userUid === member.uid) without requiring a Firebase
 * Admin service account private key.
 */
export async function handleVerifyXpaySessionsRequest(params: {
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  env?: NodeJS.ProcessEnv;
  fetchFn?: typeof fetch;
  verifyTokenFn?: typeof verifyAuthenticatedMemberToken;
  activate?: typeof activateSubscriptionInFirestore;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const env = params.env || process.env;
  const secretKey = getXpaySecretKey(env);

  if (!secretKey) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'BILLING_NOT_CONFIGURED',
        message: 'الدفع الإلكتروني غير مفعّل بعد.',
      },
    };
  }

  const fbConfig = loadFirebaseAppletConfig();
  const verifyFn = params.verifyTokenFn || verifyAuthenticatedMemberToken;
  const member = await verifyFn(params.headers, fbConfig.apiKey);
  if (!member) {
    return {
      status: 401,
      body: {
        ok: false,
        code: 'UNAUTHORIZED',
        message: 'يرجى تسجيل الدخول بحسابكِ أولاً.',
      },
    };
  }

  const rawBody = (params.body && typeof params.body === 'object' ? params.body : {}) as Record<string, unknown>;
  const rawList = Array.isArray(rawBody.sessionIds) ? rawBody.sessionIds : [];
  const uniqueIds = Array.from(
    new Set(
      rawList
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((id) => /^[A-Za-z0-9_-]{8,128}$/.test(id))
    )
  ).slice(0, 10);

  if (uniqueIds.length === 0) {
    return {
      status: 200,
      body: {
        ok: true,
        verified: false,
        entitlement: null,
        verifiedSessions: [],
      },
    };
  }

  const doFetch = params.fetchFn || fetch;
  const baseUrl = getXpayApiBaseUrl(env);
  const verifiedEntitlements: VerifiedEntitlement[] = [];
  const hasFirebaseAdmin = Boolean(parseServiceAccount(env));
  const nowIso = new Date().toISOString();

  for (const sessionId of uniqueIds) {
    try {
      const res = await doFetch(`${baseUrl}/checkout/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) continue;

      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!json || typeof json !== 'object') continue;
      const obj = (
        json.data && typeof json.data === 'object'
          ? (json.data as Record<string, unknown>)
          : json
      );

      const paymentStatus = String(obj.paymentStatus ?? obj.payment_status ?? '').trim().toLowerCase();
      const sessionStatus = String(obj.status ?? '').trim().toLowerCase();
      const isPaid =
        paymentStatus === 'paid' ||
        ((sessionStatus === 'succeeded' || sessionStatus === 'paid' || sessionStatus === 'complete') &&
          paymentStatus !== 'unpaid');
      if (!isPaid) continue;

      const currency = String(obj.currency ?? 'EGP').trim().toUpperCase();
      if (currency !== 'EGP') continue;

      const metadata =
        obj.metadata && typeof obj.metadata === 'object'
          ? (obj.metadata as Record<string, unknown>)
          : {};

      const ownerUid = String(
        metadata.userUid ?? metadata.user_uid ?? obj.clientReferenceId ?? obj.client_reference_id ?? ''
      ).trim();
      if (!ownerUid || ownerUid !== member.uid) continue;

      const planId = String(metadata.planId ?? metadata.plan_id ?? '').trim() as PaidPlanId;
      const extraRaw = Number(metadata.extraDevices ?? metadata.extra_devices ?? 0);
      if (!Number.isFinite(extraRaw) || extraRaw < 0 || extraRaw > 10 || !Number.isInteger(extraRaw)) continue;

      const pricing = computeExpectedAmountEgp(planId, extraRaw);
      if (!pricing.valid) continue;

      const amountPaidEgp = normalizePaidAmountEgp(obj, true);
      if (!Number.isFinite(amountPaidEgp) || Math.round(amountPaidEgp) !== pricing.amountEgp) continue;

      const verifiedEntry: VerifiedEntitlement = {
        planId,
        extraDevices: pricing.extraDevices,
        devicesLimit: pricing.devicesLimit,
        amountEgp: pricing.amountEgp,
        sessionId: String(obj.id || sessionId).trim(),
        verifiedAt: nowIso,
      };
      verifiedEntitlements.push(verifiedEntry);

      // Dual-compatible: also persist to Firestore if Admin credentials are added later
      if (hasFirebaseAdmin || params.activate) {
        const activateFn = params.activate || activateSubscriptionInFirestore;
        await activateFn({
          validation: {
            planId: verifiedEntry.planId,
            devicesLimit: verifiedEntry.devicesLimit,
            expectedAmountEgp: verifiedEntry.amountEgp,
            transactionRef: verifiedEntry.sessionId,
            userUid: member.uid,
            extraDevices: verifiedEntry.extraDevices,
            customerEmail: member.email,
            customerName: member.displayName,
            eventId: verifiedEntry.sessionId,
          },
          env,
        }).catch(() => undefined);
      }
    } catch {
      // Skip transient single-session lookup errors and continue verifying remaining sessions
    }
  }

  if (verifiedEntitlements.length === 0) {
    return {
      status: 200,
      body: {
        ok: true,
        verified: false,
        entitlement: null,
        verifiedSessions: [],
      },
    };
  }

  // Pick the highest-tier (and highest device quota) verified entitlement
  verifiedEntitlements.sort((a, b) => {
    const rankDiff = (PLAN_RANK[b.planId] || 0) - (PLAN_RANK[a.planId] || 0);
    if (rankDiff !== 0) return rankDiff;
    return b.devicesLimit - a.devicesLimit;
  });

  return {
    status: 200,
    body: {
      ok: true,
      verified: true,
      entitlement: verifiedEntitlements[0],
      verifiedSessions: verifiedEntitlements,
    },
  };
}
