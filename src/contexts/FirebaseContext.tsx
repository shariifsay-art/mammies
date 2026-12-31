import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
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
  freeLaunchPromoEnabled: boolean;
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
  announcementBody: 'النسخة الحالية مجانية للتجربة والتسويق — يمكنكِ ربط هاتف أطفالك ومتابعة تطور الرضيع وأجندة الأسرة.',
  announcementActive: false,
  maxFreeDevices: 2,
  maxProDevices: 10,
  freeTrialHours: 24,
  plan1DevicePriceEgp: 99,
  plan2DevicesPriceEgp: 150,
  plan3DevicesPriceEgp: 200,
  proMonthlyPriceEgp: 99,
  freeLaunchPromoEnabled: true,
  proPlanEnabled: true,
  maintenanceMode: false,
  supportContact: 'shariifsay@gmail.com',
  vodafoneCashNumber: '01100460241',
  instapayHandle: '01100460241',
  fawryServiceCode: '78890',
  paymentInstructions: 'النسخة الحالية مجانية للتجربة والتسويق ولا توجد بوابة دفع مفعّلة حالياً.',
  customStoreUrl: '',
  androidApkUrl: '',
  customerServiceWhatsapp: '201220711637',
  customerServicePhone: '01220711637',
  customerServiceWelcomeMsg: 'أهلاً بكِ في خدمة عملاء ماميز! كيف يمكننا مساعدتك اليوم؟',
  customerServiceEnabled: true,
  activeServicesOrder: ['radar', 'agenda', 'clinic', 'kids', 'baby', 'quran'],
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

export interface VerifiedBillingEntitlement {
  planId: 'pro_1' | 'pro_2' | 'pro_3';
  extraDevices: number;
  devicesLimit: number;
  amountEgp: number;
  sessionId: string;
  verifiedAt: string;
}

const PLAN_PRIORITY: Record<UserPlan, number> = {
  free: 0,
  pro_1: 1,
  pro_2: 2,
  pro_3: 3,
  pro: 3,
};

function readStoredSessionIds(uid: string): string[] {
  try {
    const raw = window.localStorage.getItem(`mammies_xpay_sessions_${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{8,128}$/.test(v.trim()))
      : [];
  } catch {
    return [];
  }
}

export function rememberCheckoutSessionId(uid: string, sessionId: string) {
  const clean = sessionId.trim();
  if (!uid || !/^[A-Za-z0-9_-]{8,128}$/.test(clean)) return;
  try {
    const existing = readStoredSessionIds(uid);
    const next = Array.from(new Set([clean, ...existing])).slice(0, 10);
    window.localStorage.setItem(`mammies_xpay_sessions_${uid}`, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

interface FirebaseContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  verifiedEntitlement: VerifiedBillingEntitlement | null;
  refreshBillingEntitlement: (extraSessionIds?: string[]) => Promise<VerifiedBillingEntitlement | null>;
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
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<User | null>;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [verifiedEntitlement, setVerifiedEntitlement] = useState<VerifiedBillingEntitlement | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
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
            freeLaunchPromoEnabled:
              data.freeLaunchPromoEnabled === undefined
                ? DEFAULT_APP_CONFIG.freeLaunchPromoEnabled
                : Boolean(data.freeLaunchPromoEnabled),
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
              if (!raw || raw.includes('01000000000') || raw.includes('01012345678')) {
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

      const userRef = doc(db, 'users', uid);

      const isOfflineError = (err: unknown): boolean => {
        const msg = err instanceof Error ? err.message : String(err);
        const code = (err as { code?: string } | null)?.code || '';
        return (
          code === 'unavailable' ||
          msg.includes('client is offline') ||
          msg.includes('unavailable') ||
          msg.includes('Could not reach Cloud Firestore backend')
        );
      };

      try {
        const existingSnap = await getDoc(userRef);

        const isPasswordProvider = firebaseUser.providerData.some((p) => p.providerId === 'password');
        if (!existingSnap.exists() && (firebaseUser.emailVerified || isPasswordProvider) && email) {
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
            if (existing.freeLaunchPromoEnabled === undefined) {
              patch.freeLaunchPromoEnabled = true;
            }
            if (Object.keys(patch).length > 0) {
              patch.updatedBy = uid;
              patch.updatedAt = serverTimestamp();
              await setDoc(configRef, patch, { merge: true });
            }
          }
        }
      } catch (err) {
        if (isOfflineError(err)) {
          console.warn('Auth profile bootstrap deferred (offline): will sync automatically on reconnect.');
        } else {
          console.error('Auth profile sync error:', err);
        }
      } finally {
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
          (err) => {
            if (isOfflineError(err)) {
              console.warn('Profile listener waiting for network connection...');
              return;
            }
            handleFirestoreError(err, OperationType.GET, `users/${uid}`);
          }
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

  const openAuthModal = () => {
    setAuthError(null);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const signUpWithEmail = async (
    name: string,
    emailInput: string,
    password: string
  ): Promise<User | null> => {
    const cleanEmail = emailInput.trim().toLowerCase();
    const cleanName = (name.trim() || cleanEmail.split('@')[0] || 'أم ماميز').slice(0, 100);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setAuthError('يرجى كتابة بريد إلكتروني صحيح.');
      return null;
    }
    if (password.length < 6) {
      setAuthError('كلمة المرور يجب أن تكون 6 أحرف أو أرقام على الأقل.');
      return null;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      }
      await setDoc(
        doc(db, 'users', cred.user.uid),
        {
          uid: cred.user.uid,
          displayName: cleanName,
          email: cleanEmail,
          plan: 'free',
          status: 'active',
          role: 'mom',
          babyName: 'آدم',
          babyAgeMonths: 7,
          babyWeight: '8.2',
          lastPeriodDate: '2026-03-01',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(() => {});
      sendEmailVerification(cred.user).catch(() => {});
      void trackAppEvent('sign_in', 'email_signup', cred.user);
      setIsAuthModalOpen(false);
      return cred.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('email-already-in-use')) {
        setAuthError('هذا البريد مسجل بالفعل — اضغطي على «تسجيل الدخول» وأدخلي كلمة المرور.');
      } else if (msg.includes('invalid-email')) {
        setAuthError('صيغة البريد الإلكتروني غير صحيحة.');
      } else if (msg.includes('weak-password')) {
        setAuthError('يرجى اختيار كلمة مرور من 6 أحرف على الأقل.');
      } else if (msg.includes('operation-not-allowed')) {
        setAuthError('يلزم تفعيل الدخول بالبريد وكلمة المرور (Email/Password) من لوحة Firebase Authentication.');
      } else {
        setAuthError('تعذر إنشاء الحساب حالياً، يرجى المحاولة مرة أخرى.');
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const signInWithEmail = async (emailInput: string, password: string): Promise<User | null> => {
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setAuthError('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return null;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      void trackAppEvent('sign_in', 'email_login', cred.user);
      setIsAuthModalOpen(false);
      return cred.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
        setAuthError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      } else if (msg.includes('too-many-requests')) {
        setAuthError('تم تكرار المحاولات كثيراً، يرجى الانتظار قليلاً ثم المحاولة.');
      } else if (msg.includes('operation-not-allowed')) {
        setAuthError('يلزم تفعيل الدخول بالبريد وكلمة المرور (Email/Password) من لوحة Firebase Authentication.');
      } else {
        setAuthError('تعذر تسجيل الدخول حالياً، يرجى التحقق من البيانات.');
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const signInWithGoogle = async (): Promise<User | null> => {
    if (isInAppBrowser) {
      setAuthError(
        'متصفح فيسبوك أو تيك توك يمنع نافذة Google — سجلي الآن بالبريد وكلمة المرور هنا بدون مغادرة التطبيق أو افتحي في Chrome.'
      );
      setIsAuthModalOpen(true);
      return null;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (res?.user) {
        void trackAppEvent('sign_in', 'google_popup', res.user);
      }
      setIsAuthModalOpen(false);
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
        setAuthError('تم إغلاق نافذة Google قبل الإتمام — يمكنكِ التسجيل بالبريد الإلكتروني بالأسفل.');
      } else if (msg.includes('disallowed_useragent')) {
        setAuthError(
          'هذا المتصفح يمنع نافذة Google — سجلي بالبريد وكلمة المرور بالأسفل أو افتحي الموقع في Chrome.'
        );
        setIsAuthModalOpen(true);
      } else if (msg.includes('popup-blocked')) {
        setAuthError('تم حظر النافذة المنبثقة — يمكنكِ التسجيل بالبريد وكلمة المرور بالأسفل.');
        setIsAuthModalOpen(true);
      } else if (msg.includes('unauthorized-domain')) {
        setAuthError('نطاق هذا الموقع غير مضاف في Authorized domains بـ Firebase — استخدمي التسجيل بالبريد الإلكتروني هنا.');
        setIsAuthModalOpen(true);
      } else {
        setAuthError('تعذر تسجيل الدخول بـ Google حالياً، يمكنكِ التسجيل بالبريد وكلمة المرور بالأسفل.');
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const refreshBillingEntitlement = useCallback(
    async (extraSessionIds: string[] = []): Promise<VerifiedBillingEntitlement | null> => {
      const currentUser = auth.currentUser;
      if (!currentUser) return null;

      const candidateSet = new Set<string>();
      for (const raw of extraSessionIds) {
        const clean = raw.trim();
        if (/^[A-Za-z0-9_-]{8,128}$/.test(clean)) candidateSet.add(clean);
      }

      if (typeof window !== 'undefined') {
        const urlSession = new URLSearchParams(window.location.search).get('session_id')?.trim();
        if (urlSession && /^[A-Za-z0-9_-]{8,128}$/.test(urlSession)) {
          candidateSet.add(urlSession);
          rememberCheckoutSessionId(currentUser.uid, urlSession);
        }
        for (const storedId of readStoredSessionIds(currentUser.uid)) {
          candidateSet.add(storedId);
        }
      }

      // Also pull session IDs from the user's own Firestore subscription_requests (cross-device sync)
      try {
        const q = query(
          collection(db, 'subscription_requests'),
          where('uid', '==', currentUser.uid)
        );
        const snap = await getDocs(q);
        snap.forEach((d) => {
          const refVal = String(d.data()?.transferRefNumber || '').trim();
          if (/^(cs|sess)_[A-Za-z0-9_-]{6,120}$/.test(refVal)) {
            candidateSet.add(refVal);
          }
        });
      } catch {
        // Non-blocking: fall back to URL / localStorage session IDs if offline
      }

      const sessionIds = Array.from(candidateSet).slice(0, 10);
      if (sessionIds.length === 0) return null;

      try {
        const idToken = await currentUser.getIdToken();
        const res = await fetch('/api/billing/verify-sessions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ sessionIds }),
        });
        if (!res.ok) return null;
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          verified?: boolean;
          entitlement?: VerifiedBillingEntitlement | null;
        } | null;

        if (data?.ok && data.verified && data.entitlement) {
          setVerifiedEntitlement(data.entitlement);
          return data.entitlement;
        }
      } catch {
        // Silent retry on next load/focus
      }
      return null;
    },
    []
  );

  // Automatically verify paid XPay sessions whenever the signed-in user changes
  useEffect(() => {
    if (!user?.uid) {
      setVerifiedEntitlement(null);
      return;
    }
    void refreshBillingEntitlement();
  }, [user?.uid, refreshBillingEntitlement]);

  const signOutUser = async () => {
    setAuthLoading(true);
    try {
      await signOut(auth);
      setUserProfile(null);
      setVerifiedEntitlement(null);
      setIsAdminDoc(false);
    } finally {
      setAuthLoading(false);
    }
  };

  // Merge Firestore profile plan with live server-verified XPay entitlement (never downgrades)
  const rawPlan: UserPlan = userProfile?.plan || 'free';
  const effectivePlan: UserPlan =
    verifiedEntitlement && PLAN_PRIORITY[verifiedEntitlement.planId] > PLAN_PRIORITY[rawPlan]
      ? verifiedEntitlement.planId
      : rawPlan;

  const effectiveUserProfile: UserProfile | null = userProfile
    ? effectivePlan !== userProfile.plan
      ? { ...userProfile, plan: effectivePlan }
      : userProfile
    : null;

  // 1-Day Free Trial (24 hours) & Device Quota Calculation
  const isOwner = Boolean(user?.emailVerified && user?.email?.toLowerCase() === OWNER_EMAIL);
  const userCreatedAt = userProfile?.createdAt?.toDate ? userProfile.createdAt.toDate() : null;

  const { isTrialExpired: rawExpired, trialRemainingHours } = computeTrialStatus(
    userCreatedAt,
    appConfig.freeTrialHours || 24
  );

  const isTrialExpired =
    appConfig.freeLaunchPromoEnabled || effectivePlan !== 'free'
      ? false
      : Boolean(rawExpired && !isAdmin && !isOwner);

  const baseMaxDevices = appConfig.freeLaunchPromoEnabled
    ? Math.max(3, appConfig.maxProDevices || 5)
    : computeMaxAllowedDevices(
        effectivePlan,
        isTrialExpired,
        Boolean(isAdmin || isOwner),
        appConfig.maxProDevices || 10
      );

  const maxAllowedDevices = verifiedEntitlement
    ? Math.max(baseMaxDevices, verifiedEntitlement.devicesLimit)
    : baseMaxDevices;

  return (
    <FirebaseContext.Provider
      value={{
        user,
        userProfile: effectiveUserProfile,
        verifiedEntitlement,
        refreshBillingEntitlement,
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
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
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
