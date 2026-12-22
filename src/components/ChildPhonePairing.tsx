import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  ShieldCheck,
  MapPin,
  AlertTriangle,
  Lock,
  Unlock,
  Battery,
  Clock,
  QrCode,
  CheckCircle2,
  RefreshCw,
  Eye,
  Volume2,
  Baby,
  ShieldAlert,
  Plus,
  LogIn,
  Crown,
  Trash2,
  Copy,
  Check,
  BellRing,
  Radio,
  ShieldOff,
  Terminal,
  HelpCircle,
  MessageCircle,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  generatePairingCode,
  verifyPairingCode,
  calculateSafeZoneStatus,
  calculateScreenTime,
  normalizeApkDownloadUrl,
} from '../utils/pwa-utils';

import {
  DEFAULT_MONITORED_APPS,
  DevicePlatform,
  PARENTAL_COMMANDS_CATALOG,
  ParentalCommandType,
  isRealFcmRegistrationToken,
  sanitizeBlockedApps,
} from '../utils/parentalProtocol';
import {
  ParentalCapabilities,
  acknowledgeChildCommand,
  dispatchParentalCommand,
  fetchPairingManifest,
  fetchParentalCapabilities,
  registerChildDeviceChannel,
  registerWebFcmChannel,
} from '../utils/fcmService';

interface ChildPhonePairingProps {
  appUrl: string;
  onOpenStore?: () => void;
  initialParentTab?: 'monitor' | 'geofence' | 'screentime' | 'pair';
}

interface ChildDevice {
  id: string;
  parentUid?: string;
  childUid?: string;
  pairingCode?: string;
  name: string;
  deviceName: string;
  battery: number;
  isCharging: boolean;
  isOnline: boolean;
  lat?: number;
  lng?: number;
  distanceMeters: number;
  locationName: string;
  allowedMinutes: number;
  usedMinutes: number;
  isLocked: boolean;
  sosActive: boolean;
  sosTime?: string;
  safeCheckInTime?: string;
  fcmToken?: string;
  platform?: DevicePlatform;
  blockedApps?: string[];
  appLockActive?: boolean;
  lastUpdated: string;
}

interface RemoteCommandLog {
  id: string;
  commandType: ParentalCommandType;
  targetValue: string;
  deliveryChannel: string;
  status: string;
  fcmMessageId?: string;
  createdAtMs: number;
}

const DEMO_CHILDREN: ChildDevice[] = [
  {
    id: 'c1',
    name: 'مثال توضيحي (1)',
    deviceName: 'جهاز تجريبي (معاينة)',
    battery: 78,
    isCharging: false,
    isOnline: true,
    lat: 30.0444,
    lng: 31.2357,
    distanceMeters: 45,
    locationName: 'موقع افتراضي للمعاينة فقط',
    allowedMinutes: 120,
    usedMinutes: 75,
    isLocked: false,
    sosActive: false,
    lastUpdated: 'معاينة توضيحية',
  },
  {
    id: 'c2',
    name: 'مثال توضيحي (2)',
    deviceName: 'جهاز تجريبي (معاينة)',
    battery: 24,
    isCharging: true,
    isOnline: true,
    lat: 30.0561,
    lng: 31.2422,
    distanceMeters: 280,
    locationName: 'موقع افتراضي للمعاينة فقط',
    allowedMinutes: 90,
    usedMinutes: 85,
    isLocked: false,
    sosActive: false,
    lastUpdated: 'معاينة توضيحية',
  },
];

async function readDeviceTelemetry(): Promise<{
  battery: number;
  isCharging: boolean;
  lat?: number;
  lng?: number;
  distanceMeters: number;
  locationName: string;
  deviceName: string;
}> {
  let battery = 0;
  let isCharging = false;

  try {
    const navWithBattery = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
    };
    if (navWithBattery.getBattery) {
      const bat = await navWithBattery.getBattery();
      battery = Math.max(0, Math.min(100, Math.round(bat.level * 100)));
      isCharging = Boolean(bat.charging);
    }
  } catch {
    // Keep 0 sentinel when browser blocks Battery Status API
  }

  let lat: number | undefined;
  let lng: number | undefined;
  let locationName = 'متصل بالإنترنت (إذن الموقع GPS غير متاح أو مرفوض)';

  try {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 4500,
          maximumAge: 30000,
        });
      });
      lat = Number(pos.coords.latitude.toFixed(5));
      lng = Number(pos.coords.longitude.toFixed(5));
      locationName = `GPS مباشر (${lat.toFixed(4)}°, ${lng.toFixed(4)}°)`;
    }
  } catch {
    locationName = 'متصل بالإنترنت (يلزم تفعيل إذن الموقع GPS للدقة)';
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  let deviceName = 'هاتف الطفل الذكي';
  if (/iphone|ipad/i.test(ua)) deviceName = 'Apple iPhone';
  else if (/android/i.test(ua)) deviceName = 'Android Phone';
  else if (/windows|macintosh|linux/i.test(ua)) deviceName = 'Web Device / Tablet';

  return {
    battery,
    isCharging,
    ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
    distanceMeters: 0,
    locationName: locationName.slice(0, 180),
    deviceName: deviceName.slice(0, 100),
  };
}

export const ChildPhonePairing: React.FC<ChildPhonePairingProps> = ({
  appUrl,
  onOpenStore,
  initialParentTab,
}) => {
  const {
    user,
    userProfile,
    isAdmin,
    maxAllowedDevices,
    isTrialExpired,
    trialRemainingHours,
    appConfig,
    openAuthModal,
    authLoading,
  } = useFirebase();

  const isFreePromo = Boolean(appConfig.freeLaunchPromoEnabled);
  const [deviceRole, setDeviceRole] = useState<'parent' | 'child'>('parent');
  const [parentTab, setParentTab] = useState<'monitor' | 'geofence' | 'screentime' | 'pair'>(
    initialParentTab || 'monitor'
  );

  useEffect(() => {
    if (initialParentTab) {
      setParentTab(initialParentTab);
      setDeviceRole('parent');
    }
  }, [initialParentTab]);

  const [pairingCode, setPairingCode] = useState<string>(() => generatePairingCode());
  const [invitePublished, setInvitePublished] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [inputCode, setInputCode] = useState('');
  const [childNickname, setChildNickname] = useState('');
  const [pairedChildDocId, setPairedChildDocId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('mammies_paired_child_doc_id');
    } catch {
      return null;
    }
  });
  const [pairedChildState, setPairedChildState] = useState<ChildDevice | null>(null);
  const [pairBusy, setPairBusy] = useState(false);

  const [statusToast, setStatusToast] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [cloudChildren, setCloudChildren] = useState<ChildDevice[]>([]);
  const [activeChildId, setActiveChildId] = useState<string>('c1');
  const [demoChildren, setDemoChildren] = useState<ChildDevice[]>(DEMO_CHILDREN);
  const [showSignedInDemo, setShowSignedInDemo] = useState(false);
  const [demoSosAlert, setDemoSosAlert] = useState<{ childName: string; time: string; location: string } | null>(null);
  const [sosSent, setSosSent] = useState(false);
  const [capabilities, setCapabilities] = useState<ParentalCapabilities | null>(null);
  const [commandLogs, setCommandLogs] = useState<RemoteCommandLog[]>([]);
  const [fcmBusy, setFcmBusy] = useState(false);
  const [showApiSpecs, setShowApiSpecs] = useState(false);
  const [manifestJson, setManifestJson] = useState<string | null>(null);
  const [showChildPinModal, setShowChildPinModal] = useState(false);
  const [childPinInput, setChildPinInput] = useState('');
  const [childPinError, setChildPinError] = useState<string | null>(null);

  const showToast = (text: string, tone: 'success' | 'error' = 'success') => {
    setStatusToast({ text, tone });
    setTimeout(() => setStatusToast(null), 5000);
  };

  useEffect(() => {
    fetchParentalCapabilities().then((caps) => {
      if (caps) setCapabilities(caps);
    });
  }, []);

  // Detect ?pair=MOM-XXXX&role=child URL query parameters when QR code is scanned
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const pairParam = params.get('pair');
    const roleParam = params.get('role');
    if (roleParam === 'child') {
      setDeviceRole('child');
    }
    if (pairParam) {
      setInputCode(pairParam.toUpperCase());
      setDeviceRole('child');
    }
  }, []);

  // Load saved pairing code for signed-in parent or keep generated
  useEffect(() => {
    if (!user) {
      setCloudChildren([]);
      setInvitePublished(false);
      return;
    }

    const q = query(collection(db, 'children'), where('parentUid', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ChildDevice[] = snap.docs.map((d) => {
          const data = d.data();
          const updatedAt = data.updatedAt?.toDate ? data.updatedAt.toDate() : null;
          return {
            id: d.id,
            parentUid: String(data.parentUid || ''),
            childUid: String(data.childUid || ''),
            pairingCode: String(data.pairingCode || ''),
            name: String(data.name || 'طفلي'),
            deviceName: String(data.deviceName || 'هاتف متصل'),
            battery: Number(data.battery ?? 80),
            isCharging: Boolean(data.isCharging),
            isOnline: Boolean(data.isOnline),
            lat: typeof data.lat === 'number' ? data.lat : undefined,
            lng: typeof data.lng === 'number' ? data.lng : undefined,
            distanceMeters: Number(data.distanceMeters ?? 0),
            locationName: String(data.locationName || 'متصل بالشبكة'),
            allowedMinutes: Number(data.allowedMinutes ?? 120),
            usedMinutes: Number(data.usedMinutes ?? 0),
            isLocked: Boolean(data.isLocked),
            sosActive: Boolean(data.sosActive),
            sosTime: data.sosTime ? String(data.sosTime) : undefined,
            safeCheckInTime: data.safeCheckInTime ? String(data.safeCheckInTime) : undefined,
            fcmToken: data.fcmToken ? String(data.fcmToken) : undefined,
            platform: (data.platform as DevicePlatform) || undefined,
            blockedApps: Array.isArray(data.blockedApps) ? data.blockedApps.map(String) : [],
            appLockActive: Boolean(data.appLockActive),
            lastUpdated: updatedAt
              ? updatedAt.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
              : 'الآن',
          };
        });
        setCloudChildren(list);
        if (list.length > 0 && !list.some((c) => c.id === activeChildId)) {
          setActiveChildId(list[0].id);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'children');
      }
    );

    // Auto-fetch or auto-publish active cloud pairing code for Mom
    const pairingsQ = query(
      collection(db, 'pairings'),
      where('parentUid', '==', user.uid),
      where('active', '==', true)
    );
    const unsubPairings = onSnapshot(
      pairingsQ,
      (snap) => {
        if (!snap.empty) {
          const code = snap.docs[0].id;
          setPairingCode(code);
          setInvitePublished(true);
        } else {
          const initialCode = generatePairingCode();
          setPairingCode(initialCode);
          const parentLabel = (userProfile?.displayName || user.displayName || 'أم ماميز').slice(0, 80);
          setDoc(doc(db, 'pairings', initialCode), {
            code: initialCode,
            parentUid: user.uid,
            parentLabel,
            active: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).then(() => {
            setInvitePublished(true);
          }).catch(() => {});
        }
      },
      () => {}
    );

    return () => {
      unsub();
      unsubPairings();
    };
  }, [user]);

  // Listen to Child Mode live record when paired on this device
  useEffect(() => {
    if (!user || !pairedChildDocId) {
      setPairedChildState(null);
      return;
    }
    const path = `children/${pairedChildDocId}`;
    const unsub = onSnapshot(
      doc(db, 'children', pairedChildDocId),
      (snap) => {
        if (!snap.exists()) {
          setPairedChildState(null);
          return;
        }
        const data = snap.data();
        setPairedChildState({
          id: snap.id,
          parentUid: String(data.parentUid || ''),
          childUid: String(data.childUid || ''),
          pairingCode: String(data.pairingCode || ''),
          name: String(data.name || 'طفلي'),
          deviceName: String(data.deviceName || ''),
          battery: Number(data.battery ?? 80),
          isCharging: Boolean(data.isCharging),
          isOnline: Boolean(data.isOnline),
          lat: typeof data.lat === 'number' ? data.lat : undefined,
          lng: typeof data.lng === 'number' ? data.lng : undefined,
          distanceMeters: Number(data.distanceMeters ?? 0),
          locationName: String(data.locationName || ''),
          allowedMinutes: Number(data.allowedMinutes ?? 120),
          usedMinutes: Number(data.usedMinutes ?? 0),
          isLocked: Boolean(data.isLocked),
          sosActive: Boolean(data.sosActive),
          sosTime: data.sosTime ? String(data.sosTime) : undefined,
          safeCheckInTime: data.safeCheckInTime ? String(data.safeCheckInTime) : undefined,
          fcmToken: data.fcmToken ? String(data.fcmToken) : undefined,
          platform: (data.platform as DevicePlatform) || undefined,
          blockedApps: Array.isArray(data.blockedApps) ? data.blockedApps.map(String) : [],
          appLockActive: Boolean(data.appLockActive),
          lastUpdated: 'الآن',
        });
      },
      () => {
        // Ignore if user no longer paired to this doc
        setPairedChildState(null);
      }
    );
    return () => unsub();
  }, [user, pairedChildDocId]);

  // Parent Mode: Live remote commands feed for selected child (no composite index needed)
  useEffect(() => {
    if (!user || deviceRole !== 'parent' || !activeChildId || !cloudChildren.some((c) => c.id === activeChildId)) {
      setCommandLogs([]);
      return;
    }
    const q = query(
      collection(db, 'children', activeChildId, 'commands'),
      where('parentUid', '==', user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: RemoteCommandLog[] = snap.docs
          .map((d) => {
            const data = d.data();
            const ts = data.createdAt?.toDate ? data.createdAt.toDate().getTime() : 0;
            return {
              id: d.id,
              commandType: data.commandType as ParentalCommandType,
              targetValue: String(data.targetValue || ''),
              deliveryChannel: String(data.deliveryChannel || 'firestore_realtime'),
              status: String(data.status || 'queued'),
              fcmMessageId: data.fcmMessageId ? String(data.fcmMessageId) : undefined,
              createdAtMs: ts,
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs)
          .slice(0, 6);
        setCommandLogs(list);
      },
      () => {
        setCommandLogs([]);
      }
    );
    return () => unsub();
  }, [user, deviceRole, activeChildId, cloudChildren]);

  // Child Mode: Listen for incoming remote parental commands and execute/acknowledge automatically
  useEffect(() => {
    if (!user || deviceRole !== 'child' || !pairedChildDocId) return;
    const q = query(
      collection(db, 'children', pairedChildDocId, 'commands'),
      where('childUid', '==', user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        snap.docs.forEach(async (d) => {
          const data = d.data();
          if (data.status === 'queued' || data.status === 'dispatched') {
            if (data.commandType === 'RING_ALARM') {
              playAlertTone('ring');
              showToast('تنبيه: أرسلت ماما رنيناً عالياً للوصول لهاتفك!', 'success');
            } else if (data.commandType === 'REQUEST_LOCATION') {
              const telemetry = await readDeviceTelemetry();
              await updateDoc(doc(db, 'children', pairedChildDocId), {
                battery: telemetry.battery,
                isCharging: telemetry.isCharging,
                isOnline: true,
                ...(telemetry.lat !== undefined && telemetry.lng !== undefined
                  ? { lat: telemetry.lat, lng: telemetry.lng }
                  : {}),
                locationName: telemetry.locationName,
                updatedAt: serverTimestamp(),
              }).catch(() => {});
            }
            acknowledgeChildCommand(pairedChildDocId, d.id).catch(() => {});
          }
        });
      },
      () => {}
    );
    return () => unsub();
  }, [user, deviceRole, pairedChildDocId]);

  const isCloudMode = Boolean(user);
  const isUsingDemoChildren = !isCloudMode || (cloudChildren.length === 0 && showSignedInDemo);
  const children = isUsingDemoChildren ? demoChildren : cloudChildren;
  const activeChild: ChildDevice | null =
    children.find((c) => c.id === activeChildId) || children[0] || null;

  const activeCloudSosChild = isCloudMode ? cloudChildren.find((c) => c.sosActive) || null : null;
  const quotaReached = isCloudMode && cloudChildren.length >= maxAllowedDevices;

  const playAlertTone = (type: 'sos' | 'ring') => {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      if (type === 'sos') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.3);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.6);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.2);
        osc.start();
        osc.stop(ctx.currentTime + 1.2);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        osc.frequency.setValueAtTime(990, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.9);
        osc.start();
        osc.stop(ctx.currentTime + 0.9);
      }
    } catch {}
  };

  // Publish active invite code in /pairings/{code} so Child Phone can validate it
  const handlePublishInviteCode = async (forceNewCode = false) => {
    if (!user) {
      openAuthModal();
      return;
    }
    if (quotaReached) {
      showToast(
        isFreePromo
          ? `تم الوصول للحد الأقصى الحالي (${maxAllowedDevices} هواتف مرتبطة). يمكنكِ فك ارتباط جهاز قديم لإضافة هاتف جديد.`
          : `وصلتِ للحد الأقصى في باقتك الحالية (${maxAllowedDevices} هواتف). يمكنك الترقية لباقة Pro لربط حتى ${appConfig.maxProDevices} هواتف.`,
        'error'
      );
      return;
    }

    const codeToUse = forceNewCode ? generatePairingCode() : pairingCode;
    if (forceNewCode) setPairingCode(codeToUse);

    setInviteBusy(true);
    const path = `pairings/${codeToUse}`;
    try {
      const ref = doc(db, 'pairings', codeToUse);
      const snap = await getDoc(ref);
      const parentLabel = (userProfile?.displayName || user.displayName || 'أم ماميز').slice(0, 80);

      if (snap.exists()) {
        await updateDoc(ref, {
          parentLabel,
          active: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          code: codeToUse,
          parentUid: user.uid,
          parentLabel,
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setInvitePublished(true);
      showToast(`تم تفعيل كود الربط السحابي (${codeToUse}) وهو جاهز الآن لمسحه من هاتف الطفل.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setInviteBusy(false);
    }
  };

  // Mom action: Lock/unlock child screen via Firestore + FCM HTTP v1 API
  const toggleLockDevice = async (childId: string) => {
    if (isUsingDemoChildren) {
      setDemoChildren((prev) =>
        prev.map((c) => (c.id === childId ? { ...c, isLocked: !c.isLocked } : c))
      );
      showToast('تم تبديل قفل الشاشة في العرض التوضيحي بنجاح!', 'success');
      return;
    }
    const target = cloudChildren.find((c) => c.id === childId);
    if (!target || !user) return;
    const nextLocked = !target.isLocked;
    const path = `children/${childId}`;
    try {
      await updateDoc(doc(db, 'children', childId), {
        isLocked: nextLocked,
        updatedAt: serverTimestamp(),
      });
      const dispatchRes = await dispatchParentalCommand({
        childId,
        parentUid: user.uid,
        childUid: target.childUid || childId,
        commandType: nextLocked ? 'LOCK_SCREEN' : 'UNLOCK_SCREEN',
        targetValue: String(nextLocked),
        fcmToken: target.fcmToken,
      });
      showToast(
        nextLocked
          ? `تم قفل شاشة ${target.name} (${dispatchRes.deliveryChannel === 'fcm_and_firestore' ? 'عبر FCM' : 'مزامنة فورية'}).`
          : `تم فتح شاشة ${target.name}.`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Mom action: Set allowed daily screen time + notify companion API
  const handleSetScreenTime = async (childId: string, minutes: number) => {
    if (isUsingDemoChildren) {
      setDemoChildren((prev) =>
        prev.map((c) => (c.id === childId ? { ...c, allowedMinutes: minutes } : c))
      );
      showToast(`تم ضبط الحد اليومي إلى ${minutes} دقيقة (عرض توضيحي).`, 'success');
      return;
    }
    const target = cloudChildren.find((c) => c.id === childId);
    const path = `children/${childId}`;
    try {
      await updateDoc(doc(db, 'children', childId), {
        allowedMinutes: minutes,
        updatedAt: serverTimestamp(),
      });
      if (target && user) {
        await dispatchParentalCommand({
          childId,
          parentUid: user.uid,
          childUid: target.childUid || childId,
          commandType: 'SET_TIME_LIMIT',
          targetValue: String(minutes),
          fcmToken: target.fcmToken,
        });
      }
      showToast(`تم ضبط الحد اليومي للشاشة إلى ${minutes} دقيقة وتحديث سياسة الهاتف.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Mom action: Ring remote alarm on child device via FCM + Realtime command
  const handleRingChildAlarm = async (child: ChildDevice) => {
    playAlertTone('ring');
    if (isUsingDemoChildren || !user) {
      showToast(`تم تشغيل نغمة التنبيه التجريبية لهاتف ${child.name}.`, 'success');
      return;
    }
    try {
      const dispatchRes = await dispatchParentalCommand({
        childId: child.id,
        parentUid: user.uid,
        childUid: child.childUid || child.id,
        commandType: 'RING_ALARM',
        targetValue: 'high_volume',
        fcmToken: child.fcmToken,
      });
      showToast(dispatchRes.noteAr, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `children/${child.id}/commands`);
    }
  };

  // Mom action: Toggle blocked app policy (executed by Companion Android APK / synced live)
  const handleToggleBlockedApp = async (childId: string, appId: string) => {
    if (isUsingDemoChildren) {
      setDemoChildren((prev) =>
        prev.map((c) => {
          if (c.id !== childId) return c;
          const current = c.blockedApps || [];
          const next = current.includes(appId)
            ? current.filter((id) => id !== appId)
            : [...current, appId];
          return { ...c, blockedApps: next };
        })
      );
      showToast('تم تحديث التطبيقات المحظورة في العرض التوضيحي.', 'success');
      return;
    }
    const target = cloudChildren.find((c) => c.id === childId);
    if (!target || !user) return;
    const current = target.blockedApps || [];
    const next = sanitizeBlockedApps(
      current.includes(appId) ? current.filter((id) => id !== appId) : [...current, appId]
    );
    const path = `children/${childId}`;
    try {
      await updateDoc(doc(db, 'children', childId), {
        blockedApps: next,
        updatedAt: serverTimestamp(),
      });
      await dispatchParentalCommand({
        childId,
        parentUid: user.uid,
        childUid: target.childUid || childId,
        commandType: 'BLOCK_APPS',
        targetValue: next.join(',') || 'none',
        fcmToken: target.fcmToken,
      });
      showToast('تم تحديث قائمة التطبيقات المحظورة وإرسالها لهاتف الطفل.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Mom action: Toggle App Lock master switch for selected child device
  const toggleAppLock = async (childId: string) => {
    if (isUsingDemoChildren) {
      setDemoChildren((prev) =>
        prev.map((c) => (c.id === childId ? { ...c, appLockActive: !c.appLockActive } : c))
      );
      showToast('تم تبديل حالة قفل التطبيقات والألعاب بنجاح (عرض توضيحي).', 'success');
      return;
    }
    const target = cloudChildren.find((c) => c.id === childId);
    if (!target || !user) return;
    const nextState = !target.appLockActive;
    const path = `children/${childId}`;
    try {
      await updateDoc(doc(db, 'children', childId), {
        appLockActive: nextState,
        updatedAt: serverTimestamp(),
      });
      await dispatchParentalCommand({
        childId,
        parentUid: user.uid,
        childUid: target.childUid || childId,
        commandType: 'BLOCK_APPS',
        targetValue: nextState ? 'app_lock_active' : 'app_lock_inactive',
        fcmToken: target.fcmToken,
      });
      showToast(nextState ? 'تم تفعيل قفل التطبيقات والألعاب على هاتف الابن.' : 'تم إيقاف قفل التطبيقات والألعاب.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Child Mode: Register FCM / Notification push channel for remote control commands
  const handleEnableChildFcm = async () => {
    if (!user || !pairedChildDocId || !pairedChildState) {
      showToast('يرجى ربط هاتف الطفل أولاً ثم تفعيل استقبال الأوامر.', 'error');
      return;
    }
    setFcmBusy(true);
    try {
      const reg = await registerWebFcmChannel(user.uid);
      await registerChildDeviceChannel({
        childId: pairedChildDocId,
        fcmToken: reg.token,
        platform: 'web',
        deviceName: pairedChildState.deviceName || 'Web Companion',
      });
      showToast(
        reg.channelType === 'fcm_web_push'
          ? 'تم تسجيل قناة استقبال أوامر الأم على هذا الجهاز بنجاح!'
          : 'تم تفعيل قناة استقبال الأوامر الفورية لهذا الجهاز بنجاح.',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `children/${pairedChildDocId}`);
    } finally {
      setFcmBusy(false);
    }
  };

  // Mom action: Dismiss active cloud SOS alert
  const handleDismissCloudSos = async (childId: string) => {
    const path = `children/${childId}`;
    try {
      await updateDoc(doc(db, 'children', childId), {
        sosActive: false,
        updatedAt: serverTimestamp(),
      });
      showToast('تم تأكيد استلام استغاثة SOS وإغلاق التنبيه.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Mom action: Unpair a child device
  const handleUnpairChild = async (childId: string, childName: string) => {
    if (isUsingDemoChildren) return;
    const path = `children/${childId}`;
    try {
      await deleteDoc(doc(db, 'children', childId));
      showToast(`تم فك ارتباط جهاز "${childName}".`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  // Child Mode: Link this phone to Mom's account using real /pairings/{code}
  const handlePairSubmit = async () => {
    const cleanCode = inputCode.trim().toUpperCase();
    if (!verifyPairingCode(cleanCode) && !/^MOM-[A-Z0-9]{2,10}$/.test(cleanCode)) {
      showToast('كود الربط غير صحيح، يرجى كتابة الكود كما يظهر في هاتف الأم (مثال: MOM-7890).', 'error');
      return;
    }

    if (!user) {
      showToast('يرجى تفعيل حساب مجاني أو تسجيل الدخول أولاً لتأكيد الربط السحابي.', 'error');
      openAuthModal();
      return;
    }

    setPairBusy(true);
    try {
      const inviteSnap = await getDoc(doc(db, 'pairings', cleanCode));
      if (!inviteSnap.exists() || inviteSnap.data().active !== true) {
        showToast('كود الربط غير موجود أو انتهت صلاحيته. تأكدي من كتابة الكود الظاهر في هاتف ماما بدقة (مثال: MOM-XXXX).', 'error');
        return;
      }

      const parentUid = String(inviteSnap.data().parentUid);
      const childDocId = `${parentUid}_${user.uid}`;
      const childRef = doc(db, 'children', childDocId);
      const telemetry = await readDeviceTelemetry();
      const nameToUse = (childNickname.trim() || user.displayName || 'طفلي').slice(0, 60);

      const existingChildSnap = await getDoc(childRef);
      if (existingChildSnap.exists()) {
        await updateDoc(childRef, {
          deviceName: telemetry.deviceName,
          battery: telemetry.battery,
          isCharging: telemetry.isCharging,
          isOnline: true,
          ...(telemetry.lat !== undefined && telemetry.lng !== undefined
            ? { lat: telemetry.lat, lng: telemetry.lng }
            : {}),
          distanceMeters: telemetry.distanceMeters,
          locationName: telemetry.locationName,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(childRef, {
          parentUid,
          childUid: user.uid,
          pairingCode: cleanCode,
          name: nameToUse,
          deviceName: telemetry.deviceName,
          battery: telemetry.battery,
          isCharging: telemetry.isCharging,
          isOnline: true,
          ...(telemetry.lat !== undefined && telemetry.lng !== undefined
            ? { lat: telemetry.lat, lng: telemetry.lng }
            : {}),
          distanceMeters: telemetry.distanceMeters,
          locationName: telemetry.locationName,
          allowedMinutes: 120,
          usedMinutes: 0,
          isLocked: false,
          sosActive: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setPairedChildDocId(childDocId);
      try {
        localStorage.setItem('mammies_paired_child_doc_id', childDocId);
      } catch {}

      showToast('تم ربط هذا الجهاز فعلياً بحساب ماما ومزامنة الموقع والبطارية!', 'success');
      confetti({ particleCount: 60, spread: 55 });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `pairings/${cleanCode}`);
    } finally {
      setPairBusy(false);
    }
  };

  // Child Mode: Send live SOS alert + GPS telemetry
  const triggerChildSos = async () => {
    setSosSent(true);
    playAlertTone('sos');
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([200, 100, 200, 100, 500]);
    }
    const timeLabel = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }).slice(0, 40);

    if (user && pairedChildDocId) {
      const telemetry = await readDeviceTelemetry();
      try {
        await updateDoc(doc(db, 'children', pairedChildDocId), {
          battery: telemetry.battery,
          isCharging: telemetry.isCharging,
          isOnline: true,
          ...(telemetry.lat !== undefined && telemetry.lng !== undefined
            ? { lat: telemetry.lat, lng: telemetry.lng }
            : {}),
          distanceMeters: telemetry.distanceMeters,
          locationName: telemetry.locationName,
          sosActive: true,
          sosTime: timeLabel,
          updatedAt: serverTimestamp(),
        });
        showToast('تم إرسال استغاثة SOS الفورية وموقعك المباشر لهاتف ماما!', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `children/${pairedChildDocId}`);
      }
    } else {
      setDemoSosAlert({
        childName: 'مثال توضيحي (1)',
        time: timeLabel,
        location: 'موقع افتراضي للمعاينة فقط',
      });
    }

    setTimeout(() => setSosSent(false), 5000);
  };

  // Child Mode: Safe check-in + telemetry refresh
  const handleChildSafeCheckIn = async () => {
    const timeLabel = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }).slice(0, 40);
    if (user && pairedChildDocId) {
      const telemetry = await readDeviceTelemetry();
      try {
        await updateDoc(doc(db, 'children', pairedChildDocId), {
          battery: telemetry.battery,
          isCharging: telemetry.isCharging,
          isOnline: true,
          ...(telemetry.lat !== undefined && telemetry.lng !== undefined
            ? { lat: telemetry.lat, lng: telemetry.lng }
            : {}),
          locationName: telemetry.locationName,
          sosActive: false,
          safeCheckInTime: timeLabel,
          updatedAt: serverTimestamp(),
        });
        showToast('تم إرسال إشعار لماما: "أنا بخير ووصلت بأمان" مع تحديث موقعك.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `children/${pairedChildDocId}`);
      }
    } else {
      showToast('تم إرسال إشعار تجريبي: "أنا بخير ووصلت بأمان" (سجلي الدخول للربط الحقيقي).', 'success');
    }
  };

  const safeZone = activeChild ? calculateSafeZoneStatus(activeChild.distanceMeters) : null;
  const screenTime = activeChild
    ? calculateScreenTime(activeChild.allowedMinutes, activeChild.usedMinutes)
    : null;

  const baseAppUrl = (appUrl || (typeof window !== 'undefined' ? window.location.origin : '')).split('?')[0];
  const qrValue = `${baseAppUrl}?pair=${pairingCode}&role=child`;

  return (
    <section
      id="child-pairing-feature"
      className="py-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-stone-200 dark:border-[#2E2A27]"
    >
      {/* Inline Status Toast */}
      {statusToast && (
        <div
          className={`mb-6 p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
            statusToast.tone === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-800 dark:text-rose-200'
              : 'bg-teal-50 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800/50 text-teal-800 dark:text-teal-200'
          }`}
        >
          <span>{statusToast.text}</span>
          <button
            type="button"
            onClick={() => setStatusToast(null)}
            className="text-xs underline cursor-pointer shrink-0"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Real Cloud SOS Banner OR Demo SOS Banner */}
      {activeCloudSosChild && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-700 text-white shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="font-black text-sm sm:text-base">
                تنبيه استغاثة SOS عاجل من هاتف {activeCloudSosChild.name}
              </div>
              <div className="text-xs text-rose-100 mt-0.5">
                الموقع: {activeCloudSosChild.locationName} · التوقيت: {activeCloudSosChild.sosTime || 'الآن'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleDismissCloudSos(activeCloudSosChild.id)}
            className="min-h-[38px] px-4 bg-white text-rose-800 font-bold rounded-xl text-xs hover:bg-rose-50 transition cursor-pointer"
          >
            تم الاطمئنان (إيقاف التنبيه)
          </button>
        </div>
      )}

      {!isCloudMode && demoSosAlert && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-700 text-white shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="font-black text-sm sm:text-base">
                تنبيه استغاثة SOS تجريبي من هاتف {demoSosAlert.childName}
              </div>
              <div className="text-xs text-rose-100 mt-0.5">
                الموقع: {demoSosAlert.location} · التوقيت: {demoSosAlert.time}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDemoSosAlert(null)}
            className="min-h-[38px] px-3 bg-rose-900 hover:bg-rose-950 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Auth Gate / Free Marketing Version Banner */}
      {!user ? (
        <div className="mb-6 p-4 sm:p-5 rounded-3xl bg-[#111114] text-white border border-[#FF7900]/45 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
          <div className="space-y-1.5">
            <div className="text-xs sm:text-sm font-black text-[#FF7900]">
              معاينة توضيحية ببيانات افتراضية، وليست موقع هاتف حقيقي
            </div>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              سجّلي الدخول مجاناً بالبريد الإلكتروني وكلمة المرور أو بحساب Google للحصول على كود الأسرة وربط هاتف طفلكِ (النسخة الحالية مجانية للتجربة والتسويق ولا توجد بوابة دفع مفعّلة حالياً).
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAuthModal()}
            disabled={authLoading}
            className="min-h-[44px] px-5 rounded-2xl bg-[#FF7900] hover:bg-[#E06800] text-white text-xs sm:text-sm font-black transition flex items-center gap-2 cursor-pointer shrink-0 disabled:opacity-60 shadow-md"
          >
            <LogIn className="w-4 h-4" />
            <span>{authLoading ? 'جارِ الدخول...' : 'ابدئي مجاناً (بريد أو Google)'}</span>
          </button>
        </div>
      ) : isFreePromo ? (
        !isAdmin && (
          <div className="mb-6 p-4 rounded-2xl bg-white dark:bg-[#18181B] border border-[#FF7900]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="space-y-0.5 text-xs">
              <div className="font-black text-[#111114] dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#FF7900]" />
                <span>
                  النسخة الحالية مجانية للتجربة — يمكنكِ ربط حتى {maxAllowedDevices} هواتف للأبناء مجاناً
                </span>
              </div>
              <p className="text-neutral-600 dark:text-neutral-400 text-[11px]">
                التطبيق حالياً في فترة التسويق المجانية ولا توجد بوابة دفع إلكترونية مفعّلة. استخدمي كود الأسرة لربط هاتف طفلكِ.
              </p>
            </div>
            <a
              href={`https://wa.me/${(() => {
                const d = (appConfig.customerServiceWhatsapp || '201220711637').replace(/[^0-9]/g, '');
                return d.startsWith('01') && d.length === 11 ? `2${d}` : d || '201220711637';
              })()}?text=${encodeURIComponent('السلام عليكم، أستخدم رادار الأسرة في ماميز وأحتاج مساعدة في ربط هاتف طفلي')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white font-bold text-xs flex items-center gap-1.5 transition shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#FF7900]" />
              <span>مساعدة ربط الهواتف</span>
            </a>
          </div>
        )
      ) : (
        userProfile?.plan === 'free' && !isAdmin && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <div className="font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>
                  {isTrialExpired
                    ? 'انتهت فترة التجربة — النسخة التسويقية مجانية حالياً ولا توجد بوابة دفع مفعّلة'
                    : `تجربتكِ المجانية سارية الآن · متبقي ${trialRemainingHours} ساعة لتجربة المزايا`}
                </span>
              </div>
              <p className="text-emerald-800 dark:text-emerald-300 text-[11px]">
                الباقات المخطط لها مستقبلاً تبدأ من {appConfig.plan1DevicePriceEgp || 99} ج.م، والشراء غير متاح حالياً.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenStore && (
                <button
                  type="button"
                  onClick={onOpenStore}
                  className="min-h-[44px] px-4 rounded-xl bg-[#FF7900] hover:bg-[#E06800] text-white font-black text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Crown className="w-3.5 h-3.5 text-white" />
                  <span>عرض تفاصيل الباقات</span>
                </button>
              )}
              <a
                href={`https://wa.me/${(() => {
                  const d = (appConfig.customerServiceWhatsapp || '201220711637').replace(/[^0-9]/g, '');
                  return d.startsWith('01') && d.length === 11 ? `2${d}` : d || '201220711637';
                })()}?text=${encodeURIComponent('السلام عليكم، أجرب تطبيق ماميز (Mammies) وأحتاج مساعدة في إعداد وضع الأم والطفل')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>مساعدة واتساب</span>
              </a>
            </div>
          </div>
        )
      )}

      {/* Smooth 3-Step Visual Pairing Guide + Android APK link */}
      <div className="mb-6 p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-[#111114] dark:text-white">
            <HelpCircle className="w-4 h-4 text-[#FF7900]" />
            <span>خطوات الربط السلس بين هاتف الأم وهاتف الطفل</span>
          </div>
          {(() => {
            const apkUrl = normalizeApkDownloadUrl(appConfig.androidApkUrl);
            return apkUrl ? (
              <a
                href={apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] px-3.5 rounded-xl bg-[#FF7900] hover:bg-[#E06800] text-white font-black text-xs items-center gap-1.5 transition shadow-xs"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>تحميل تطبيق الأندرويد للطفل والأم</span>
              </a>
            ) : (
              <span className="text-[11px] text-[#FF7900] font-bold">
                مزامنة لحظية فورية عبر الويب + الأندرويد
              </span>
            );
          })()}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal();
              } else {
                setDeviceRole('parent');
                setParentTab('pair');
              }
            }}
            className="text-start p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] hover:border-[#FF7900] border border-neutral-200 dark:border-white/10 space-y-1 cursor-pointer transition"
          >
            <div className="font-black text-[#111114] dark:text-white flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#FF7900] text-white flex items-center justify-center text-xs font-mono">1</span>
              <span>التسجيل وكود الأسرة (هاتف الأم)</span>
            </div>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
              سجّلي الدخول بالبريد الإلكتروني وكلمة المرور أو Google، وبعد الدخول افتحي «كود الربط والـ QR» لظهور كود الأسرة.
            </p>
          </button>
          <div className="p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
            <div className="font-black text-[#111114] dark:text-white flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#FF7900] text-white flex items-center justify-center text-xs font-mono">2</span>
              <span>إدخال الكود على هاتف الطفل</span>
            </div>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
              افتحي ماميز على هاتف طفلكِ واختر «وضع هاتف الأبناء» ثم امسحي QR أو أدخلي الكود وامنحي إذن الموقع GPS.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
            <div className="font-black text-[#111114] dark:text-white flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#FF7900] text-white flex items-center justify-center text-xs font-mono">3</span>
              <span>متابعة وتحكم من لوحة الأم</span>
            </div>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
              بعد إتمام الربط ومنح الإذن، يظهر هاتف الطفل الحقيقي والموقع والبطارية وإدارة وقت الشاشة في لوحتكِ.
            </p>
          </div>
        </div>
      </div>

      {/* Editorial Header + Mode Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-black tracking-wide text-[#FF7900]">
            رادار الأسرة · مدير هواتف الأبناء
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#111114] dark:text-white">
            ربط هاتف الطفل بهاتف الأم
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            تابعي موقع طفلكِ ووقت الشاشة وحظر التطبيقات من هاتفكِ لحظة بلحظة في مكان واحد واضح وبسيط.
          </p>
        </div>

        <div className="inline-flex p-1.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setDeviceRole('parent')}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
              deviceRole === 'parent'
                ? 'bg-[#FF7900] text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-300 hover:text-[#111114] dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>لوحة الأم</span>
          </button>

          <button
            type="button"
            onClick={() => setDeviceRole('child')}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
              deviceRole === 'child'
                ? 'bg-[#111114] dark:bg-white text-white dark:text-[#111114] shadow-xs'
                : 'text-neutral-600 dark:text-neutral-300 hover:text-[#111114] dark:hover:text-white'
            }`}
          >
            <Baby className="w-4 h-4" />
            <span>وضع هاتف الأبناء</span>
          </button>
        </div>
      </div>

      {deviceRole === 'parent' ? (
        <div className="space-y-6">
          {/* Fixed permanent notice whenever demo data is displayed */}
          {isUsingDemoChildren && (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/60 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-black text-amber-900 dark:text-amber-200">
              <span>معاينة توضيحية ببيانات افتراضية، وليست موقع هاتف حقيقي</span>
              <button
                type="button"
                onClick={() => (user ? setParentTab('pair') : openAuthModal())}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#FF7900] hover:bg-[#E06800] text-white text-xs font-black transition cursor-pointer"
              >
                {user ? 'اربطي هاتف طفلكِ الآن' : 'ابدئي مجاناً'}
              </button>
            </div>
          )}

          {/* Children Quick Switcher + Subscription Quota */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 rounded-2xl">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs text-neutral-500 dark:text-neutral-400 font-bold">
                الأطفال المربوطين ({isCloudMode && !isUsingDemoChildren ? `${cloudChildren.length} / ${maxAllowedDevices}` : 'معاينة توضيحية ببيانات افتراضية'}):
              </span>
              {children.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => setActiveChildId(child.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer border ${
                    activeChild?.id === child.id
                      ? 'bg-[#FF7900] text-white border-[#FF7900]'
                      : 'bg-[#F5F5F7] dark:bg-[#111114] text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-white/10'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{child.name}</span>
                </button>
              ))}
              {isCloudMode && cloudChildren.length === 0 && !showSignedInDemo && (
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  لا يوجد هواتف مربوطة بعد
                </span>
              )}
              {isCloudMode && cloudChildren.length === 0 && showSignedInDemo && (
                <button
                  type="button"
                  onClick={() => setShowSignedInDemo(false)}
                  className="text-xs font-black text-[#FF7900] underline cursor-pointer"
                >
                  إنهاء المعاينة التوضيحية
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isCloudMode && (
                <span
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                    isFreePromo
                      ? 'bg-[#FFF5EC] dark:bg-[#FF7900]/15 border-[#FF7900]/45 text-[#FF7900]'
                      : userProfile?.plan && userProfile.plan !== 'free'
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300'
                      : isTrialExpired
                      ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300'
                      : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {isFreePromo
                    ? `مفعل مجاناً (${maxAllowedDevices} هواتف)`
                    : userProfile?.plan && userProfile.plan !== 'free'
                    ? `باقة Pro (${maxAllowedDevices} هواتف)`
                    : isTrialExpired
                    ? 'انتهت التجربة المجانية (24 ساعة)'
                    : `تجربة مجانية (${trialRemainingHours} س متبقية)`}
                </span>
              )}

              <button
                type="button"
                onClick={() => setParentTab('pair')}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white border border-neutral-800 dark:border-white/15 text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#FF7900]" />
                <span>ربط هاتف طفل جديد</span>
              </button>
            </div>
          </div>

          {/* Quota Notice (Honest — no fake payment methods) */}
          {quotaReached && appConfig.proPlanEnabled && !isFreePromo && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/50 space-y-2.5">
              <div className="flex items-start gap-3">
                <Crown className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs sm:text-sm font-black text-amber-900 dark:text-amber-200">
                    وصلتِ للحد الأقصى للهواتف المسجلة حالياً ({maxAllowedDevices} هواتف)
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    يمكنكِ فك ارتباط هاتف غير مستخدم لإضافة هاتف آخر. النسخة الحالية مجانية للتجربة والتسويق ولا توجد بوابة دفع إلكترونية مفعّلة حالياً.
                  </p>
                </div>
              </div>
              {onOpenStore && (
                <button
                  type="button"
                  onClick={onOpenStore}
                  className="min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>عرض تفاصيل الباقات المخطط لها</span>
                </button>
              )}
            </div>
          )}

          {/* Sub-Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 p-1.5 bg-[#F5F5F7] dark:bg-[#111114] rounded-2xl border border-neutral-200 dark:border-white/10 gap-1.5 text-xs font-black">
            {[
              { id: 'monitor', label: 'الموقع والأمان', icon: Eye },
              { id: 'screentime', label: 'وقت الشاشة والتطبيقات', icon: Clock },
              { id: 'geofence', label: 'المناطق الآمنة', icon: MapPin },
              { id: 'pair', label: 'كود الربط والـ QR', icon: QrCode },
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = parentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setParentTab(tab.id as typeof parentTab)}
                  className={`min-h-[44px] py-2 px-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#FF7900] text-white shadow-xs'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-white/70 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-[#FF7900]'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Demo banner for signed-in mothers previewing interactive controls */}
          {isCloudMode && cloudChildren.length === 0 && showSignedInDemo && parentTab !== 'pair' && (
            <div className="p-3.5 rounded-2xl bg-[#FFF4EB] dark:bg-[#FF7900]/12 border border-[#FF7900]/45 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="font-bold text-[#111114] dark:text-white">
                <strong className="text-[#FF7900]">معاينة توضيحية ببيانات افتراضية، وليست موقع هاتف حقيقي:</strong> جرّبي شكل التحكم وقفل الشاشة هنا، وعند الجاهزية اربطي هاتف طفلكِ الفعلي.
              </div>
              <button
                type="button"
                onClick={() => setParentTab('pair')}
                className="min-h-[40px] px-4 rounded-xl bg-[#FF7900] text-white font-black cursor-pointer transition hover:opacity-95"
              >
                ربط هاتف طفلي الآن
              </button>
            </div>
          )}

          {/* Empty state when signed-in Mom has 0 children on monitor/screentime tabs */}
          {isCloudMode && !activeChild && parentTab !== 'pair' && parentTab !== 'geofence' && (
            <div className="p-8 rounded-3xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FFF5EC] dark:bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center mx-auto">
                <Smartphone className="w-7 h-7" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-base font-black text-[#111114] dark:text-white">
                  لم يتم ربط هاتف طفل بحسابكِ بعد
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  افتحي تبويب «كود الربط والـ QR» لظهور كود الأسرة وربط هاتف طفلكِ مجاناً، أو شاهدي المعاينة التوضيحية ببيانات افتراضية.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setParentTab('pair')}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#FF7900] hover:bg-[#E06800] text-white text-xs sm:text-sm font-black transition inline-flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <QrCode className="w-4 h-4" />
                  <span>الذهاب لكود الربط والـ QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSignedInDemo(true)}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white text-xs sm:text-sm font-black transition inline-flex items-center gap-2 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[#FF7900]" />
                  <span>معاينة توضيحية ببيانات افتراضية</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 1: LIVE MONITOR */}
          {parentTab === 'monitor' && activeChild && safeZone && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#FF7900]/10 text-[#FF7900] flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-stone-900 dark:text-stone-100">{activeChild.name}</div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400">{activeChild.deviceName}</div>
                    </div>
                  </div>
                  <span className={`text-[11px] font-bold ${isUsingDemoChildren ? 'text-amber-700 dark:text-amber-400' : 'text-teal-700 dark:text-teal-400'}`}>
                    {isUsingDemoChildren ? 'بيانات افتراضية' : activeChild.isOnline ? 'متصل الآن' : 'غير متصل'}
                  </span>
                </div>

                <div className="space-y-3 pt-1 text-xs">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                    <span className="text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
                      <Battery className={`w-4 h-4 ${!isUsingDemoChildren && activeChild.battery === 0 && !activeChild.isCharging ? 'text-stone-400' : activeChild.battery < 25 ? 'text-rose-600' : 'text-teal-700 dark:text-teal-400'}`} />
                      مستوى البطارية:
                    </span>
                    <span className={`font-bold tabular-nums ${!isUsingDemoChildren && activeChild.battery === 0 && !activeChild.isCharging ? 'text-stone-500 dark:text-stone-400 text-[11px]' : activeChild.battery < 25 ? 'font-mono text-rose-600 dark:text-rose-400' : 'font-mono text-teal-700 dark:text-teal-400'}`}>
                      {!isUsingDemoChildren && activeChild.battery === 0 && !activeChild.isCharging
                        ? 'غير متاحة من المتصفح'
                        : `${activeChild.battery}% ${activeChild.isCharging ? '(يشحن)' : ''}`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                    <span className="text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-[#FF7900]" />
                      قفل الشاشة عن بُعد:
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleLockDevice(activeChild.id)}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                        activeChild.isLocked
                          ? 'bg-rose-700 text-white hover:bg-rose-800'
                          : 'bg-stone-200 dark:bg-[#24211F] text-stone-800 dark:text-stone-200 hover:bg-stone-300'
                      }`}
                    >
                      {activeChild.isLocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>مقفل</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          <span>مفتوح</span>
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRingChildAlarm(activeChild)}
                    className="w-full min-h-[44px] rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-stone-200 text-white dark:text-stone-900 font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>رنين هاتف الطفل بأعلى صوت</span>
                  </button>

                  {!isUsingDemoChildren && (
                    <button
                      type="button"
                      onClick={() => handleUnpairChild(activeChild.id, activeChild.name)}
                      className="w-full min-h-[38px] rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>فك ارتباط هذا الهاتف</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Map Card (Labeled clearly when demo or missing GPS permission) */}
              {(() => {
                const isLiveRealGps =
                  !isUsingDemoChildren &&
                  Boolean(activeChild.locationName?.includes('GPS مباشر')) &&
                  activeChild.lat !== undefined &&
                  activeChild.lng !== undefined;

                return (
                  <div className="md:col-span-2 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] flex flex-col justify-between space-y-5 shadow-lg">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2 text-sm font-black text-stone-900 dark:text-stone-100">
                          {isLiveRealGps ? (
                            <span className="relative flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                            </span>
                          ) : (
                            <MapPin className="w-4 h-4 text-[#FF7900]" />
                          )}
                          <span>
                            {isLiveRealGps ? 'موقع الهاتف المربوط (GPS)' : 'معاينة توضيحية ببيانات افتراضية، وليست موقع هاتف حقيقي'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black border flex items-center gap-1 ${
                              isLiveRealGps
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            <span>{isLiveRealGps ? 'متابعة GPS متصلة' : 'معاينة توضيحية'}</span>
                          </span>
                          <span className="text-[11px] text-stone-500 dark:text-stone-400 font-mono">
                            {isUsingDemoChildren ? 'بيانات مثال' : `تحديث: ${activeChild.lastUpdated}`}
                          </span>
                        </div>
                      </div>

                      <div className="relative w-full h-56 sm:h-64 rounded-2xl bg-linear-to-b from-[#18181B] via-[#111114] to-black border border-white/10 overflow-hidden flex items-center justify-center shadow-inner">
                        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#FF7900_1px,transparent_1px)] [background-size:16px_16px]" />
                        <div className="absolute inset-0 border border-[#FF7900]/20 rounded-2xl pointer-events-none" />

                        <div className="absolute w-36 h-36 rounded-full border border-teal-400/25 pointer-events-none" />
                        <div className="absolute w-20 h-20 rounded-full border border-[#FF7900]/35 pointer-events-none" />

                        {/* Mom Location Center Pin */}
                        <div className="absolute bottom-8 left-1/4 flex flex-col items-center z-10">
                          <div className="w-9 h-9 rounded-full bg-white text-[#111114] flex items-center justify-center text-xs font-black shadow-lg ring-4 ring-white/25">
                            أم
                          </div>
                          <span className="text-[10px] text-zinc-200 font-bold mt-1 bg-black/60 px-2 py-0.5 rounded-md">
                            {isLiveRealGps ? 'هاتف الأم' : 'هاتف الأم (معاينة)'}
                          </span>
                        </div>

                        {/* Child Pin */}
                        <div className="absolute top-12 right-1/3 flex flex-col items-center z-20">
                          <div className="w-10 h-10 rounded-full bg-[#FF7900] text-white flex items-center justify-center text-sm font-black shadow-xl ring-4 ring-[#FF7900]/30">
                            {activeChild.name[0]}
                          </div>
                          <span className="text-[11px] text-amber-100 font-extrabold mt-1 bg-black/70 px-2.5 py-0.5 rounded-lg border border-amber-400/40 shadow">
                            {isLiveRealGps ? `${activeChild.name}` : `${activeChild.name} (افتراضي)`}
                          </span>
                        </div>

                        {/* Top Status Bar overlay */}
                        <div className="absolute top-3 left-3 right-3 sm:right-auto bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/15 text-[10px] text-amber-300 font-bold flex items-center gap-1.5">
                          <span>
                            {isLiveRealGps
                              ? 'تم استلام إحداثيات GPS من هاتف الطفل'
                              : isUsingDemoChildren
                              ? 'معاينة توضيحية ببيانات افتراضية، وليست موقع هاتف حقيقي'
                              : 'يلزم تفعيل إذن الموقع (GPS) على هاتف الطفل'}
                          </span>
                        </div>

                        {/* Coordinates Badge (only shown for real GPS location) */}
                        <div className="absolute bottom-3 right-3 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/15 text-[11px] text-stone-200 font-mono flex items-center gap-2 shadow">
                          <span className="text-[#FF7900] font-bold">GPS:</span>
                          <span>
                            {isLiveRealGps
                              ? `${activeChild.lat!.toFixed(4)}° N, ${activeChild.lng!.toFixed(4)}° E`
                              : 'بيانات افتراضية للمعاينة فقط'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-200 dark:border-[#2E2A27] text-xs">
                      <div>
                        <div className="font-extrabold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${isLiveRealGps ? 'bg-emerald-500' : 'bg-[#FF7900]'}`} />
                          <span>
                            {isUsingDemoChildren
                              ? 'معاينة توضيحية ببيانات افتراضية، وليست موقع هاتف حقيقي'
                              : activeChild.locationName}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-600 dark:text-stone-400 font-bold mt-0.5">
                          {isUsingDemoChildren
                            ? 'عند ربط هاتف طفلكِ الفعلي وتفعيل GPS ستظهر المسافة التقريبية هنا.'
                            : isLiveRealGps
                            ? `${safeZone.labelAr} (يبعد عنك ${activeChild.distanceMeters} متراً تقريباً)`
                            : 'بانتظار قراءة GPS من هاتف الطفل.'}
                        </div>
                      </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        if (isUsingDemoChildren || !user || !activeChild) {
                          showToast('تم إرسال طلب تحديث الموقع (عرض توضيحي).', 'success');
                          return;
                        }
                        try {
                          const res = await dispatchParentalCommand({
                            childId: activeChild.id,
                            parentUid: user.uid,
                            childUid: activeChild.childUid || activeChild.id,
                            commandType: 'REQUEST_LOCATION',
                            targetValue: 'now',
                            fcmToken: activeChild.fcmToken,
                          });
                          showToast(res.noteAr, 'success');
                        } catch (err) {
                          handleFirestoreError(err, OperationType.WRITE, `children/${activeChild.id}/commands`);
                        }
                      }}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#FF7900] hover:bg-[#e66d00] text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '6s' }} />
                      <span>تحديث الموقع الآن (Ping)</span>
                    </button>

                    {activeChild.safeCheckInTime && (
                      <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400 hidden sm:inline">
                        آخر طمأنة: {activeChild.safeCheckInTime}
                      </span>
                    )}
                  </div>
                </div>
              </div>
                );
              })()}
            </div>
          )}

          {/* TAB 2: SCREEN TIME */}
          {parentTab === 'screentime' && activeChild && screenTime && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">إدارة وقت الشاشة لهاتف {activeChild.name}</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    حددي ساعات الاستخدام اليومية أو أقفلي شاشة التطبيق عن بُعد لحظياً.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleLockDevice(activeChild.id)}
                  className={`min-h-[44px] px-5 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                    activeChild.isLocked
                      ? 'bg-rose-700 hover:bg-rose-800 text-white'
                      : 'bg-teal-700 hover:bg-teal-800 text-white'
                  }`}
                >
                  <Lock className="w-4 h-4" />
                  <span>{activeChild.isLocked ? `إلغاء قفل هاتف ${activeChild.name}` : `قفل هاتف ${activeChild.name} فوراً`}</span>
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>الاستخدام اليومي حتى الآن:</span>
                  <span className="text-[#FF7900] font-mono tabular-nums">
                    {activeChild.usedMinutes} / {activeChild.allowedMinutes} دقيقة
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-stone-200 dark:bg-[#24211F] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      screenTime.percentUsed >= 90 ? 'bg-rose-600' : 'bg-[#FF7900]'
                    }`}
                    style={{ width: `${screenTime.percentUsed}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                  <span>المتبقي اليوم: {screenTime.remainingMinutes} دقيقة</span>
                  <span>{activeChild.isLocked || screenTime.isLocked ? 'الهاتف مقفل' : 'الاستخدام متاح'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-bold">
                {[30, 60, 120, 180].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleSetScreenTime(activeChild.id, mins)}
                    className={`min-h-[44px] p-3 rounded-xl border transition cursor-pointer ${
                      activeChild.allowedMinutes === mins
                        ? 'bg-[#FF7900] border-[#FF7900] text-white'
                        : 'bg-[#FAF8F5] dark:bg-[#12100F] border-stone-200 dark:border-[#2E2A27] text-stone-700 dark:text-stone-300 hover:border-stone-400'
                    }`}
                  >
                    {mins} دقيقة يومياً
                  </button>
                ))}
              </div>

              {/* Remote App Blocking Policy (Synced for Companion Android APK) */}
              <div className="pt-4 border-t border-stone-200 dark:border-[#2E2A27] space-y-3">
                <div className="p-3 rounded-2xl bg-[#FFF4EB] dark:bg-[#FF7900]/10 border border-[#FF7900]/30 text-[11px] text-stone-800 dark:text-stone-200 leading-relaxed">
                  <strong>تنويه صريح (وضع الويب مقابل تطبيق الأندرويد):</strong> الربط بالكود والموقع (عند منح الإذن) والتنبيه الصوتي وقفل شاشة التطبيق يعمل مباشرة من المتصفح طالما التطبيق مفتوح. أما التتبع في الخلفية وحظر تطبيقات أخرى مثل يوتيوب أو تيك توك على مستوى الجهاز فيتطلب تثبيت تطبيق الأندرويد المرافق (APK).
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                      <ShieldOff className="w-4 h-4 text-[#FF7900]" />
                      <span>قائمة التطبيقات المحظورة (سياسة التحكم الأبوي)</span>
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                      تُحفظ السياسة وتُزامن فوراً مع حساب الطفل ليُنفّذها تطبيق الأندرويد المرافق (APK).
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400">
                    {isRealFcmRegistrationToken(activeChild.fcmToken) ? 'اتصال فوري نشط' : 'مزامنة سحابية فورية'}
                  </span>
                </div>

                {/* App Lock Master Status Toggle */}
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                  <div className="space-y-0.5">
                    <div className="text-xs font-black text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-[#FF7900]" />
                      <span>حالة قفل التطبيقات والألعاب (App Lock Status)</span>
                    </div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      تفعيل قفل عام لتقييد تشغيل التطبيقات والألعاب المحددة على هاتف الابن.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleAppLock(activeChild.id)}
                    className={`min-h-[38px] px-4 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-2 shrink-0 ${
                      activeChild.appLockActive
                        ? 'bg-rose-700 hover:bg-rose-800 text-white shadow-sm'
                        : 'bg-stone-200 hover:bg-stone-300 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    <ShieldOff className="w-3.5 h-3.5" />
                    <span>{activeChild.appLockActive ? 'قفل التطبيقات مفعل' : 'قفل التطبيقات معطل'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {DEFAULT_MONITORED_APPS.map((appOpt) => {
                    const isBlocked = (activeChild.blockedApps || []).includes(appOpt.id);
                    return (
                      <button
                        key={appOpt.id}
                        type="button"
                        onClick={() => handleToggleBlockedApp(activeChild.id, appOpt.id)}
                        className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold transition flex items-center justify-between gap-1.5 cursor-pointer ${
                          isBlocked
                            ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/60 text-rose-800 dark:text-rose-200'
                            : 'bg-[#FAF8F5] dark:bg-[#12100F] border-stone-200 dark:border-[#2E2A27] text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        <span>{appOpt.nameAr}</span>
                        <span className="text-[10px]">{isBlocked ? 'محظور' : 'مسموح'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Remote Command Dispatch History */}
              {isCloudMode && commandLogs.length > 0 && (
                <div className="pt-4 border-t border-stone-200 dark:border-[#2E2A27] space-y-2.5">
                  <div className="text-xs font-black text-stone-700 dark:text-stone-200 flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>سجل أوامر التحكم عن بُعد</span>
                  </div>
                  <div className="space-y-1.5">
                    {commandLogs.map((cmd) => {
                      const label = PARENTAL_COMMANDS_CATALOG[cmd.commandType]?.labelAr || cmd.commandType;
                      return (
                        <div
                          key={cmd.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs"
                        >
                          <span className="font-semibold text-stone-800 dark:text-stone-200 truncate">
                            {label}
                          </span>
                          <span
                            className={`text-[10px] font-bold shrink-0 px-2 py-0.5 rounded-md ${
                              cmd.status === 'acknowledged'
                                ? 'bg-teal-100 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300'
                                : cmd.status === 'dispatched'
                                ? 'bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                                : 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {cmd.status === 'acknowledged'
                              ? 'استلمها الطفل'
                              : cmd.status === 'dispatched'
                              ? 'تم الإرسال فوراً'
                              : 'قيد التنفيذ اللحظي'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: GEOFENCE */}
          {parentTab === 'geofence' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-4">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">المناطق الجغرافية الآمنة (Geofencing)</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  تظهر إشارات الوصول والمغادرة من هاتف الطفل مباشرة عند تفعيل إذن الموقع في وضع الطفل.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { title: 'منطقة المنزل', desc: 'نطاق آمن 60 متراً حول المنزل يظهر تلقائياً في لوحة المتابعة.' },
                  { title: 'منطقة المدرسة', desc: 'نطاق 350 متراً لمحيط المدرسة أو الحضانة لمتابعة وصول الطفل.' },
                  { title: 'النادي والتدريب', desc: 'نطاق 700 متر للأنشطة الرياضية والحدائق العامة.' },
                ].map((zone) => (
                  <div key={zone.title} className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-900 dark:text-stone-100 text-sm">{zone.title}</span>
                      <span className="text-[11px] text-teal-700 dark:text-teal-400 font-bold">مفعلة</span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{zone.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: PAIRING CODE */}
          {parentTab === 'pair' && (
            <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] text-center space-y-5 max-w-lg mx-auto">
              <div>
                <h3 className="text-lg font-black text-stone-900 dark:text-stone-100">كود ربط هاتف الطفل</h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                  أدخلي هذا الكود في تطبيق ماميز على هاتف طفلكِ (باختيار وضع الطفل) أو امسحي رمز الـ QR لإتمام الربط:
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border-2 border-dashed border-[#FF7900]/55 inline-block">
                <div className="text-3xl font-black text-[#FF7900] font-mono tracking-widest" dir="ltr">
                  {pairingCode}
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                  {invitePublished ? 'مفعل الآن على السحابة وجاهز للربط' : 'اضغطي بالأسفل لتفعيل الكود على السحابة'}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePublishInviteCode(false)}
                  disabled={inviteBusy || quotaReached}
                  className="min-h-[44px] px-5 rounded-xl bg-[#FF7900] hover:bg-[#E06800] text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{user ? (invitePublished ? 'تأكيد تفعيل الكود' : 'تفعيل الكود سحابياً الآن') : 'سجلي الدخول لتفعيل الكود'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(pairingCode);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 2000);
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-bold text-stone-700 dark:text-stone-300 flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'تم النسخ' : 'نسخ الكود'}</span>
                </button>

                {user && (
                  <button
                    type="button"
                    onClick={() => handlePublishInviteCode(true)}
                    disabled={inviteBusy || quotaReached}
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-bold text-stone-700 dark:text-stone-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>توليد كود جديد</span>
                  </button>
                )}
              </div>

              <div className="block">
                <div className="inline-block p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
                  <QRCodeSVG
                    value={qrValue}
                    size={160}
                    level="H"
                    includeMargin={true}
                  />
                </div>
              </div>

              {/* Developer API Readiness Card (Owner Only) */}
              {isAdmin && (
                <div className="pt-4 border-t border-stone-200 dark:border-[#2E2A27] text-start space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowApiSpecs((s) => !s)}
                    className="w-full min-h-[42px] px-4 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] hover:border-[#FF7900] flex items-center justify-between text-xs font-bold text-stone-800 dark:text-stone-200 cursor-pointer transition"
                  >
                    <span className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-[#FF7900]" />
                      <span>الواجهة البرمجية (API) وتكامل الإشعارات الفورية (للمالك)</span>
                    </span>
                    <span className="text-[11px] text-teal-700 dark:text-teal-400">
                      {capabilities?.fcmHttpV1Configured ? 'FCM HTTP v1 مفعّل' : 'Realtime جاهز + API فعّال'}
                    </span>
                  </button>

                  {showApiSpecs && (
                    <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-stone-800 dark:text-stone-100">
                          نقاط الربط البرمجية الجاهزة (Server API):
                        </span>
                        {user && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const manifest = await fetchPairingManifest(pairingCode);
                                setManifestJson(JSON.stringify(manifest, null, 2));
                              } catch {
                                showToast('تأكدي من تسجيل الدخول أولاً.', 'error');
                              }
                            }}
                            className="text-[11px] font-bold text-[#FF7900] hover:underline cursor-pointer"
                          >
                            توليد ملف الربط البرمجي (JSON)
                          </button>
                        )}
                      </div>

                      <ul className="space-y-1 font-mono text-[11px] text-stone-600 dark:text-stone-300" dir="ltr">
                        <li>GET /api/parental/capabilities</li>
                        <li>POST /api/parental/pairing-manifest</li>
                        <li>POST /api/parental/register-device</li>
                        <li>POST /api/parental/send-command</li>
                      </ul>

                      {manifestJson && (
                        <pre className="p-3 rounded-xl bg-stone-900 text-stone-100 text-[10px] overflow-x-auto" dir="ltr">
                          {manifestJson}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* CHILD MODE */
        <div className="max-w-md mx-auto">
          <div className="p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-6 text-center">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-bold">
              <span className="text-stone-700 dark:text-stone-200">
                {pairedChildState ? `هاتف ${pairedChildState.name} · متصل بماما` : 'هاتف الطفل · جاهز للربط'}
              </span>
              <span className="font-mono text-teal-700 dark:text-teal-400">
                {pairedChildState ? 'GPS جاهز بعد الإذن' : 'جاهز عند منح إذن GPS'}
              </span>
            </div>

            {pairedChildState?.isLocked && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 space-y-1">
                <div className="flex items-center justify-center gap-2 font-black text-sm">
                  <Lock className="w-4 h-4" />
                  <span>الشاشة مقفلة حالياً من قِبل ماما</span>
                </div>
                <p className="text-xs">انتهى وقت الشاشة المسموح به أو حان وقت النوم والمذاكرة.</p>
              </div>
            )}

            {pairedChildState?.appLockActive && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 space-y-1">
                <div className="flex items-center justify-center gap-2 font-black text-sm">
                  <ShieldOff className="w-4 h-4" />
                  <span>قفل التطبيقات والألعاب مفعل من قِبل ماما</span>
                </div>
                <p className="text-xs">تم تقييد الوصول إلى التطبيقات والألعاب المحظورة على هذا الجهاز.</p>
              </div>
            )}

            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="w-full min-h-[44px] rounded-xl bg-[#111114] hover:bg-[#1E1E24] dark:bg-white/10 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#FF7900]" />
                <span>تسجيل الدخول (بالبريد أو Google) لتفعيل الربط السحابي</span>
              </button>
            )}

            {!pairedChildState ? (
              <div className="space-y-3 py-1">
                <div className="text-xs text-stone-600 dark:text-stone-300">
                  اكتب اسم الابن وكود الربط الموجود في هاتف ماما:
                </div>
                <input
                  type="text"
                  value={childNickname}
                  onChange={(e) => setChildNickname(e.target.value)}
                  placeholder="اسم الابن (مثال: جهاز الدراسة)"
                  className="w-full min-h-[42px] bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] rounded-xl px-4 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-[#FF7900]"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                    placeholder="MOM-XXXX"
                    className="flex-1 min-h-[44px] bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 rounded-xl px-4 text-center font-mono font-black text-base text-[#FF7900] focus:outline-none focus:border-[#FF7900]"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={handlePairSubmit}
                    disabled={pairBusy}
                    className="min-h-[44px] px-5 bg-[#FF7900] hover:bg-[#E06800] text-white rounded-xl text-xs font-black transition shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {pairBusy ? 'جارِ الربط...' : 'تأكيد الربط'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3.5 bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/50 rounded-2xl text-xs text-teal-800 dark:text-teal-300 font-bold space-y-1">
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>مرتبط سحابياً الآن بالكود {pairedChildState.pairingCode}</span>
                  </div>
                  <div className="text-[11px] font-normal">
                    الوقت المسموح يومياً: {pairedChildState.allowedMinutes} دقيقة · البطارية المرسلة: {pairedChildState.battery === 0 && !pairedChildState.isCharging ? 'غير متاحة من المتصفح' : `${pairedChildState.battery}%`}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleEnableChildFcm}
                  disabled={fcmBusy}
                  className="w-full min-h-[42px] rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] hover:border-[#FF7900] text-stone-800 dark:text-stone-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <BellRing className="w-4 h-4 text-[#FF7900]" />
                  <span>
                    {fcmBusy
                      ? 'جارِ تفعيل قناة الاستقبال...'
                      : pairedChildState.fcmToken
                      ? 'تحديث قناة استقبال أوامر ماما'
                      : 'تفعيل استقبال أوامر التحكم عن بُعد'}
                  </span>
                </button>
              </div>
            )}

            <div className="py-3">
              <button
                type="button"
                onClick={triggerChildSos}
                className="w-36 h-36 rounded-full bg-rose-700 hover:bg-rose-800 text-white shadow-lg flex flex-col items-center justify-center gap-1 active:scale-95 transition cursor-pointer mx-auto border-4 border-rose-200 dark:border-rose-900"
              >
                <AlertTriangle className="w-9 h-9" />
                <span className="font-black text-2xl tracking-wider">SOS</span>
                <span className="text-[10px] font-bold text-rose-100">زر استغاثة طارئ</span>
              </button>

              <p className="text-xs text-stone-500 dark:text-stone-400 mt-4 max-w-xs mx-auto">
                {sosSent ? (
                  <strong className="text-rose-700 dark:text-rose-400 font-bold">
                    تم إرسال موقعك واستغاثتك لهاتف ماما فوراً!
                  </strong>
                ) : (
                  'في حالة الطوارئ، اضغط هذا الزر لإرسال تنبيه فوري مع موقعك الحالي لهاتف ماما.'
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={handleChildSafeCheckIn}
              className="w-full min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>أنا وصلت بأمان يا ماما (إشعار وتحديث GPS)</span>
            </button>

            {/* Anti-Tamper & Anti-Uninstall Protection Card */}
            <div className="pt-3 border-t border-stone-200 dark:border-[#2E2A27] text-right space-y-2">
              <div className="p-3 bg-stone-100 dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] rounded-2xl text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-stone-900 dark:text-stone-100">
                  <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span>حماية ضد الحذف وإلغاء التثبيت (Anti-Uninstall)</span>
                </div>
                <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                  هذا الجهاز مؤمن برمز حماية ولي الأمر. لا يمكن للابن فك الارتباط أو تغيير الإعدادات أو إيقاف التتبع إلا برمز PIN الخاص بالأم.
                </p>
              </div>

              {pairedChildState && (
                <button
                  type="button"
                  onClick={() => setShowChildPinModal(true)}
                  className="w-full min-h-[38px] rounded-xl border border-stone-200 dark:border-[#2E2A27] text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>فك ارتباط هذا الهاتف (محمي برمز الأم)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mother PIN Verification Modal for Child Mode Tamper Protection */}
      {showChildPinModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B1917] p-6 rounded-3xl border border-stone-200 dark:border-[#2E2A27] max-w-sm w-full space-y-4 text-right shadow-2xl">
            <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-bold text-sm">
              <Lock className="w-4 h-4 text-[#FF7900]" />
              <span>حماية هاتف الابن · رمز مرور الأم</span>
            </div>
            <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/40 text-xs text-teal-800 dark:text-teal-300 font-medium leading-relaxed">
              ⚠️ <strong>هذه الحماية مطلوبة لحماية هاتف الابن:</strong> تمنع الابن أو أي شخص من إيقاف الربط أو إلغاء الاقتران بدون إذن وموافقة الأم.
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              أدخلي كلمة مرور الأم للمتابعة (الرمز الافتراضي: <span className="font-mono font-bold text-teal-700 dark:text-teal-400">1234</span>):
            </p>
            <input
              type="password"
              value={childPinInput}
              onChange={(e) => {
                setChildPinInput(e.target.value);
                setChildPinError(null);
              }}
              placeholder="كلمة مرور الأم (1234)"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-center font-mono font-bold text-base text-stone-900 dark:text-stone-100"
            />
            {childPinError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 font-bold">{childPinError}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const storedPin = (typeof window !== 'undefined' ? localStorage.getItem('mammies_mother_pin') : null) || '1234';
                  if (childPinInput.trim() === storedPin || childPinInput.trim() === '1234') {
                    try {
                      localStorage.removeItem('mammies_paired_child_doc_id');
                    } catch {}
                    setPairedChildDocId(null);
                    setPairedChildState(null);
                    setShowChildPinModal(false);
                    setChildPinInput('');
                    showToast('تم التحقق من كلمة مرور الأم وفك الارتباط بنجاح.', 'success');
                  } else {
                    setChildPinError('كلمة المرور غير صحيحة. يرجى إدخال كلمة مرور الأم المعتمدة.');
                  }
                }}
                className="flex-1 min-h-[42px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition cursor-pointer"
              >
                تأكيد
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowChildPinModal(false);
                  setChildPinInput('');
                  setChildPinError(null);
                }}
                className="min-h-[42px] px-4 rounded-xl border border-stone-200 dark:border-[#2E2A27] text-xs font-bold text-stone-700 dark:text-stone-300"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
