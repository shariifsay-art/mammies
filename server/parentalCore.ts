import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  PARENTAL_COMMANDS_CATALOG,
  buildFcmDataMessage,
  isRealFcmRegistrationToken,
  isValidCommandType,
  isValidPlatform,
} from '../src/utils/parentalProtocol.ts';

export interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
  messagingSenderId: string;
}

export interface VerifiedAuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export interface HttpLikeRequest {
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface HttpHandlerResult {
  status: number;
  body: Record<string, unknown>;
}

interface ServiceAccountCreds {
  client_email: string;
  private_key: string;
  project_id?: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function normalizeJsonBody(rawBody: unknown): Record<string, unknown> {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      const parsed = JSON.parse(rawBody);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(rawBody)) {
    try {
      const parsed = JSON.parse(rawBody.toString('utf8'));
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (typeof rawBody === 'object') {
    return rawBody as Record<string, unknown>;
  }
  return {};
}

export function getHeaderString(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string {
  const value = headers[name.toLowerCase()] ?? headers[name];
  if (Array.isArray(value)) return value[0] || '';
  return typeof value === 'string' ? value : '';
}

export function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname, '..', 'firebase-applet-config.json'),
  ];

  for (const configPath of candidatePaths) {
    try {
      if (fs.existsSync(configPath)) {
        const raw = fs.readFileSync(configPath, 'utf8');
        return JSON.parse(raw) as FirebaseAppletConfig;
      }
    } catch {
      // try next path
    }
  }

  return {
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || '',
    apiKey: process.env.VITE_FIREBASE_API_KEY || '',
    firestoreDatabaseId: process.env.VITE_FIREBASE_DATABASE_ID || '(default)',
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  };
}

function parseServiceAccount(): ServiceAccountCreds | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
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

let cachedAccessToken: { token: string; expiresAt: number } | null = null;

async function getGoogleMessagingAccessToken(sa: ServiceAccountCreds): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && cachedAccessToken.expiresAt > nowSec + 60) {
    return cachedAccessToken.token;
  }

  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claimSet = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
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
    throw new Error(`FCM OAuth2 error: ${tokenRes.status} ${text}`);
  }

  const data = (await tokenRes.json()) as { access_token: string; expires_in?: number };
  cachedAccessToken = {
    token: data.access_token,
    expiresAt: nowSec + (data.expires_in || 3500),
  };
  return data.access_token;
}

export async function verifyFirebaseBearerToken(
  req: HttpLikeRequest,
  firebaseApiKey: string
): Promise<VerifiedAuthUser | null> {
  const authHeader = getHeaderString(req.headers, 'authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ') || !firebaseApiKey) {
    return null;
  }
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
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const u = json.users?.[0];
    if (!u || !u.localId || !u.emailVerified) return null;
    return {
      uid: u.localId,
      email: u.email || '',
      emailVerified: Boolean(u.emailVerified),
    };
  } catch {
    return null;
  }
}

export function handleParentalCapabilities(): HttpHandlerResult {
  const fbConfig = loadFirebaseAppletConfig();
  const sa = parseServiceAccount();
  return {
    status: 200,
    body: {
      ok: true,
      projectId: fbConfig.projectId,
      firestoreDatabaseId: fbConfig.firestoreDatabaseId,
      messagingSenderId: fbConfig.messagingSenderId,
      fcmHttpV1Configured: Boolean(sa),
      realtimeChannel: 'firestore_onSnapshot',
      supportedCommands: Object.values(PARENTAL_COMMANDS_CATALOG),
      endpoints: {
        capabilities: 'GET /api/parental/capabilities',
        pairingManifest: 'POST /api/parental/pairing-manifest',
        registerDevice: 'POST /api/parental/register-device',
        sendCommand: 'POST /api/parental/send-command',
      },
    },
  };
}

export async function handlePairingManifest(req: HttpLikeRequest): Promise<HttpHandlerResult> {
  const fbConfig = loadFirebaseAppletConfig();
  const authUser = await verifyFirebaseBearerToken(req, fbConfig.apiKey);
  if (!authUser) {
    return { status: 401, body: { error: 'يرجى تسجيل الدخول بحساب Google موثق أولاً.' } };
  }

  const body = normalizeJsonBody(req.body);
  const pairingCode = String(body.pairingCode || '').trim().toUpperCase();
  if (!/^MOM-[A-Z0-9]{2,10}$/.test(pairingCode)) {
    return { status: 400, body: { error: 'كود الربط غير صالح (المثال الصحيح: MOM-1234).' } };
  }

  return {
    status: 200,
    body: {
      ok: true,
      manifestVersion: 1,
      pairingCode,
      parentUid: authUser.uid,
      firebase: {
        projectId: fbConfig.projectId,
        firestoreDatabaseId: fbConfig.firestoreDatabaseId,
        messagingSenderId: fbConfig.messagingSenderId,
        pairingCollection: `pairings/${pairingCode}`,
        deviceCollection: 'children/{parentUid}_{childUid}',
        commandsSubcollection: 'children/{childId}/commands/{commandId}',
      },
      apiEndpoints: {
        registerDevice: '/api/parental/register-device',
        sendCommand: '/api/parental/send-command',
        capabilities: '/api/parental/capabilities',
      },
      supportedCommands: Object.keys(PARENTAL_COMMANDS_CATALOG),
    },
  };
}

export async function handleRegisterDevice(req: HttpLikeRequest): Promise<HttpHandlerResult> {
  const fbConfig = loadFirebaseAppletConfig();
  const authUser = await verifyFirebaseBearerToken(req, fbConfig.apiKey);
  if (!authUser) {
    return { status: 401, body: { error: 'غير مصرح: يرجى تمرير رمز مصادقة Firebase ساري.' } };
  }

  const body = normalizeJsonBody(req.body);
  const childId = String(body.childId || '').trim();
  const fcmToken = String(body.fcmToken || '').trim();
  const platform = body.platform;
  const deviceName = String(body.deviceName || 'Child Device').trim().slice(0, 100);

  if (!/^[a-zA-Z0-9_\-]{3,128}$/.test(childId)) {
    return { status: 400, body: { error: 'معرف جهاز الطفل غير صالح.' } };
  }
  if (!isValidPlatform(platform)) {
    return { status: 400, body: { error: 'نوع المنصة يجب أن يكون web أو android أو ios.' } };
  }
  if (fcmToken.length > 512) {
    return { status: 400, body: { error: 'طول رمز FCM يتجاوز الحد المسموح.' } };
  }

  return {
    status: 200,
    body: {
      ok: true,
      childId,
      platform,
      deviceName,
      registeredByUid: authUser.uid,
      fcmReady: isRealFcmRegistrationToken(fcmToken),
      registeredAt: new Date().toISOString(),
    },
  };
}

export async function handleSendCommand(req: HttpLikeRequest): Promise<HttpHandlerResult> {
  const fbConfig = loadFirebaseAppletConfig();
  const authUser = await verifyFirebaseBearerToken(req, fbConfig.apiKey);
  if (!authUser) {
    return { status: 401, body: { error: 'غير مصرح: يرجى تسجيل الدخول أولاً.' } };
  }

  const body = normalizeJsonBody(req.body);
  const childId = String(body.childId || '').trim();
  const commandId = String(body.commandId || `cmd_${Date.now()}`).trim();
  const commandType = body.commandType;
  const targetValue = String(body.targetValue ?? '').trim().slice(0, 240);
  const fcmToken = String(body.fcmToken || '').trim();

  if (!/^[a-zA-Z0-9_\-]{3,128}$/.test(childId)) {
    return { status: 400, body: { error: 'معرف الطفل غير صالح.' } };
  }
  if (!/^[a-zA-Z0-9_\-]{3,128}$/.test(commandId)) {
    return { status: 400, body: { error: 'معرف الأمر غير صالح.' } };
  }
  if (!isValidCommandType(commandType)) {
    return { status: 400, body: { error: 'نوع الأمر الأبوي غير مدعوم.' } };
  }

  const fcmEnvelope = buildFcmDataMessage({
    fcmToken: fcmToken || 'pending-device-token',
    commandId,
    childId,
    parentUid: authUser.uid,
    commandType,
    targetValue,
  });

  const sa = parseServiceAccount();
  const hasRealToken = isRealFcmRegistrationToken(fcmToken);

  if (sa && hasRealToken) {
    try {
      const accessToken = await getGoogleMessagingAccessToken(sa);
      const projectId = sa.project_id || fbConfig.projectId;
      const fcmResponse = await fetch(
        `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(fcmEnvelope),
        }
      );

      if (fcmResponse.ok) {
        const fcmJson = (await fcmResponse.json()) as { name?: string };
        return {
          status: 200,
          body: {
            ok: true,
            commandId,
            commandType,
            deliveryChannel: 'fcm_and_firestore',
            status: 'dispatched',
            fcmMessageId: fcmJson.name || '',
            fcmEnvelopePreview: fcmEnvelope,
          },
        };
      }

      const errText = await fcmResponse.text();
      return {
        status: 200,
        body: {
          ok: true,
          commandId,
          commandType,
          deliveryChannel: 'firestore_realtime',
          status: 'queued',
          fcmWarning: `FCM returned ${fcmResponse.status}: ${errText.slice(0, 180)}`,
          fcmEnvelopePreview: fcmEnvelope,
        },
      };
    } catch (err) {
      return {
        status: 200,
        body: {
          ok: true,
          commandId,
          commandType,
          deliveryChannel: 'firestore_realtime',
          status: 'queued',
          fcmWarning: err instanceof Error ? err.message : 'FCM dispatch fallback',
          fcmEnvelopePreview: fcmEnvelope,
        },
      };
    }
  }

  return {
    status: 200,
    body: {
      ok: true,
      commandId,
      commandType,
      deliveryChannel: 'firestore_realtime',
      status: 'queued',
      fcmConfigured: Boolean(sa),
      hasRealDeviceToken: hasRealToken,
      fcmEnvelopePreview: fcmEnvelope,
      note: !sa
        ? 'Command delivered via Firestore Realtime. Configure FIREBASE_SERVICE_ACCOUNT_JSON to enable background FCM HTTP v1 wake-up.'
        : 'Child device is currently using Firestore Realtime channel without a native FCM token.',
    },
  };
}
