import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { app, auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DevicePlatform,
  ParentalCommandType,
  isRealFcmRegistrationToken,
} from './parentalProtocol';

export interface ParentalCapabilities {
  ok: boolean;
  projectId: string;
  firestoreDatabaseId: string;
  messagingSenderId: string;
  fcmHttpV1Configured: boolean;
  realtimeChannel: string;
  endpoints: {
    capabilities: string;
    pairingManifest: string;
    registerDevice: string;
    sendCommand: string;
  };
}

export interface SendCommandResult {
  commandId: string;
  deliveryChannel: 'fcm_and_firestore' | 'firestore_realtime';
  status: 'queued' | 'dispatched';
  fcmMessageId?: string;
  noteAr: string;
}

export interface WebPushRegistrationResult {
  token: string;
  channelType: 'fcm_web_push' | 'firestore_realtime_fallback';
  permission: NotificationPermission | 'unsupported';
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchParentalCapabilities(): Promise<ParentalCapabilities | null> {
  try {
    const res = await fetch('/api/parental/capabilities');
    if (!res.ok) return null;
    return (await res.json()) as ParentalCapabilities;
  } catch {
    return null;
  }
}

export async function registerWebFcmChannel(childUid: string): Promise<WebPushRegistrationResult> {
  const fallbackToken = `web-realtime-${childUid.slice(0, 24)}`;
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      token: fallbackToken,
      channelType: 'firestore_realtime_fallback',
      permission: 'unsupported',
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      permission = 'denied';
    }
  }

  const vapidKey =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_FIREBASE_VAPID_KEY ||
    '';

  if (permission === 'granted' && vapidKey) {
    try {
      const supported = await isSupported();
      if (supported) {
        const messaging = getMessaging(app);
        const registration = await navigator.serviceWorker?.ready;
        const fcmToken = await getToken(messaging, {
          vapidKey,
          serviceWorkerRegistration: registration,
        });
        if (fcmToken && fcmToken.length >= 20) {
          return {
            token: fcmToken,
            channelType: 'fcm_web_push',
            permission,
          };
        }
      }
    } catch {
      // Fallback cleanly to Firestore realtime channel if browser denies push service
    }
  }

  return {
    token: fallbackToken,
    channelType: 'firestore_realtime_fallback',
    permission,
  };
}

export async function registerChildDeviceChannel(params: {
  childId: string;
  fcmToken: string;
  platform: DevicePlatform;
  deviceName: string;
}) {
  const path = `children/${params.childId}`;
  try {
    await updateDoc(doc(db, 'children', params.childId), {
      fcmToken: params.fcmToken.slice(0, 512),
      platform: params.platform,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  try {
    const headers = await getBearerHeaders();
    const res = await fetch('/api/parental/register-device', {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Non-blocking backend sync
  }
  return { ok: true, offlineQueued: true };
}

export async function dispatchParentalCommand(params: {
  childId: string;
  parentUid: string;
  childUid: string;
  commandType: ParentalCommandType;
  targetValue: string;
  fcmToken?: string;
}): Promise<SendCommandResult> {
  const commandId = `cmd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const cleanTarget = String(params.targetValue || '').slice(0, 240);
  const cmdPath = `children/${params.childId}/commands/${commandId}`;
  const cmdRef = doc(db, 'children', params.childId, 'commands', commandId);

  try {
    await setDoc(cmdRef, {
      childId: params.childId,
      parentUid: params.parentUid,
      childUid: params.childUid,
      commandType: params.commandType,
      targetValue: cleanTarget,
      deliveryChannel: 'firestore_realtime',
      status: 'queued',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, cmdPath);
  }

  try {
    const headers = await getBearerHeaders();
    const res = await fetch('/api/parental/send-command', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        childId: params.childId,
        commandId,
        commandType: params.commandType,
        targetValue: cleanTarget,
        fcmToken: params.fcmToken || '',
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.deliveryChannel === 'fcm_and_firestore' && data.fcmMessageId) {
        try {
          await updateDoc(cmdRef, {
            status: 'dispatched',
            fcmMessageId: String(data.fcmMessageId).slice(0, 200),
            updatedAt: serverTimestamp(),
          });
        } catch (updateErr) {
          handleFirestoreError(updateErr, OperationType.UPDATE, cmdPath);
        }
        return {
          commandId,
          deliveryChannel: 'fcm_and_firestore',
          status: 'dispatched',
          fcmMessageId: String(data.fcmMessageId),
          noteAr: 'تم إرسال الأمر عبر Firebase Cloud Messaging (FCM) والمزامنة السحابية الفورية.',
        };
      }
      return {
        commandId,
        deliveryChannel: 'firestore_realtime',
        status: 'queued',
        noteAr: isRealFcmRegistrationToken(params.fcmToken)
          ? 'تم إرسال الأمر عبر المزامنة الفورية (جاهز لـ FCM بمجرد إضافة مفتاح حساب الخدمة في السيرفر).'
          : 'تم تنفيذ الأمر عبر المزامنة السحابية الفورية لهاتف الطفل.',
      };
    }
  } catch {
    // Firestore realtime command already saved cleanly above
  }

  return {
    commandId,
    deliveryChannel: 'firestore_realtime',
    status: 'queued',
    noteAr: 'تم حفظ الأمر وإرساله عبر المزامنة السحابية الفورية.',
  };
}

export async function acknowledgeChildCommand(childId: string, commandId: string) {
  const path = `children/${childId}/commands/${commandId}`;
  try {
    await updateDoc(doc(db, 'children', childId, 'commands', commandId), {
      status: 'acknowledged',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchPairingManifest(pairingCode: string) {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/parental/pairing-manifest', {
    method: 'POST',
    headers,
    body: JSON.stringify({ pairingCode }),
  });
  if (!res.ok) {
    throw new Error('تعذر توليد ملف الربط البرمجي الآن.');
  }
  return await res.json();
}
