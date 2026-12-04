import type { Express, Request, Response } from 'express';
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

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
  messagingSenderId: string;
}

interface VerifiedAuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface ServiceAccountCreds {
  client_email: string;
  private_key: string;
  project_id?: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, '..', 'firebase-applet-config.json'), 'utf8');
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return {
      projectId: '',
      apiKey: '',
      firestoreDatabaseId: '(default)',
      messagingSenderId: '',
    };
  }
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
  req: Request,
  firebaseApiKey: string
): Promise<VerifiedAuthUser | null> {
  const authHeader = req.headers.authorization;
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

export function registerParentalRoutes(app: Express) {
  const fbConfig = loadFirebaseAppletConfig();

  // 1. Capabilities & Android/FCM integration overview
  app.get('/api/parental/capabilities', (_req: Request, res: Response) => {
    const sa = parseServiceAccount();
    return res.json({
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
    });
  });

  // 2. Pairing manifest for QR / Native Android Companion APK onboarding
  app.post('/api/parental/pairing-manifest', async (req: Request, res: Response) => {
    const authUser = await verifyFirebaseBearerToken(req, fbConfig.apiKey);
    if (!authUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول بحساب Google موثق أولاً.' });
    }

    const pairingCode = String(req.body?.pairingCode || '').trim().toUpperCase();
    if (!/^MOM-[A-Z0-9]{2,10}$/.test(pairingCode)) {
      return res.status(400).json({ error: 'كود الربط غير صالح (المثال الصحيح: MOM-1234).' });
    }

    return res.json({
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
    });
  });

  // 3. Register child device FCM token & platform capability
  app.post('/api/parental/register-device', async (req: Request, res: Response) => {
    const authUser = await verifyFirebaseBearerToken(req, fbConfig.apiKey);
    if (!authUser) {
      return res.status(401).json({ error: 'غير مصرح: يرجى تمرير رمز مصادقة Firebase ساري.' });
    }

    const childId = String(req.body?.childId || '').trim();
    const fcmToken = String(req.body?.fcmToken || '').trim();
    const platform = req.body?.platform;
    const deviceName = String(req.body?.deviceName || 'Child Device').trim().slice(0, 100);

    if (!/^[a-zA-Z0-9_\-]{3,128}$/.test(childId)) {
      return res.status(400).json({ error: 'معرف جهاز الطفل غير صالح.' });
    }
    if (!isValidPlatform(platform)) {
      return res.status(400).json({ error: 'نوع المنصة يجب أن يكون web أو android أو ios.' });
    }
    if (fcmToken.length > 512) {
      return res.status(400).json({ error: 'طول رمز FCM يتجاوز الحد المسموح.' });
    }

    return res.json({
      ok: true,
      childId,
      platform,
      deviceName,
      registeredByUid: authUser.uid,
      fcmReady: isRealFcmRegistrationToken(fcmToken),
      registeredAt: new Date().toISOString(),
    });
  });

  // 4. Send verified remote parental control command via FCM HTTP v1 + Firestore
  app.post('/api/parental/send-command', async (req: Request, res: Response) => {
    const authUser = await verifyFirebaseBearerToken(req, fbConfig.apiKey);
    if (!authUser) {
      return res.status(401).json({ error: 'غير مصرح: يرجى تسجيل الدخول أولاً.' });
    }

    const childId = String(req.body?.childId || '').trim();
    const commandId = String(req.body?.commandId || `cmd_${Date.now()}`).trim();
    const commandType = req.body?.commandType;
    const targetValue = String(req.body?.targetValue ?? '').trim().slice(0, 240);
    const fcmToken = String(req.body?.fcmToken || '').trim();

    if (!/^[a-zA-Z0-9_\-]{3,128}$/.test(childId)) {
      return res.status(400).json({ error: 'معرف الطفل غير صالح.' });
    }
    if (!/^[a-zA-Z0-9_\-]{3,128}$/.test(commandId)) {
      return res.status(400).json({ error: 'معرف الأمر غير صالح.' });
    }
    if (!isValidCommandType(commandType)) {
      return res.status(400).json({ error: 'نوع الأمر الأبوي غير مدعوم.' });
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
          return res.json({
            ok: true,
            commandId,
            commandType,
            deliveryChannel: 'fcm_and_firestore',
            status: 'dispatched',
            fcmMessageId: fcmJson.name || '',
            fcmEnvelopePreview: fcmEnvelope,
          });
        }

        const errText = await fcmResponse.text();
        return res.json({
          ok: true,
          commandId,
          commandType,
          deliveryChannel: 'firestore_realtime',
          status: 'queued',
          fcmWarning: `FCM returned ${fcmResponse.status}: ${errText.slice(0, 180)}`,
          fcmEnvelopePreview: fcmEnvelope,
        });
      } catch (err) {
        return res.json({
          ok: true,
          commandId,
          commandType,
          deliveryChannel: 'firestore_realtime',
          status: 'queued',
          fcmWarning: err instanceof Error ? err.message : 'FCM dispatch fallback',
          fcmEnvelopePreview: fcmEnvelope,
        });
      }
    }

    return res.json({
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
    });
  });
}
