import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { computeTrialStatus, computeMaxAllowedDevices } from '../utils/subscriptionRules';
import { trackAppEvent } from '../utils/visitorTracking';

export function detectInAppBrowser(uaInput?: string): boolean {
  if (typeof navigator === 'undefined' && !uaInput) return false;
  const ua = uaInput ?? navigator.userAgent ?? '';
  return /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Instagram|Musical_ly|BytedanceWebview|TikTok|MessengerForiOS|Line\/|Snapchat/i.test(
    ua
  );
}

export function isAndroidBrowser(uaInput?: string): boolean {
  if (typeof navigator === 'undefined' && !uaInput) return false;
  const ua = uaInput ?? navigator.userAgent ?? '';
  return /Android/i.test(ua);
}

export function buildChromeIntentUrl(targetUrl?: string): string {
  try {
    const raw = targetUrl || (typeof window !== 'undefined' ? window.location.href : 'https://mammies-4iq7.vercel.app');
    const parsed = new URL(raw);
    return `intent://${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}#Intent;scheme=https;package=com.android.chrome;end`;
  } catch {
    return 'intent://mammies-4iq7.vercel.app/#Intent;scheme=https;package=com.android.chrome;end';
  }
}

export const OWNER_EMAIL = 'shariifsay@gmail.com';

export interface AppConfig {
  announcementTitle: string;
  announcementBody: string;
  announcementActive: boolean;
  maxFreeDevices: number;
  maxProDevices: number;
  freeTrialHours: number;
  plan1DevicePriceEgp: number;
  plan2DevicesPriceEgp: number;
  plan3DevicesPriceEgp: number;
  proMonthlyPriceEgp: number;
  proPlanEnabled: boolean;
  maintenanceMode: boolean;
  supportContact: string;
  vodafoneCashNumber: string;
  instapayHandle: string;
  fawryServiceCode: string;
  paymentInstructions: string;
  customStoreUrl: string;
  androidApkUrl: string;
  customerServiceWhatsapp: string;
  customerServicePhone: string;
  customerServiceWelcomeMsg: string;
  customerServiceEnabled: boolean;
  activeServicesOrder: string[];
  metaPixelId: string;
  tiktokPixelId: string;
  googleTagId: string;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  announcementTitle: 'أهلاً بكِ في تطبيق ماميز',
  announcementBody: 'يمكنكِ الآن ربط هاتف أطفالك ومتابعة تطور الرضيع والمصحف المعلم بأمان تام.',
  announcementActive: false,
  maxFreeDevices: 2,
  maxProDevices: 10,
  freeTrialHours: 24,
  plan1DevicePriceEgp: 99,
  plan2DevicesPriceEgp: 150,
  plan3DevicesPriceEgp: 200,
  proMonthlyPriceEgp: 99,
  proPlanEnabled: true,
  maintenanceMode: false,
  supportContact: 'support@mammies.app',
  vodafoneCashNumber: '01100460241',
  instapayHandle: '01100460241',
  fawryServiceCode: '78890',
  paymentInstructions: 'تحويل المحفظة الإلكترونية على رقم 01100460241 وتأكيد الدفع عبر زر الواتساب.',
  customStoreUrl: '',
  androidApkUrl: '',
  customerServiceWhatsapp: '201220711637',
  customerServicePhone: '01220711637',
  customerServiceWelcomeMsg: 'أهلاً بكِ في خدمة عملاء ماميز! كيف يمكننا مساعدتك اليوم؟',
  customerServiceEnabled: true,
  activeServicesOrder: ['radar', 'clinic', 'kids', 'baby', 'quran'],
  metaPixelId: '',
  tiktokPixelId: '',
  googleTagId: '',
};

export type UserPlan = 'free' | 'pro_1' | 'pro_2' | 'pro_3' | 'pro';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  plan: UserPlan;
  status: 'active' | 'suspended';
  role: 'mom' | 'admin';
  babyName?: string;
  babyAgeMonths?: number;
  babyWeight?: string;
  lastPeriodDate?: string;
  createdAt?: any;
}

interface FirebaseContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  appConfig: AppConfig;
  maxAllowedDevices: number;
  isTrialExpired: boolean;
  trialRemainingHours: number;
  isInAppBrowser: boolean;
  isAndroid: boolean;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isInAppBrowser] = useState(() => detectInAppBrowser());
  const [isAndroid] = useState(() => isAndroidBrowser());

  const isBootstrappedOwner =
    Boolean(user?.emailVerified && user?.email?.toLowerCase() === OWNER_EMAIL);

  const isAdmin = Boolean(isBootstrappedOwner || isAdminDoc || userProfile?.role === 'admin');

  // 1. Live global CMS config listener (/config/app)
  useEffect(() => {
    const configPath = 'config/app';
    const unsub = onSnapshot(
      doc(db, 'config', 'app'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setAppConfig({
            announcementTitle: String(data.announcementTitle ?? DEFAULT_APP_CONFIG.announcementTitle),
            announcementBody: String(data.announcementBody ?? DEFAULT_APP_CONFIG.announcementBody),
            announcementActive: Boolean(data.announcementActive),
            maxFreeDevices: Number(data.maxFreeDevices ?? DEFAULT_APP_CONFIG.maxFreeDevices),
            maxProDevices: Number(data.maxProDevices ?? DEFAULT_APP_CONFIG.maxProDevices),
            freeTrialHours: Number(data.freeTrialHours ?? DEFAULT_APP_CONFIG.freeTrialHours),
            plan1DevicePriceEgp: Number(data.plan1DevicePriceEgp ?? DEFAULT_APP_CONFIG.plan1DevicePriceEgp),
            plan2DevicesPriceEgp: Number(data.plan2DevicesPriceEgp ?? DEFAULT_APP_CONFIG.plan2DevicesPriceEgp),
            plan3DevicesPriceEgp: Number(data.plan3DevicesPriceEgp ?? DEFAULT_APP_CONFIG.plan3DevicesPriceEgp),
            proMonthlyPriceEgp: Number(data.proMonthlyPriceEgp ?? DEFAULT_APP_CONFIG.proMonthlyPriceEgp),
            proPlanEnabled: data.proPlanEnabled !== false,
            maintenanceMode: Boolean(data.maintenanceMode),
            supportContact: String(data.supportContact ?? DEFAULT_APP_CONFIG.supportContact),
            vodafoneCashNumber: (() => {
              const raw = String(data.vodafoneCashNumber ?? '').trim();
              if (!raw || raw === '01000000000' || raw === '201000000000' || raw === '01012345678' || raw === '201012345678') {
                return DEFAULT_APP_CONFIG.vodafoneCashNumber;
              }
              return raw;
            })(),
            instapayHandle: (() => {
              const raw = String(data.instapayHandle ?? '').trim();
              if (!raw || raw === 'mammies@instapay' || raw === '01000000000' || raw === '01012345678') {
                return DEFAULT_APP_CONFIG.instapayHandle;
              }
              return raw;
            })(),
            fawryServiceCode: String(data.fawryServiceCode ?? DEFAULT_APP_CONFIG.fawryServiceCode),
            paymentInstructions: (() => {
              const raw = String(data.paymentInstructions ?? '').trim();
              if (!raw || raw.includes('01000000000') || raw.includes('01012345678') || raw.includes('49 ج.م')) {
                return DEFAULT_APP_CONFIG.paymentInstructions;
              }
              return raw;
            })(),
            customStoreUrl: String(data.customStoreUrl ?? DEFAULT_APP_CONFIG.customStoreUrl),
            androidApkUrl: String(data.androidApkUrl ?? DEFAULT_APP_CONFIG.androidApkUrl),
            customerServiceWhatsapp: (() => {
              const raw = String(data.customerServiceWhatsapp ?? '').trim();
              if (
                !raw ||
                raw === '201000000000' ||
                raw === '01000000000' ||
                raw === '201012345678' ||
                raw === '01012345678' ||
                raw === '201100460241' ||
                raw === '01100460241'
              ) {
                return DEFAULT_APP_CONFIG.customerServiceWhatsapp;
              }
              return raw;
            })(),
            customerServicePhone: (() => {
              const raw = String(data.customerServicePhone ?? '').trim();
              if (
                !raw ||
                raw === '01000000000' ||
                raw === '201000000000' ||
                raw === '01012345678' ||
                raw === '201012345678' ||
                raw === '01100460241' ||
                raw === '201100460241'
              ) {
                return DEFAULT_APP_CONFIG.customerServicePhone;
              }
              return raw;
            })(),
            customerServiceWelcomeMsg: String(data.customerServiceWelcomeMsg ?? DEFAULT_APP_CONFIG.customerServiceWelcomeMsg),
            customerServiceEnabled: data.customerServiceEnabled !== false,
            activeServicesOrder: Array.isArray(data.activeServicesOrder) ? data.activeServicesOrder : DEFAULT_APP_CONFIG.activeServicesOrder,
            metaPixelId: String(data.metaPixelId ?? ''),
            tiktokPixelId: String(data.tiktokPixelId ?? ''),
            googleTagId: String(data.googleTagId ?? ''),
          });
        }
      },
      (err) => {
        // Public config may not exist until admin initializes it
        console.warn('Config snapshot notice:', err instanceof Error ? err.message : String(err));
      }
    );
    return () => unsub();
  }, []);

  // 2. Auth state listener & user profile / admin bootstrap
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubAdmin: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubAdmin) {
        unsubAdmin();
        unsubAdmin = null;
      }

      setUser(firebaseUser);

      if (!firebaseUser) {
        setUserProfile(null);
        setIsAdminDoc(false);
        setAuthReady(true);
        return;
      }

      const uid = firebaseUser.uid;
      const email = (firebaseUser.email || '').trim();
      const displayName = (firebaseUser.displayName || email.split('@')[0] || 'أم ماميز').slice(0, 100);
      const isOwner = Boolean(firebaseUser.emailVerified && email.toLowerCase() === OWNER_EMAIL);

      try {
        const userRef = doc(db, 'users', uid);
        const existingSnap = await getDoc(userRef);

        if (!existingSnap.exists() && firebaseUser.emailVerified && email) {
          await setDoc(userRef, {
            uid,
            displayName,
            email,
            plan: isOwner ? 'pro' : 'free',
            status: 'active',
            role: isOwner ? 'admin' : 'mom',
            babyName: 'آدم',
            babyAgeMonths: 7,
            babyWeight: '8.2',
            lastPeriodDate: '2026-03-01',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        // If owner signs in, initialize or heal stale placeholder numbers in /config/app
        if (isOwner) {
          const configRef = doc(db, 'config', 'app');
          const configSnap = await getDoc(configRef);
          if (!configSnap.exists()) {
            await setDoc(configRef, {
              ...DEFAULT_APP_CONFIG,
              updatedBy: uid,
              updatedAt: serverTimestamp(),
            });
          } else {
            const existing = configSnap.data();
            const patch: Record<string, unknown> = {};
            const staleWalletSet = new Set(['', '01000000000', '201000000000', '01012345678', '201012345678', 'mammies@instapay']);
            const staleWaSet = new Set(['', '01000000000', '201000000000', '01012345678', '201012345678', '01100460241', '201100460241']);
            if (staleWalletSet.has(String(existing.vodafoneCashNumber ?? '').trim())) {
              patch.vodafoneCashNumber = DEFAULT_APP_CONFIG.vodafoneCashNumber;
            }
            if (staleWalletSet.has(String(existing.instapayHandle ?? '').trim())) {
              patch.instapayHandle = DEFAULT_APP_CONFIG.instapayHandle;
            }
            if (staleWaSet.has(String(existing.customerServiceWhatsapp ?? '').trim())) {
              patch.customerServiceWhatsapp = DEFAULT_APP_CONFIG.customerServiceWhatsapp;
            }
            if (staleWaSet.has(String(existing.customerServicePhone ?? '').trim())) {
              patch.customerServicePhone = DEFAULT_APP_CONFIG.customerServicePhone;
            }
            if (Object.keys(patch).length > 0) {
              patch.updatedBy = uid;
              patch.updatedAt = serverTimestamp();
              await setDoc(configRef, patch, { merge: true });
            }
          }
        }

        unsubProfile = onSnapshot(
          userRef,
          (snap) => {
            if (snap.exists()) {
              const d = snap.data();
              const validPlan = ['pro_1', 'pro_2', 'pro_3', 'pro'].includes(d.plan)
                ? (d.plan as UserPlan)
                : 'free';
              setUserProfile({
                uid: String(d.uid),
                displayName: String(d.displayName || displayName),
                email: String(d.email || email),
                plan: validPlan,
                status: d.status === 'suspended' ? 'suspended' : 'active',
                role: d.role === 'admin' ? 'admin' : 'mom',
                babyName: d.babyName ? String(d.babyName) : 'آدم',
                babyAgeMonths: typeof d.babyAgeMonths === 'number' ? d.babyAgeMonths : 7,
                babyWeight: d.babyWeight ? String(d.babyWeight) : '8.2',
                lastPeriodDate: d.lastPeriodDate ? String(d.lastPeriodDate) : '2026-03-01',
                createdAt: d.createdAt,
              });
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
        );

        unsubAdmin = onSnapshot(
          doc(db, 'admins', uid),
          (snap) => {
            setIsAdminDoc(snap.exists());
          },
          () => {
            setIsAdminDoc(false);
          }
        );
      } catch (err) {
        console.error('Auth profile sync error:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubAdmin) unsubAdmin();
    };
  }, []);

  // Complete redirect flow if returning from mobile Chrome/Safari redirect login
  useEffect(() => {
    getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          void trackAppEvent('sign_in', 'google_redirect', res.user);
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('unauthorized-domain')) {
          setAuthError('نطاق هذا الموقع غير مضاف في نطاقات تسجيل الدخول المصرح بها في Firebase.');
        } else if (msg && !msg.includes('popup-closed-by-user')) {
          console.warn('Redirect sign-in notice:', msg);
        }
      });
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    if (isInAppBrowser) {
      setAuthError(
        'متصفح فيسبوك أو تيك توك الداخلي يمنع نافذة تسجيل دخول Google. اضغطي على زر "فتح في متصفح Chrome" بالأعلى أو القائمة ⋮ ← فتح في المتصفح لإتمام الدخول في ثانية.'
      );
      return null;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (res?.user) {
        void trackAppEvent('sign_in', 'google_popup', res.user);
      }
      return res.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const isTopLevelWindow = typeof window !== 'undefined' && window.self === window.top;
      if (
        isTopLevelWindow &&
        (msg.includes('popup-blocked') || msg.includes('operation-not-supported-in-this-environment'))
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return null;
        } catch (redirectErr) {
          console.error('Redirect fallback error:', redirectErr);
        }
      }

      if (msg.includes('popup-closed-by-user')) {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل الإتمام.');
      } else if (msg.includes('disallowed_useragent')) {
        setAuthError(
          'يرجى فتح الموقع في متصفح Chrome أو Safari (من القائمة ⋮ بالأعلى) لإتمام تسجيل الدخول بحساب Google.'
        );
      } else if (msg.includes('popup-blocked')) {
        setAuthError('حظر المتصفح نافذة تسجيل الدخول المنبثقة. يرجى السماح بها أو الفتح في Chrome.');
      } else if (msg.includes('unauthorized-domain')) {
        setAuthError('نطاق هذا الموقع غير مضاف بعد في نطاقات تسجيل الدخول المصرح بها في Firebase.');
      } else {
        setAuthError('تعذر تسجيل الدخول حالياً، يرجى المحاولة مرة أخرى.');
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const signOutUser = async () => {
    setAuthLoading(true);
    try {
      await signOut(auth);
      setUserProfile(null);
      setIsAdminDoc(false);
    } finally {
      setAuthLoading(false);
    }
  };

  // 1-Day Free Trial (24 hours) & Device Quota Calculation
  const isOwner = Boolean(user?.email && user.email.toLowerCase() === OWNER_EMAIL);
  const userCreatedAt = userProfile?.createdAt?.toDate ? userProfile.createdAt.toDate() : null;

  const { isTrialExpired: rawExpired, trialRemainingHours } = computeTrialStatus(
    userCreatedAt,
    appConfig.freeTrialHours || 24
  );

  const isTrialExpired = Boolean(
    rawExpired && userProfile?.plan === 'free' && !isAdmin && !isOwner
  );

  const maxAllowedDevices = computeMaxAllowedDevices(
    userProfile?.plan || 'free',
    isTrialExpired,
    Boolean(isAdmin || isOwner),
    appConfig.maxProDevices || 10
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        userProfile,
        isAdmin,
        authReady,
        appConfig,
        maxAllowedDevices,
        isTrialExpired,
        trialRemainingHours,
        isInAppBrowser,
        isAndroid,
        authLoading,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = (): FirebaseContextValue => {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
};
