import React, { useEffect, useState } from 'react';
import {
  Users,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Send,
  Smartphone,
  Sparkles,
  ExternalLink,
  Lock,
  ShieldCheck,
  CreditCard,
  Plus,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Sliders,
  BookOpen,
  Crown,
  Download,
  RefreshCw,
  Headphones,
  MessageCircle,
  ArrowUp,
  ArrowDown,
  Wallet,
  Phone,
  Globe,
  Layers,
  Check,
  HelpCircle,
  Database,
  Flame,
  Bot,
  BarChart3,
  Clapperboard,
  Terminal,
  Rocket,
  Copy,
} from 'lucide-react';
import { AIChatModal } from './AIChatModal';
import { OrderHistory } from './OrderHistory';
import { VisitorAnalyticsPanel, VisitorEntry, VisitorLeadEntry } from './VisitorAnalyticsPanel';
import { MarketingKitStudio } from './MarketingKitStudio';
import { ProjectDevAssistant } from './ProjectDevAssistant';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase, UserProfile } from '../contexts/FirebaseContext';
import { CHILD_PROBLEMS, AgeGroup } from '../utils/problemSolverData';
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  buildBulkBccMailto,
  buildRelaunchAnnouncementPreset,
  buildRelaunchSocialPost,
  detectInstapayTypo,
  extractUniqueRegisteredEmails,
} from '../utils/reengagementHelpers';

interface AdminDashboardProps {
  appUrl: string;
}

export interface CMSProblemDoc {
  id: string;
  titleAr: string;
  titleEn: string;
  categoryAr: string;
  categoryEn: string;
  ageGroup: AgeGroup;
  emoji: string;
  whyHappensAr: string;
  whyHappensEn: string;
  stepsAr: string[];
  stepsEn: string[];
  magicScriptAr: string;
  magicScriptEn: string;
  whatToAvoidAr: string;
  whatToAvoidEn: string;
  published: boolean;
  sortOrder: number;
  createdBy: string;
}

export const ALL_SERVICES_INFO: Record<
  string,
  { title: string; desc: string; badge: string; icon: string }
> = {
  radar: {
    title: 'رادار هاتف الأبناء والحماية',
    desc: 'الموقع المباشر GPS، نسبة البطارية، قفل الشاشة عن بُعد، وزر استغاثة SOS',
    badge: 'حماية وأمان',
    icon: '📡',
  },
  agenda: {
    title: 'أجندة ومذكرة الأسرة',
    desc: 'صندوق مستقل لكل فرد لتسجيل التربية والسلوكيات وأرشيف الأحداث والكلام للذكرى',
    badge: 'مذكرة وأرشيف',
    icon: '📒',
  },
  clinic: {
    title: 'عيادة الطبيبة والاستشارات الذكية',
    desc: 'د. مريم لطب الأطفال والسلوك وأ. سلمى للدعم الأسري وحماية الأمهات',
    badge: 'ذكاء اصطناعي',
    icon: '🩺',
  },
  kids: {
    title: 'ركن التربية والمشكلات السلوكية',
    desc: 'دليل حل العناد والغيرة وشجار الأخوات، لوحة النجوم والمكافآت',
    badge: 'تربية إيجابية',
    icon: '🌱',
  },
  baby: {
    title: 'يوميات الرضيع والحمل والتطعيمات',
    desc: 'سجل الرضاعة والوجبات، جدول التطعيمات الإلزامية، وحاسبة موعد الولادة',
    badge: 'رعاية صحية',
    icon: '👶',
  },
  quran: {
    title: 'المصحف المعلم للأطفال',
    desc: 'تلاوة صوتية وترديد الآيات لحفظ وتدبر قصار السور للأطفال',
    badge: 'قرآن كريم',
    icon: '📖',
  },
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ appUrl }) => {
  const { user, isAdmin, appConfig, signInWithGoogle, authLoading, authError } = useFirebase();
  const [activeTab, setActiveTab] = useState<'cms' | 'assistant' | 'services' | 'store_payments' | 'monetization' | 'users' | 'broadcast' | 'visitors' | 'marketing_kit'>('cms');
  const [statusBanner, setStatusBanner] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  // Live collections
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [childrenCount, setChildrenCount] = useState(0);
  const [activeSosCount, setActiveSosCount] = useState(0);
  const [cmsProblems, setCmsProblems] = useState<CMSProblemDoc[]>([]);
  const [visitorsList, setVisitorsList] = useState<VisitorEntry[]>([]);
  const [visitorLeadsList, setVisitorLeadsList] = useState<VisitorLeadEntry[]>([]);
  const [subscriptionRequests, setSubscriptionRequests] = useState<Array<{
    id: string;
    uid: string;
    name: string;
    email: string;
    phone: string;
    plan: string;
    planTitle: string;
    amountEgp: number;
    transferRefNumber: string;
    status: 'pending' | 'approved' | 'rejected';
    createdAt?: any;
  }>>([]);
  const [userSearch, setUserSearch] = useState('');

  // Monetization & limits form state
  const [maxFreeDevices, setMaxFreeDevices] = useState(appConfig.maxFreeDevices);
  const [maxProDevices, setMaxProDevices] = useState(appConfig.maxProDevices);
  const [plan1DevicePriceEgp, setPlan1DevicePriceEgp] = useState(appConfig.plan1DevicePriceEgp);
  const [plan2DevicesPriceEgp, setPlan2DevicesPriceEgp] = useState(appConfig.plan2DevicesPriceEgp);
  const [plan3DevicesPriceEgp, setPlan3DevicesPriceEgp] = useState(appConfig.plan3DevicesPriceEgp);
  const [proMonthlyPriceEgp, setProMonthlyPriceEgp] = useState(appConfig.proMonthlyPriceEgp);
  const [freeLaunchPromoEnabled, setFreeLaunchPromoEnabled] = useState(appConfig.freeLaunchPromoEnabled);
  const [proPlanEnabled, setProPlanEnabled] = useState(appConfig.proPlanEnabled);
  const [maintenanceMode, setMaintenanceMode] = useState(appConfig.maintenanceMode);
  const [supportContact, setSupportContact] = useState(appConfig.supportContact);

  // Broadcast form state (Top global strip)
  const [notifTitle, setNotifTitle] = useState(appConfig.announcementTitle);
  const [notifBody, setNotifBody] = useState(appConfig.announcementBody);
  const [notifActive, setNotifActive] = useState(appConfig.announcementActive);

  // Dedicated Hero Card state (100% isolated from top strip & other pages)
  const [heroCardTitle, setHeroCardTitle] = useState(appConfig.heroCardTitle);
  const [heroCardBody, setHeroCardBody] = useState(appConfig.heroCardBody);
  const [heroCardActive, setHeroCardActive] = useState(appConfig.heroCardActive);

  // Egyptian Wallets & Store state
  const [vodafoneCashNumber, setVodafoneCashNumber] = useState(appConfig.vodafoneCashNumber);
  const [instapayHandle, setInstapayHandle] = useState(appConfig.instapayHandle);
  const [fawryServiceCode, setFawryServiceCode] = useState(appConfig.fawryServiceCode);
  const [paymentInstructions, setPaymentInstructions] = useState(appConfig.paymentInstructions);
  const [customStoreUrl, setCustomStoreUrl] = useState(appConfig.customStoreUrl);
  const [androidApkUrl, setAndroidApkUrl] = useState(appConfig.androidApkUrl);

  // Customer Service Dialog state
  const [customerServiceWhatsapp, setCustomerServiceWhatsapp] = useState(appConfig.customerServiceWhatsapp);
  const [customerServicePhone, setCustomerServicePhone] = useState(appConfig.customerServicePhone);
  const [customerServiceWelcomeMsg, setCustomerServiceWelcomeMsg] = useState(appConfig.customerServiceWelcomeMsg);
  const [customerServiceEnabled, setCustomerServiceEnabled] = useState(appConfig.customerServiceEnabled);

  // Core services ordering state
  const [servicesOrder, setServicesOrder] = useState<string[]>(
    appConfig.activeServicesOrder && appConfig.activeServicesOrder.length > 0
      ? appConfig.activeServicesOrder
      : ['radar', 'agenda', 'clinic', 'kids', 'baby', 'quran']
  );

  // Problem CMS Form state
  const [editingProblemId, setEditingProblemId] = useState<string | null>(null);
  const [pTitleAr, setPTitleAr] = useState('');
  const [pTitleEn, setPTitleEn] = useState('');
  const [pCategoryAr, setPCategoryAr] = useState('العناد والسلوك');
  const [pCategoryEn, setPCategoryEn] = useState('Behavior & Habits');
  const [pAgeGroup, setPAgeGroup] = useState<AgeGroup>('toddler');
  const [pEmoji, setPEmoji] = useState('🌱');
  const [pWhyAr, setPWhyAr] = useState('');
  const [pWhyEn, setPWhyEn] = useState('');
  const [pStepsAr, setPStepsAr] = useState('');
  const [pStepsEn, setPStepsEn] = useState('');
  const [pScriptAr, setPScriptAr] = useState('');
  const [pScriptEn, setPScriptEn] = useState('');
  const [pAvoidAr, setPAvoidAr] = useState('');
  const [pAvoidEn, setPAvoidEn] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloadingDist, setIsDownloadingDist] = useState(false);
  const [isDeployBoxOpen, setIsDeployBoxOpen] = useState(true);
  const [ghRepoInput, setGhRepoInput] = useState('mammies');
  const [ghTokenInput, setGhTokenInput] = useState('');
  const [showGhToken, setShowGhToken] = useState(false);
  const [isPushingGithub, setIsPushingGithub] = useState(false);
  const [ghPushError, setGhPushError] = useState<string | null>(null);
  const [ghPushResult, setGhPushResult] = useState<{
    repoUrl: string;
    branch: string;
    filesCount: number;
  } | null>(null);
  const [ghUrlCopied, setGhUrlCopied] = useState(false);
  const [isQuickAiOpen, setIsQuickAiOpen] = useState(false);
  const [isDevAssistantOpen, setIsDevAssistantOpen] = useState(true);
  const [copiedAllEmails, setCopiedAllEmails] = useState(false);
  const [copiedEmailTemplate, setCopiedEmailTemplate] = useState(false);
  const [copiedRelaunchPost, setCopiedRelaunchPost] = useState(false);

  const handleDownloadReadyDist = async () => {
    if (isDownloadingDist) return;
    setIsDownloadingDist(true);
    try {
      const headers: Record<string, string> = {};
      if (user) {
        try {
          const idToken = await user.getIdToken();
          if (idToken) headers.Authorization = `Bearer ${idToken}`;
        } catch {}
      }

      const response = await fetch('/api/owner/download-dist', {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        let errMessage = 'تعذر تجهيز ملف النشر الجاهز.';
        try {
          const json = (await response.json()) as { error?: string };
          if (json.error) errMessage = json.error;
        } catch {
          // ignore non-json body
        }
        throw new Error(errMessage);
      }

      const blob = await response.blob();
      const fileUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = 'mammies-ready-site.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(fileUrl), 2500);
      notify('تم تنزيل نسخة الموقع الجاهزة للرفع المباشر (mammies-ready-site.zip).', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل تنزيل نسخة النشر.', 'error');
    } finally {
      setIsDownloadingDist(false);
    }
  };

  const handlePushToGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPushingGithub) return;
    setGhPushError(null);
    setGhPushResult(null);

    if (!ghRepoInput.trim()) {
      setGhPushError('اكتب اسم الريبو على GitHub (مثال: mammies).');
      return;
    }
    const rawToken = ghTokenInput.trim();
    if (!rawToken) {
      setGhPushError('الصق كود الربط (Token) من GitHub أولاً.');
      return;
    }

    const embeddedToken = rawToken.match(
      /(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,255}|github_pat_[A-Za-z0-9_]{20,255}/
    );
    const cleanToken = embeddedToken ? embeddedToken[0] : rawToken;
    if (!/^[\x21-\x7E]{10,255}$/.test(cleanToken)) {
      setGhPushError(
        'الخانة فيها كلام عربي أو حروف غلط مش كود GitHub! امسح الخانة والصق فقط الكود الإنجليزي اللي بيبدأ بـ ghp_ أو github_pat_.'
      );
      return;
    }

    setIsPushingGithub(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (user) {
        try {
          const idToken = await user.getIdToken();
          if (idToken) headers.Authorization = `Bearer ${idToken}`;
        } catch {}
      }

      const response = await fetch('/api/owner/push-github', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          repo: ghRepoInput.trim(),
          token: cleanToken,
        }),
      });

      const rawText = await response.text();
      let data: {
        ok?: boolean;
        error?: string;
        repoUrl?: string;
        branch?: string;
        filesCount?: number;
      } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(
            'أداة الرفع المباشر تعمل من داخل رابط المعاينة في AI Studio فقط وليس من موقع Vercel الثابت.'
          );
        }
      }

      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'تعذر الرفع إلى GitHub.');
      }

      setGhTokenInput('');
      setGhPushResult({
        repoUrl: data.repoUrl || '',
        branch: data.branch || 'main',
        filesCount: data.filesCount || 0,
      });
      notify(`تم رفع ${data.filesCount || 0} ملف إلى GitHub بنجاح! افتح Vercel الآن واضغط Deploy.`, 'success');
    } catch (err) {
      setGhPushError(err instanceof Error ? err.message : 'حدث خطأ أثناء الرفع إلى GitHub.');
    } finally {
      setIsPushingGithub(false);
    }
  };

  const notify = (text: string, tone: 'success' | 'error' = 'success') => {
    setStatusBanner({ text, tone });
    setTimeout(() => setStatusBanner(null), 4500);
  };

  useEffect(() => {
    if (
      typeof document !== 'undefined' &&
      (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA')
    ) {
      return;
    }
    setMaxFreeDevices(appConfig.maxFreeDevices);
    setMaxProDevices(appConfig.maxProDevices);
    setPlan1DevicePriceEgp(appConfig.plan1DevicePriceEgp);
    setPlan2DevicesPriceEgp(appConfig.plan2DevicesPriceEgp);
    setPlan3DevicesPriceEgp(appConfig.plan3DevicesPriceEgp);
    setProMonthlyPriceEgp(appConfig.proMonthlyPriceEgp);
    setFreeLaunchPromoEnabled(appConfig.freeLaunchPromoEnabled);
    setProPlanEnabled(appConfig.proPlanEnabled);
    setMaintenanceMode(appConfig.maintenanceMode);
    setSupportContact(appConfig.supportContact);
    setNotifTitle(appConfig.announcementTitle);
    setNotifBody(appConfig.announcementBody);
    setNotifActive(appConfig.announcementActive);
    setHeroCardTitle(appConfig.heroCardTitle);
    setHeroCardBody(appConfig.heroCardBody);
    setHeroCardActive(appConfig.heroCardActive);
    setVodafoneCashNumber(appConfig.vodafoneCashNumber);
    setInstapayHandle(appConfig.instapayHandle);
    setFawryServiceCode(appConfig.fawryServiceCode);
    setPaymentInstructions(appConfig.paymentInstructions);
    setCustomStoreUrl(appConfig.customStoreUrl);
    setAndroidApkUrl(appConfig.androidApkUrl);
    setCustomerServiceWhatsapp(appConfig.customerServiceWhatsapp);
    setCustomerServicePhone(appConfig.customerServicePhone);
    setCustomerServiceWelcomeMsg(appConfig.customerServiceWelcomeMsg);
    setCustomerServiceEnabled(appConfig.customerServiceEnabled);
    if (appConfig.activeServicesOrder && appConfig.activeServicesOrder.length > 0) {
      setServicesOrder(appConfig.activeServicesOrder);
    }
  }, [appConfig]);

  // Listen to real Firestore collections when authenticated as Admin
  useEffect(() => {
    if (!isAdmin || !user) return;

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: UserProfile[] = snap.docs.map((d) => {
          const data = d.data();
          const rawPlan = String(data.plan || 'free');
          const validPlan: UserProfile['plan'] =
            rawPlan === 'pro_1' || rawPlan === 'pro_2' || rawPlan === 'pro_3' || rawPlan === 'pro'
              ? rawPlan
              : 'free';
          return {
            uid: String(data.uid || d.id),
            displayName: String(data.displayName || 'مستخدمة'),
            email: String(data.email || ''),
            plan: validPlan,
            status: data.status === 'suspended' ? 'suspended' : 'active',
            role: data.role === 'admin' ? 'admin' : 'mom',
            babyName: data.babyName ? String(data.babyName) : undefined,
          };
        });
        setUsersList(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubChildren = onSnapshot(
      collection(db, 'children'),
      (snap) => {
        setChildrenCount(snap.size);
        setActiveSosCount(snap.docs.filter((d) => Boolean(d.data().sosActive)).length);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'children')
    );

    const unsubProblems = onSnapshot(
      query(collection(db, 'problems'), orderBy('sortOrder', 'asc')),
      (snap) => {
        const list: CMSProblemDoc[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            titleAr: String(data.titleAr || ''),
            titleEn: String(data.titleEn || ''),
            categoryAr: String(data.categoryAr || ''),
            categoryEn: String(data.categoryEn || ''),
            ageGroup: (data.ageGroup as AgeGroup) || 'toddler',
            emoji: String(data.emoji || '🌱'),
            whyHappensAr: String(data.whyHappensAr || ''),
            whyHappensEn: String(data.whyHappensEn || ''),
            stepsAr: Array.isArray(data.stepsAr) ? data.stepsAr.map(String) : [],
            stepsEn: Array.isArray(data.stepsEn) ? data.stepsEn.map(String) : [],
            magicScriptAr: String(data.magicScriptAr || ''),
            magicScriptEn: String(data.magicScriptEn || ''),
            whatToAvoidAr: String(data.whatToAvoidAr || ''),
            whatToAvoidEn: String(data.whatToAvoidEn || ''),
            published: Boolean(data.published),
            sortOrder: Number(data.sortOrder ?? 0),
            createdBy: String(data.createdBy || ''),
          };
        });
        setCmsProblems(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'problems')
    );

    const unsubSubRequests = onSnapshot(
      query(collection(db, 'subscription_requests'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            uid: String(data.uid || ''),
            name: String(data.name || ''),
            email: String(data.email || ''),
            phone: String(data.phone || ''),
            plan: String(data.plan || 'monthly'),
            planTitle: String(data.planTitle || 'باقة Pro'),
            amountEgp: Number(data.amountEgp || 49),
            transferRefNumber: String(data.transferRefNumber || ''),
            status: (data.status === 'approved' ? 'approved' : data.status === 'rejected' ? 'rejected' : 'pending') as 'pending' | 'approved' | 'rejected',
            createdAt: data.createdAt,
          };
        });
        setSubscriptionRequests(list);
      },
      () => {
        // quiet fallback
      }
    );

    const unsubVisitors = onSnapshot(
      query(collection(db, 'visitors'), orderBy('timestamp', 'desc')),
      (snap) => {
        const list: VisitorEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            timestamp: data.timestamp,
            userAgent: String(data.userAgent || ''),
            referrer: String(data.referrer || 'Direct'),
            country: String(data.country || 'مصر 🇪🇬'),
            url: String(data.url || ''),
            deviceType:
              data.deviceType === 'android' || data.deviceType === 'ios' || data.deviceType === 'desktop'
                ? data.deviceType
                : undefined,
            interestSection: data.interestSection ? String(data.interestSection) : undefined,
            audienceGender:
              data.audienceGender === 'female' || data.audienceGender === 'male' || data.audienceGender === 'unspecified'
                ? data.audienceGender
                : undefined,
            eventType: data.eventType ? String(data.eventType) : undefined,
            eventLabel: data.eventLabel ? String(data.eventLabel) : undefined,
            visitorUid: data.visitorUid ? String(data.visitorUid) : undefined,
            visitorName: data.visitorName ? String(data.visitorName) : undefined,
            visitorEmail: data.visitorEmail ? String(data.visitorEmail) : undefined,
          };
        });
        setVisitorsList(list);
      },
      () => {}
    );

    const unsubVisitorLeads = onSnapshot(
      query(collection(db, 'visitor_leads'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: VisitorLeadEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            contact: String(data.contact || ''),
            contactType: data.contactType === 'email' ? 'email' : 'whatsapp',
            name: data.name ? String(data.name) : undefined,
            source: String(data.source || 'home_capture'),
            country: String(data.country || 'مصر 🇪🇬'),
            deviceType: data.deviceType ? String(data.deviceType) : undefined,
            createdAt: data.createdAt,
          };
        });
        setVisitorLeadsList(list);
      },
      () => {}
    );

    return () => {
      unsubUsers();
      unsubChildren();
      unsubProblems();
      unsubSubRequests();
      unsubVisitors();
      unsubVisitorLeads();
    };
  }, [isAdmin, user]);

  const handleApproveSubscriptionRequest = async (reqItem: typeof subscriptionRequests[0]) => {
    try {
      await updateDoc(doc(db, 'subscription_requests', reqItem.id), {
        status: 'approved',
        approvedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const planToAssign = ['pro_1', 'pro_2', 'pro_3', 'pro'].includes(reqItem.plan) ? reqItem.plan : 'pro_2';

      if (reqItem.uid && reqItem.uid !== 'guest') {
        await updateDoc(doc(db, 'users', reqItem.uid), {
          plan: planToAssign,
          updatedAt: serverTimestamp(),
        });
      } else if (reqItem.email) {
        const matched = usersList.find((u) => u.email.toLowerCase() === reqItem.email.toLowerCase());
        if (matched) {
          await updateDoc(doc(db, 'users', matched.uid), {
            plan: planToAssign,
            updatedAt: serverTimestamp(),
          });
        }
      }

      notify(`تمت الموافقة على تحويل ${reqItem.name} (${reqItem.amountEgp} ج.م) وتفعيل الباقة بنجاح!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `subscription_requests/${reqItem.id}`);
    }
  };

  const resetProblemForm = () => {
    setEditingProblemId(null);
    setPTitleAr('');
    setPTitleEn('');
    setPCategoryAr('العناد والسلوك');
    setPCategoryEn('Behavior & Habits');
    setPAgeGroup('toddler');
    setPEmoji('🌱');
    setPWhyAr('');
    setPWhyEn('');
    setPStepsAr('');
    setPStepsEn('');
    setPScriptAr('');
    setPScriptEn('');
    setPAvoidAr('');
    setPAvoidEn('');
  };

  const handleLoadProblemIntoForm = (item: CMSProblemDoc) => {
    setEditingProblemId(item.id);
    setPTitleAr(item.titleAr);
    setPTitleEn(item.titleEn);
    setPCategoryAr(item.categoryAr);
    setPCategoryEn(item.categoryEn);
    setPAgeGroup(item.ageGroup);
    setPEmoji(item.emoji);
    setPWhyAr(item.whyHappensAr);
    setPWhyEn(item.whyHappensEn);
    setPStepsAr(item.stepsAr.join('\n'));
    setPStepsEn(item.stepsEn.join('\n'));
    setPScriptAr(item.magicScriptAr);
    setPScriptEn(item.magicScriptEn);
    setPAvoidAr(item.whatToAvoidAr);
    setPAvoidEn(item.whatToAvoidEn);
  };

  const handleSaveProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    if (!pTitleAr.trim() || !pWhyAr.trim() || !pStepsAr.trim()) {
      notify('يرجى إدخال عنوان المشكلة والشرح والخطوات على الأقل.', 'error');
      return;
    }

    setIsSaving(true);
    const stepsArArr = pStepsAr.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10);
    const stepsEnArr = (pStepsEn.trim() ? pStepsEn : pStepsAr)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const basePayload = {
      titleAr: pTitleAr.trim().slice(0, 160),
      titleEn: (pTitleEn.trim() || pTitleAr.trim()).slice(0, 160),
      categoryAr: (pCategoryAr.trim() || 'التربية الإيجابية').slice(0, 80),
      categoryEn: (pCategoryEn.trim() || 'Positive Parenting').slice(0, 80),
      ageGroup: pAgeGroup,
      emoji: (pEmoji.trim() || '🌱').slice(0, 16),
      whyHappensAr: pWhyAr.trim().slice(0, 1200),
      whyHappensEn: (pWhyEn.trim() || pWhyAr.trim()).slice(0, 1200),
      stepsAr: stepsArArr.length ? stepsArArr : ['خطوة 1'],
      stepsEn: stepsEnArr.length ? stepsEnArr : ['Step 1'],
      magicScriptAr: (pScriptAr.trim() || 'أنا معك يا حبيبي وسنحل هذا الموقف بهدوء.').slice(0, 600),
      magicScriptEn: (pScriptEn.trim() || 'I am right here with you and we can solve this calmly.').slice(0, 600),
      whatToAvoidAr: (pAvoidAr.trim() || 'تجنبي الصراخ أو المقارنة بالآخرين.').slice(0, 600),
      whatToAvoidEn: (pAvoidEn.trim() || 'Avoid yelling or comparing to siblings.').slice(0, 600),
      published: true,
      sortOrder: editingProblemId
        ? cmsProblems.find((x) => x.id === editingProblemId)?.sortOrder ?? cmsProblems.length
        : cmsProblems.length,
    };

    try {
      if (editingProblemId) {
        const path = `problems/${editingProblemId}`;
        await updateDoc(doc(db, 'problems', editingProblemId), {
          ...basePayload,
          updatedAt: serverTimestamp(),
        });
        notify('تم تحديث المشكلة التربوية وحفظها في قاعدة البيانات فوراً.');
      } else {
        await addDoc(collection(db, 'problems'), {
          ...basePayload,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify('تمت إضافة المشكلة الجديدة ونشرها في التطبيق للجميع.');
      }
      resetProblemForm();
    } catch (err) {
      handleFirestoreError(err, editingProblemId ? OperationType.UPDATE : OperationType.CREATE, 'problems');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSeedDefaultProblems = async () => {
    if (!user || !isAdmin) return;
    setIsSaving(true);
    try {
      const batch = writeBatch(db);
      CHILD_PROBLEMS.forEach((p, idx) => {
        const ref = doc(db, 'problems', p.id);
        batch.set(ref, {
          titleAr: p.titleAr.slice(0, 160),
          titleEn: p.titleEn.slice(0, 160),
          categoryAr: p.categoryAr.slice(0, 80),
          categoryEn: p.categoryEn.slice(0, 80),
          ageGroup: p.ageGroup,
          emoji: p.icon.slice(0, 16),
          whyHappensAr: p.psychologyAr.slice(0, 1200),
          whyHappensEn: p.psychologyEn.slice(0, 1200),
          stepsAr: p.immediateStepsAr.slice(0, 10),
          stepsEn: p.immediateStepsEn.slice(0, 10),
          magicScriptAr: p.magicScriptAr.slice(0, 600),
          magicScriptEn: p.magicScriptEn.slice(0, 600),
          whatToAvoidAr: p.whatToAvoidAr.slice(0, 600),
          whatToAvoidEn: p.whatToAvoidEn.slice(0, 600),
          published: true,
          sortOrder: idx,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      notify(`تم استيراد ${CHILD_PROBLEMS.length} مشكلة وحل إلى قاعدة البيانات بنجاح! يمكنك الآن تعديل أي منها أو حذفها.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'problems');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleProblemPublished = async (item: CMSProblemDoc) => {
    try {
      await updateDoc(doc(db, 'problems', item.id), {
        published: !item.published,
        updatedAt: serverTimestamp(),
      });
      notify(item.published ? 'تم إخفاء العنصر مؤقتاً من واجهة الأمهات.' : 'تم إظهار العنصر في التطبيق.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `problems/${item.id}`);
    }
  };

  const handleDeleteProblem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'problems', id));
      notify('تم حذف العنصر نهائياً من قاعدة البيانات.');
      if (editingProblemId === id) resetProblemForm();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `problems/${id}`);
    }
  };

  const saveConfigUpdates = async (partial: {
    maxFreeDevices?: number;
    maxProDevices?: number;
    plan1DevicePriceEgp?: number;
    plan2DevicesPriceEgp?: number;
    plan3DevicesPriceEgp?: number;
    proMonthlyPriceEgp?: number;
    freeLaunchPromoEnabled?: boolean;
    proPlanEnabled?: boolean;
    maintenanceMode?: boolean;
    supportContact?: string;
    announcementTitle?: string;
    announcementBody?: string;
    announcementActive?: boolean;
    heroCardTitle?: string;
    heroCardBody?: string;
    heroCardActive?: boolean;
    vodafoneCashNumber?: string;
    instapayHandle?: string;
    fawryServiceCode?: string;
    paymentInstructions?: string;
    customStoreUrl?: string;
    androidApkUrl?: string;
    customerServiceWhatsapp?: string;
    customerServicePhone?: string;
    customerServiceWelcomeMsg?: string;
    customerServiceEnabled?: boolean;
    activeServicesOrder?: string[];
    metaPixelId?: string;
    tiktokPixelId?: string;
    googleTagId?: string;
  }) => {
    if (!user || !isAdmin) {
      notify('لحفظ الإعدادات في السحابة، سجّل الدخول أولاً بحساب Google المالك (شاهد رابط النشر ونطاقات تسجيل الدخول بالأعلى).', 'error');
      return;
    }
    setIsSaving(true);
    try {
      const p1 = Math.max(0, Math.min(10000, Number(partial.plan1DevicePriceEgp ?? plan1DevicePriceEgp)));
      const p2 = Math.max(0, Math.min(10000, Number(partial.plan2DevicesPriceEgp ?? plan2DevicesPriceEgp)));
      const p3 = Math.max(0, Math.min(10000, Number(partial.plan3DevicesPriceEgp ?? plan3DevicesPriceEgp)));
      const payload = {
        announcementTitle: (partial.announcementTitle ?? notifTitle).slice(0, 120),
        announcementBody: (partial.announcementBody ?? notifBody).slice(0, 600),
        announcementActive: partial.announcementActive ?? notifActive,
        heroCardTitle: (partial.heroCardTitle ?? heroCardTitle).slice(0, 120),
        heroCardBody: (partial.heroCardBody ?? heroCardBody).slice(0, 600),
        heroCardActive: partial.heroCardActive ?? heroCardActive,
        maxFreeDevices: Math.max(1, Math.min(20, Math.round(partial.maxFreeDevices ?? maxFreeDevices))),
        maxProDevices: Math.max(1, Math.min(100, Math.round(partial.maxProDevices ?? maxProDevices))),
        plan1DevicePriceEgp: p1,
        plan2DevicesPriceEgp: p2,
        plan3DevicesPriceEgp: p3,
        proMonthlyPriceEgp: Math.max(0, Math.min(10000, Number(partial.proMonthlyPriceEgp ?? p1))),
        freeLaunchPromoEnabled: partial.freeLaunchPromoEnabled ?? freeLaunchPromoEnabled,
        proPlanEnabled: partial.proPlanEnabled ?? proPlanEnabled,
        maintenanceMode: partial.maintenanceMode ?? maintenanceMode,
        supportContact: (partial.supportContact ?? supportContact).slice(0, 160),
        vodafoneCashNumber: (partial.vodafoneCashNumber ?? vodafoneCashNumber).slice(0, 40),
        instapayHandle: (partial.instapayHandle ?? instapayHandle).slice(0, 60),
        fawryServiceCode: (partial.fawryServiceCode ?? fawryServiceCode).slice(0, 30),
        paymentInstructions: (partial.paymentInstructions ?? paymentInstructions).slice(0, 1000),
        customStoreUrl: (partial.customStoreUrl ?? customStoreUrl).slice(0, 240),
        androidApkUrl: (partial.androidApkUrl ?? androidApkUrl).slice(0, 400),
        customerServiceWhatsapp: (partial.customerServiceWhatsapp ?? customerServiceWhatsapp).slice(0, 40),
        customerServicePhone: (partial.customerServicePhone ?? customerServicePhone).slice(0, 40),
        customerServiceWelcomeMsg: (partial.customerServiceWelcomeMsg ?? customerServiceWelcomeMsg).slice(0, 400),
        customerServiceEnabled: partial.customerServiceEnabled ?? customerServiceEnabled,
        activeServicesOrder: partial.activeServicesOrder ?? servicesOrder,
        metaPixelId: (partial.metaPixelId ?? appConfig.metaPixelId ?? '').slice(0, 40),
        tiktokPixelId: (partial.tiktokPixelId ?? appConfig.tiktokPixelId ?? '').slice(0, 40),
        googleTagId: (partial.googleTagId ?? appConfig.googleTagId ?? '').slice(0, 40),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'config', 'app'), payload, { merge: true });
      notify('تم حفظ الإعدادات وتطبيقها لحظياً على جميع أجهزة المستخدمين.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/app');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleUserPlan = async (target: UserProfile) => {
    const nextPlan = target.plan === 'free' ? 'pro_2' : 'free';
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        plan: nextPlan,
        updatedAt: serverTimestamp(),
      });
      notify(
        nextPlan !== 'free'
          ? `تمت ترقية حساب ${target.displayName} إلى باقة هاتفين Pro بنجاح.`
          : `تمت إعادة ${target.displayName} إلى الباقة المجانية.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const handleToggleUserStatus = async (target: UserProfile) => {
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      notify(nextStatus === 'suspended' ? `تم إيقاف حساب ${target.displayName}.` : `تم إعادة تفعيل حساب ${target.displayName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const proUsersCount = usersList.filter((u) => u.plan !== 'free').length;
  const estimatedRevenue = proUsersCount * appConfig.proMonthlyPriceEgp;
  const filteredUsers = usersList.filter(
    (u) =>
      !userSearch.trim() ||
      u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );
  const instapayTypoWarning = detectInstapayTypo(instapayHandle);
  const registeredEmails = extractUniqueRegisteredEmails(
    usersList,
    [
      ...visitorsList,
      ...visitorLeadsList
        .filter((l) => l.contactType === 'email')
        .map((l) => ({ visitorEmail: l.contact })),
    ]
  );
  const bulkBcc = buildBulkBccMailto(registeredEmails, appUrl);
  const relaunchSocialPost = buildRelaunchSocialPost(appUrl);

  return (
    <section
      id="admin-dashboard-section"
      className="py-8 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-orange-200/60 dark:border-[#9A3412]/40"
    >
      <div className="text-center space-y-2 mb-7">
        <div className="text-xs sm:text-sm font-black tracking-wide text-[#9A3412] dark:text-[#FF7900]">
          بوابة المالك الحقيقية · Super Admin & CMS
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-white">
          لوحة التحكم الشاملة وإدارة المشروع
        </h2>
        <p className="text-sm text-stone-700 dark:text-stone-300 font-semibold max-w-2xl mx-auto">
          تحكم كامل في المحتوى، الأسعار، الباقات المدفوعة، حدود ربط هواتف الأطفال، المشتركين، والإعلانات الحية مباشرة من قاعدة البيانات السحابية.
        </p>
      </div>

      {statusBanner && (
        <div
          className={`mb-6 p-3.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-3 ${
            statusBanner.tone === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/50 text-rose-800 dark:text-rose-200'
              : 'bg-teal-50 dark:bg-teal-950/30 border-teal-300 dark:border-teal-800/50 text-teal-800 dark:text-teal-200'
          }`}
        >
          <span>{statusBanner.text}</span>
          <button type="button" onClick={() => setStatusBanner(null)} className="underline cursor-pointer">
            إغلاق
          </button>
        </div>
      )}

      {!isAdmin ? (
        <div className="max-w-md mx-auto p-6 rounded-3xl orange-luxury-card text-center space-y-5 shadow-xl">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-black/25 border border-white/25 text-[#FF9E44] flex items-center justify-center">
            <Lock className="w-6 h-6" strokeWidth={2.35} />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">بوابة الإدارة — ماميز (Mammies)</h3>
            <p className="text-xs sm:text-sm text-orange-100/95 mt-1.5 leading-relaxed font-semibold">
              الدخول محمي ومقتصر على حساب Google المعتمد لمالك المنصة فقط.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-bold text-right space-y-1">
              <div>{authError}</div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400 font-normal">
                نصيحة: افتح التطبيق في متصفح Chrome أو Safari مباشرة لإتمام تسجيل الدخول بنجاح.
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={authLoading}
              className="w-full min-h-[46px] rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{authLoading ? 'جارٍ تسجيل الدخول...' : 'دخول الإدارة عبر حساب Google'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Owner Identity Bar + Direct Firebase & Firestore Console Links */}
          <div className="p-5 rounded-3xl orange-luxury-card space-y-4 text-xs sm:text-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#FF9E44] shrink-0" strokeWidth={2.35} />
                  <span className="text-white font-black">
                    المالك العام (Super Admin): {user?.email || 'حساب مالك المنصة المعتمد'}
                  </span>
                </div>
                <p className="text-xs text-orange-100/90 leading-relaxed font-semibold">
                  متصل مباشرة بـ Cloud Firestore • صلاحيات الإدارة متحققة عبر جلسة Google الموثقة فقط.
                </p>
              </div>
            </div>

            {/* Direct Firebase & Firestore Console Quick-Access Buttons */}
            <div className="pt-3 border-t border-white/15 flex flex-wrap items-center gap-2.5">
              <a
                href="https://console.firebase.google.com/project/fluent-kite-mv0ns/overview"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3.5 rounded-xl bg-black/30 hover:bg-black/45 border border-white/25 text-white font-extrabold text-xs flex items-center gap-2 transition"
              >
                <Flame className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
                <span>لوحة تحكم Firebase</span>
                <ExternalLink className="w-3.5 h-3.5 text-orange-200" strokeWidth={2.25} />
              </a>

              <a
                href="https://console.firebase.google.com/project/fluent-kite-mv0ns/firestore/databases/ai-studio-a9d71f5e-1119-49f9-a9fd-4073fa2ecfc4/data"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3.5 rounded-xl bg-black/30 hover:bg-black/45 border border-white/25 text-white font-extrabold text-xs flex items-center gap-2 transition"
              >
                <Database className="w-4 h-4 text-amber-300" strokeWidth={2.3} />
                <span>قاعدة بيانات Firestore</span>
                <ExternalLink className="w-3.5 h-3.5 text-orange-200" strokeWidth={2.25} />
              </a>

              <a
                href="https://console.firebase.google.com/project/fluent-kite-mv0ns/authentication/users"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3.5 rounded-xl bg-black/30 hover:bg-black/45 border border-white/25 text-white font-extrabold text-xs flex items-center gap-2 transition"
              >
                <Users className="w-4 h-4 text-emerald-300" strokeWidth={2.3} />
                <span>حسابات Firebase Auth</span>
                <ExternalLink className="w-3.5 h-3.5 text-orange-200" strokeWidth={2.25} />
              </a>

              <a
                href="https://console.firebase.google.com/project/fluent-kite-mv0ns/analytics"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3.5 rounded-xl bg-black/30 hover:bg-black/45 border border-white/25 text-white font-extrabold text-xs flex items-center gap-2 transition"
              >
                <BarChart3 className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
                <span>تحليلات Firebase Analytics</span>
                <ExternalLink className="w-3.5 h-3.5 text-orange-200" strokeWidth={2.25} />
              </a>

              <a
                href="https://console.firebase.google.com/project/fluent-kite-mv0ns/authentication/settings"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3.5 rounded-xl bg-black/30 hover:bg-black/45 border border-white/25 text-white font-extrabold text-xs flex items-center gap-2 transition"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-300" strokeWidth={2.3} />
                <span>نطاقات تسجيل الدخول</span>
                <ExternalLink className="w-3.5 h-3.5 text-orange-200" strokeWidth={2.25} />
              </a>

              <button
                type="button"
                onClick={() => setIsDeployBoxOpen((o) => !o)}
                className="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-2 transition cursor-pointer shadow-sm"
              >
                <Rocket className="w-4 h-4 text-white" strokeWidth={2.3} />
                <span>{isDeployBoxOpen ? 'إخفاء أداة النشر' : 'نشر لـ GitHub و Vercel'}</span>
              </button>
            </div>
          </div>

          {/* Mobile One-Tap GitHub Push & Static Deploy Card */}
          {isDeployBoxOpen && (
            <div className="p-5 rounded-3xl bg-white dark:bg-[#191614] border-2 border-emerald-500/40 dark:border-emerald-700/50 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
                    <Rocket className="w-5 h-5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.35} />
                  </span>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900 dark:text-white">
                      رفع المشروع مباشرة إلى GitHub (لحل خطأ Vercel من الموبايل)
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400 font-semibold">
                      يرفع كل ملفات المشروع تلقائياً للريبو الفارغ في 5 ثوانٍ دون كمبيوتر ودون فك ضغط.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-stone-700 dark:text-stone-200 leading-relaxed font-semibold">
                  <span className="font-black text-emerald-700 dark:text-emerald-400">الخطوة 1:</span>{' '}
                  افتح رابط GitHub التالي (صلاحيات <code className="font-mono">repo + workflow</code> متعلمة جاهزة لبناء الـ APK تلقائياً) ← انزل للأسفل واضغط{' '}
                  <strong className="font-black">Generate token</strong> ثم انسخ الكود.
                </div>
                <a
                  href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=mammies-deploy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-white dark:hover:bg-stone-100 text-white dark:text-stone-900 font-black text-xs flex items-center justify-center gap-2 shrink-0 transition"
                >
                  <span>1) فتح GitHub Token جاهز</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <form onSubmit={handlePushToGitHub} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4 space-y-1">
                  <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-300">
                    اسم الريبو على GitHub (أو الرابط)
                  </label>
                  <input
                    type="text"
                    value={ghRepoInput}
                    onChange={(e) => setGhRepoInput(e.target.value)}
                    placeholder="مثال: mammies"
                    dir="ltr"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono text-stone-900 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-5 space-y-1">
                  <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-300">
                    كود الربط (الصق الـ Token هنا — لا يُحفظ)
                  </label>
                  <div className="relative">
                    <input
                      type={showGhToken ? 'text' : 'password'}
                      value={ghTokenInput}
                      onChange={(e) => {
                        setGhTokenInput(e.target.value);
                        if (ghPushError) setGhPushError(null);
                      }}
                      placeholder="ghp_..."
                      dir="ltr"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="w-full min-h-[44px] ps-3.5 pe-10 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono text-stone-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowGhToken((v) => !v)}
                      aria-label={showGhToken ? 'إخفاء الكود' : 'إظهار الكود'}
                      className="absolute end-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-white p-1 cursor-pointer"
                    >
                      {showGhToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={isPushingGithub}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60 shadow-sm"
                  >
                    {isPushingGithub ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Rocket className="w-4 h-4" />
                    )}
                    <span>{isPushingGithub ? 'جارٍ الرفع لـ GitHub...' : '2) رفع الملفات الآن'}</span>
                  </button>
                </div>
              </form>

              {ghPushError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs font-bold text-rose-700 dark:text-rose-300">
                  {ghPushError}
                </div>
              )}

              {ghPushResult && (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      تم رفع {ghPushResult.filesCount} ملف بنجاح إلى الفرع {ghPushResult.branch}!
                    </span>
                  </div>
                  <p className="text-xs text-stone-700 dark:text-stone-300 font-semibold leading-relaxed">
                    للمشروع المنشور مسبقاً (`mammies-4iq7.vercel.app`): يقوم <strong>Vercel</strong> بالتحديث التلقائي خلال دقيقة دون إنشاء مشروع جديد. وللاستيراد الأول استخدم الرابط المنسوخ بالضبط.
                  </p>
                  {ghPushResult.repoUrl && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-[#12100F] border border-emerald-200 dark:border-[#2E2A27] flex items-center justify-between gap-2 text-xs font-mono" dir="ltr">
                      <span className="truncate text-stone-800 dark:text-stone-200">{ghPushResult.repoUrl}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(ghPushResult.repoUrl);
                          setGhUrlCopied(true);
                          setTimeout(() => setGhUrlCopied(false), 2200);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-sans font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {ghUrlCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{ghUrlCopied ? 'تم النسخ' : 'نسخ رابط GitHub'}</span>
                      </button>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={
                        ghPushResult.repoUrl
                          ? `https://vercel.com/new/import?s=${encodeURIComponent(ghPushResult.repoUrl)}`
                          : 'https://vercel.com/new'
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-4 rounded-xl bg-stone-900 text-white font-black text-xs flex items-center gap-2"
                    >
                      <span>3) افتح Vercel واضغط Deploy</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href="https://vercel.com/dashboard"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-[#12100F] border border-stone-300 dark:border-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs flex items-center gap-2"
                    >
                      <span>لوحة Vercel (لمتابعة التحديث التلقائي)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {ghPushResult.repoUrl && (
                      <a
                        href={`${ghPushResult.repoUrl}/actions`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-black text-xs flex items-center gap-2"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>متابعة بناء ملف الـ APK تلقائياً</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Unified Android APK Direct Download URL Setting */}
              <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-black text-stone-900 dark:text-stone-100 flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>رابط تطبيق ماميز للأندرويد المباشر (وضع الأم + وضع الطفل APK)</span>
                  </div>
                  <span className="text-[10px] text-stone-500 font-mono">GitHub Releases Direct URL</span>
                </div>
                <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                  بعد اكتمال الرفع لـ GitHub، يبني GitHub Actions ملف <code className="font-mono">mammies-unified-v1.1.apk</code> تلقائياً في قسم <strong>Releases</strong> (أو رابط مباشر بصيغة <code className="font-mono" dir="ltr">https://github.com/&lt;user&gt;/&lt;repo&gt;/releases/download/latest-apk/mammies-unified-v1.1.apk</code>). الصق الرابط هنا ليظهر زر التحميل المباشر على نفس رابط الموقع لجميع الزوار.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={androidApkUrl}
                    onChange={(e) => setAndroidApkUrl(e.target.value)}
                    placeholder="https://github.com/username/mammies/releases/download/latest-apk/mammies-unified-v1.1.apk"
                    dir="ltr"
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#191614] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono text-stone-900 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => saveConfigUpdates({ androidApkUrl })}
                    className="min-h-[40px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>حفظ رابط الـ APK</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-200 dark:border-[#2E2A27] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-stone-500 dark:text-stone-400 font-semibold">
                  بديل بدون GitHub: يمكنك رفع ملف الموقع المترجم مباشرة على Cloudflare Pages (Upload assets)
                </span>
                <button
                  type="button"
                  onClick={handleDownloadReadyDist}
                  disabled={isDownloadingDist}
                  className="min-h-[36px] px-3 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-[#24201D] dark:hover:bg-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-[11px] flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  {isDownloadingDist ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isDownloadingDist ? 'جارٍ التجهيز...' : 'تحميل ملف الرفع الجاهز (ZIP)'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Luxury Deep Orange Live Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl orange-luxury-card space-y-1">
              <div className="flex items-center justify-between text-orange-100 text-xs font-bold">
                <span>الحسابات المسجلة</span>
                <Users className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.35} />
              </div>
              <div className="text-2xl font-black text-white font-mono tabular-nums">
                {usersList.length}
              </div>
              <div className="text-[11px] text-orange-100/90 font-semibold">
                + {visitorLeadsList.length} تواصل بالواتساب/البريد
              </div>
            </div>

            <div className="p-4 rounded-2xl orange-luxury-card space-y-1">
              <div className="flex items-center justify-between text-orange-100 text-xs font-bold">
                <span>الإيراد الشهري المتوقع</span>
                <CreditCard className="w-4 h-4 text-amber-300" strokeWidth={2.35} />
              </div>
              <div className="text-2xl font-black text-white font-mono tabular-nums">
                {appConfig.freeLaunchPromoEnabled ? 'مجاناً الآن' : `${estimatedRevenue} ج.م`}
              </div>
              <div className="text-[11px] text-orange-100/90 font-semibold">
                {appConfig.freeLaunchPromoEnabled
                  ? 'الفترة المجانية مفعلة للجميع (الإصدار الجديد)'
                  : `سعر الباقة: ${appConfig.proMonthlyPriceEgp} ج.م/شهر`}
              </div>
            </div>

            <div className="p-4 rounded-2xl orange-luxury-card space-y-1">
              <div className="flex items-center justify-between text-orange-100 text-xs font-bold">
                <span>هواتف الأطفال المربوطة</span>
                <Smartphone className="w-4 h-4 text-emerald-300" strokeWidth={2.35} />
              </div>
              <div className="text-2xl font-black text-white font-mono tabular-nums">
                {childrenCount}
              </div>
              <div className="text-[11px] text-amber-200 font-bold">
                {activeSosCount > 0 ? `${activeSosCount} استغاثة SOS نشطة` : 'كل الهواتف آمنة'}
              </div>
            </div>

            <div className="p-4 rounded-2xl orange-luxury-card space-y-1">
              <div className="flex items-center justify-between text-orange-100 text-xs sm:text-sm font-bold">
                <span>زوار وتفاعلات التطبيق</span>
                <Globe className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.35} />
              </div>
              <div className="text-2xl font-black text-white font-mono tabular-nums">
                {visitorsList.filter((v) => !v.eventType || v.eventType === 'app_open').length}
              </div>
              <div className="text-xs text-orange-100/90 font-semibold tabular-nums">
                إجمالي التفاعلات: {visitorsList.length} · خطط: {cmsProblems.length}
              </div>
            </div>
          </div>

          {/* Live Recharts Visitor & Geographic Analytics Dashboard in Main Overview */}
          <VisitorAnalyticsPanel
            visitors={visitorsList}
            isAdmin={isAdmin}
            appUrl={appUrl}
            onSignInGoogle={signInWithGoogle}
            registeredUsers={usersList}
            visitorLeads={visitorLeadsList}
            compactOverview
          />

          {/* Dedicated Scoped Project Development & Troubleshooting Assistant (Owner Only) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-black text-stone-900 dark:text-white">
                <Terminal className="w-4 h-4 text-[#1D4ED8]" strokeWidth={2.35} />
                <span>مساعد تطوير وصيانة مشروع ماميز (Mammies) (مخصص للمالك فقط)</span>
              </div>
              <button
                type="button"
                onClick={() => setIsDevAssistantOpen((o) => !o)}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-black text-xs transition cursor-pointer shrink-0 shadow-xs"
              >
                {isDevAssistantOpen ? 'تصغير صندوق التطوير' : 'فتح صندوق تطوير ماميز (Mammies)'}
              </button>
            </div>

            {isDevAssistantOpen && activeTab !== 'assistant' && (
              <ProjectDevAssistant
                appUrl={appUrl}
                usersCount={usersList.length}
                visitorsCount={visitorsList.length}
                activeSosCount={activeSosCount}
              />
            )}
          </div>

          {/* Embedded Quick AI Assistant Chat Box directly inside Admin Dashboard */}
          <div className="rounded-3xl orange-luxury-card overflow-hidden">
            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/15">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-2xl bg-black/25 border border-white/25 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5 text-[#FF9E44]" strokeWidth={2.35} />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    صندوق محادثة المساعد الذكي للأمهات (د. مريم وأ. سلمى)
                  </h3>
                  <p className="text-xs text-orange-100/90 font-semibold">
                    تجربة مباشرة لاستشارات الأمهات والتربية وصياغة الحلول التربوية.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickAiOpen((o) => !o)}
                className="min-h-[40px] px-4 rounded-xl bg-white text-[#7C2D12] hover:bg-orange-50 font-black text-xs transition cursor-pointer shrink-0 shadow-sm"
              >
                {isQuickAiOpen ? 'تصغير محادثة الأمهات' : 'فتح محادثة د. مريم وأ. سلمى'}
              </button>
            </div>

            {isQuickAiOpen && activeTab !== 'assistant' && (
              <div className="p-3 sm:p-4 bg-[#FAF8F5] dark:bg-[#12100F]">
                <AIChatModal
                  embedded
                  isOpen={true}
                  onClose={() => setIsQuickAiOpen(false)}
                  language="ar"
                  theme="light"
                />
              </div>
            )}
          </div>

          {/* Control Center Navigation Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {[
              { id: 'cms', label: 'المشكلات والمحتوى', icon: <BookOpen className="w-4 h-4" strokeWidth={2.3} /> },
              { id: 'assistant', label: 'التطوير والمساعد', icon: <Sparkles className="w-4 h-4" strokeWidth={2.3} /> },
              { id: 'services', label: 'ترتيب الخدمات', icon: <Layers className="w-4 h-4" strokeWidth={2.3} /> },
              { id: 'store_payments', label: 'المتجر والمحافظ', icon: <Wallet className="w-4 h-4" strokeWidth={2.3} /> },
              { id: 'monetization', label: 'الأسعار والحدود', icon: <Sliders className="w-4 h-4" strokeWidth={2.3} /> },
              { id: 'users', label: 'المشتركات', icon: <Crown className="w-4 h-4" strokeWidth={2.3} /> },
              { id: 'broadcast', label: 'الإعلانات والنشر', icon: <Bell className="w-4 h-4" strokeWidth={2.3} /> },
              { id: 'visitors', label: 'الزوار والتسويق', icon: <Globe className="w-4 h-4" strokeWidth={2.3} /> },
              { id: 'marketing_kit', label: 'قوالب النشر والريلز', icon: <Clapperboard className="w-4 h-4" strokeWidth={2.3} /> },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`min-h-[46px] px-3 rounded-xl font-black text-xs sm:text-sm transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                  activeTab === t.id
                    ? 'bg-[#EA580C] border-[#FF9E44] text-white shadow-md'
                    : 'orange-luxury-subcard hover:brightness-110 text-orange-50'
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>

          {/* TAB: MARKETING STUDIO (FACEBOOK & TIKTOK TEMPLATES + REELS CAPTIONS + BEST TIMES) */}
          {activeTab === 'marketing_kit' && (
            <MarketingKitStudio appUrl={appUrl} />
          )}

          {/* TAB: VISITORS & MARKETING ANALYTICS (FULL VIEW + PIXELS + RETARGETING) */}
          {activeTab === 'visitors' && (
            <VisitorAnalyticsPanel
              visitors={visitorsList}
              isAdmin={isAdmin}
              appUrl={appUrl}
              onSignInGoogle={signInWithGoogle}
              metaPixelId={appConfig.metaPixelId}
              tiktokPixelId={appConfig.tiktokPixelId}
              googleTagId={appConfig.googleTagId}
              isSavingPixels={isSaving}
              onSavePixelIds={(metaId, tiktokId, googleId) =>
                saveConfigUpdates({
                  metaPixelId: metaId,
                  tiktokPixelId: tiktokId,
                  googleTagId: googleId,
                })
              }
              registeredUsers={usersList}
              visitorLeads={visitorLeadsList}
            />
          )}

          {/* TAB 1: FULL CMS CRUD FOR CHILD PROBLEMS */}
          {activeTab === 'cms' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Add / Edit Problem Form */}
              <form
                onSubmit={handleSaveProblem}
                className="lg:col-span-6 p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200 dark:border-[#2E2A27]">
                  <h3 className="text-base font-black text-stone-900 dark:text-stone-50 flex items-center gap-2">
                    <Plus className="w-5 h-5 text-[#EA580C]" strokeWidth={2.3} />
                    <span>{editingProblemId ? 'تعديل مشكلة تربوية' : 'إضافة مشكلة وحل جديد للتطبيق'}</span>
                  </h3>
                  {editingProblemId && (
                    <button type="button" onClick={resetProblemForm} className="text-sm font-bold text-[#EA580C] underline cursor-pointer">
                      إلغاء التعديل
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={pTitleAr}
                    onChange={(e) => setPTitleAr(e.target.value)}
                    placeholder="عنوان المشكلة بالعربية *"
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm font-semibold"
                    required
                  />
                  <input
                    type="text"
                    value={pTitleEn}
                    onChange={(e) => setPTitleEn(e.target.value)}
                    placeholder="Title (English)"
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm font-semibold"
                  />
                  <input
                    type="text"
                    value={pCategoryAr}
                    onChange={(e) => setPCategoryAr(e.target.value)}
                    placeholder="التصنيف (مثال: النوم)"
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm font-semibold"
                  />
                  <div className="flex gap-2">
                    <select
                      value={pAgeGroup}
                      onChange={(e) => setPAgeGroup(e.target.value as AgeGroup)}
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm font-semibold"
                    >
                      <option value="toddler">البراعم (2 - 5 سنوات)</option>
                      <option value="school">المدرسة (6 - 10 سنوات)</option>
                      <option value="teen">المراهقة (11 - 15 سنة)</option>
                    </select>
                    <input
                      type="text"
                      value={pEmoji}
                      onChange={(e) => setPEmoji(e.target.value)}
                      className="w-14 text-center min-h-[44px] rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-base"
                      title="رمز تعبيري"
                    />
                  </div>
                </div>

                <textarea
                  value={pWhyAr}
                  onChange={(e) => setPWhyAr(e.target.value)}
                  rows={2}
                  placeholder="سيكولوجية الطفل: لماذا يتصرف الطفل هكذا؟ *"
                  className="w-full p-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm"
                  required
                />

                <textarea
                  value={pStepsAr}
                  onChange={(e) => setPStepsAr(e.target.value)}
                  rows={3}
                  placeholder="خطوات الحل الفورية للأم (اكتبي كل خطوة في سطر جديد) *"
                  className="w-full p-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm"
                  required
                />

                <input
                  type="text"
                  value={pScriptAr}
                  onChange={(e) => setPScriptAr(e.target.value)}
                  placeholder="العبارة البديلة للصراخ (تقولها الأم لطفلها)"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm"
                />

                <input
                  type="text"
                  value={pAvoidAr}
                  onChange={(e) => setPAvoidAr(e.target.value)}
                  placeholder="ما يجب تجنبه تماماً"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm"
                />

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full min-h-[46px] rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-sm transition cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  {isSaving ? 'جارٍ الحفظ...' : editingProblemId ? 'حفظ التعديلات في السحابة' : 'إضافة ونشر المشكلة فوراً'}
                </button>
              </form>

              {/* Existing CMS Problems List */}
              <div className="lg:col-span-6 p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200 dark:border-[#2E2A27]">
                  <h3 className="text-sm font-black text-stone-900 dark:text-stone-50">
                    المحتوى المحفوظ ({cmsProblems.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleSeedDefaultProblems}
                    disabled={isSaving}
                    className="min-h-[36px] px-3 rounded-lg bg-[#0F766E] hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>استيراد الدليل الأساسي (8 خطط)</span>
                  </button>
                </div>

                {cmsProblems.length === 0 ? (
                  <div className="p-6 text-center rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-dashed border-stone-300 dark:border-[#2E2A27] space-y-2">
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      لا توجد خطط محفوظة بعد في قاعدة البيانات السحابية. اضغطي «استيراد الدليل الأساسي» لتخصيصها أو أضيفي مشكلة جديدة من النموذج المجاور.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                    {cmsProblems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs font-bold text-stone-900 dark:text-stone-100">
                            <span>{item.emoji}</span>
                            <span className="truncate">{item.titleAr}</span>
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                            {item.categoryAr} · {item.published ? 'منشور للأمهات' : 'مخفي'}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleLoadProblemIntoForm(item)}
                            className="p-2 rounded-lg border border-stone-200 dark:border-[#2E2A27] text-stone-600 dark:text-stone-300 hover:text-[#1D4ED8] cursor-pointer"
                            title="تعديل"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleProblemPublished(item)}
                            className="p-2 rounded-lg border border-stone-200 dark:border-[#2E2A27] text-stone-600 dark:text-stone-300 hover:text-teal-700 cursor-pointer"
                            title={item.published ? 'إخفاء' : 'نشر'}
                          >
                            {item.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProblem(item.id)}
                            className="p-2 rounded-lg border border-stone-200 dark:border-[#2E2A27] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            title="حذف نهائي"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: OWNER DEV ASSISTANT, AI ASSISTANT & CUSTOMER SERVICE DIALOG */}
          {activeTab === 'assistant' && (
            <div className="space-y-6">
              <ProjectDevAssistant
                appUrl={appUrl}
                usersCount={usersList.length}
                visitorsCount={visitorsList.length}
                activeSosCount={activeSosCount}
              />

              {/* Prominent Embedded AI Assistant Chat Box for Owner */}
              <div className="p-5 sm:p-6 rounded-3xl orange-luxury-card space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#FF7900]/30">
                  <div className="flex items-center gap-2.5 text-base font-black text-white">
                    <span className="w-9 h-9 rounded-xl bg-[#FF7900]/20 border border-[#FF7900]/50 flex items-center justify-center">
                      <Bot className="w-5 h-5 text-[#FF7900]" strokeWidth={2.25} />
                    </span>
                    <span>صندوق محادثة الذكاء الاصطناعي للمالك</span>
                  </div>
                  <span className="text-xs font-bold text-orange-200">
                    د. مريم (طبي وتربوي) & أ. سلمى (أسري واجتماعي)
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-orange-100/95 leading-relaxed">
                  تحدّث مع المساعد الذكي مباشرة من لوحة الإدارة لصياغة ردود احترافية، كتابة محتوى تربوي جديد، أو مساعدة العملاء بسرعة.
                </p>

                <div className="rounded-2xl overflow-hidden border border-[#FF7900]/45 shadow-lg">
                  <AIChatModal
                    embedded
                    isOpen={true}
                    onClose={() => {}}
                    language="ar"
                    theme="dark"
                  />
                </div>
              </div>

              {/* Customer Service Dialog Configuration Form */}
              <div className="p-5 rounded-3xl orange-luxury-card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#FF7900]/30">
                  <div className="flex items-center gap-2 text-sm font-black text-white">
                    <Headphones className="w-5 h-5 text-[#FF7900]" strokeWidth={2.25} />
                    <span>إعدادات «صندوق حوار خدمة العملاء» الظاهر للأمهات</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs font-bold text-orange-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customerServiceEnabled}
                        onChange={(e) => setCustomerServiceEnabled(e.target.checked)}
                        className="w-4 h-4 accent-[#FF7900]"
                      />
                      <span>{customerServiceEnabled ? 'مفعّل' : 'معطّل'}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        saveConfigUpdates({
                          customerServiceWhatsapp,
                          customerServicePhone,
                          customerServiceWelcomeMsg,
                          customerServiceEnabled,
                        });
                      }}
                      disabled={isSaving}
                      className="min-h-[40px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
                    >
                      <Check className="w-4 h-4" strokeWidth={2.25} />
                      <span>{isSaving ? 'جارٍ الحفظ...' : 'حفظ خدمة العملاء'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-orange-100 mb-1">
                      رقم واتساب خدمة العملاء (مع كود الدولة - مثال: 201220711637):
                    </label>
                    <input
                      type="text"
                      value={customerServiceWhatsapp}
                      onChange={(e) => setCustomerServiceWhatsapp(e.target.value)}
                      placeholder="201220711637"
                      className="w-full min-h-[42px] px-3.5 rounded-xl orange-luxury-subcard text-white placeholder-orange-200/50 text-xs font-mono"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-[#FF7900]/20">
                      <span className="text-[11px] font-mono text-orange-200 select-all truncate max-w-[240px]">
                        https://wa.me/{(() => {
                          const d = customerServiceWhatsapp.replace(/[^0-9]/g, '');
                          return d.startsWith('01') && d.length === 11 ? `2${d}` : d;
                        })()}
                      </span>
                      <a
                        href={`https://wa.me/${(() => {
                          const d = customerServiceWhatsapp.replace(/[^0-9]/g, '');
                          return d.startsWith('01') && d.length === 11 ? `2${d}` : d;
                        })()}?text=${encodeURIComponent('أهلاً بكِ في إدارة تطبيق ماميز، كيف يمكننا مساعدتك اليوم؟')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center gap-1.5 shadow-xs"
                      >
                        <MessageCircle className="w-3.5 h-3.5" strokeWidth={2.25} />
                        <span>مراسلة واتساب</span>
                      </a>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-orange-100 mb-1">
                      رقم الاتصال الهاتفي السريع للدعم:
                    </label>
                    <input
                      type="text"
                      value={customerServicePhone}
                      onChange={(e) => setCustomerServicePhone(e.target.value)}
                      placeholder="01220711637"
                      className="w-full min-h-[42px] px-3.5 rounded-xl orange-luxury-subcard text-white placeholder-orange-200/50 text-xs font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-orange-100 mb-1">
                      رسالة الترحيب بصندوق خدمة العملاء:
                    </label>
                    <textarea
                      value={customerServiceWelcomeMsg}
                      onChange={(e) => setCustomerServiceWelcomeMsg(e.target.value)}
                      rows={2}
                      placeholder="أهلاً بكِ في خدمة عملاء ماميز! كيف يمكننا مساعدتك اليوم؟"
                      className="w-full p-3 rounded-xl orange-luxury-subcard text-white placeholder-orange-200/50 text-xs leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: CORE SERVICES REORDERING & ICONS */}
          {activeTab === 'services' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-[#2E2A27]">
                <div>
                  <h3 className="text-base sm:text-lg font-black text-stone-900 dark:text-stone-50 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-[#EA580C]" strokeWidth={2.3} />
                    <span>ترتيب وإدارة أيقونات وخدمات التطبيق</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1">
                    يمكنك تغيير ترتيب ظهور الخدمات على الصفحة الرئيسية، أو تقديم خدمة على أخرى بضغطة زر.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => saveConfigUpdates({ activeServicesOrder: servicesOrder })}
                  className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer shadow-sm shrink-0"
                >
                  <Check className="w-4 h-4" strokeWidth={2.3} />
                  <span>{isSaving ? 'جارٍ الحفظ...' : 'حفظ الترتيب الجديد في السحابة'}</span>
                </button>
              </div>

              {/* Services Reorderable List */}
              <div className="space-y-2.5">
                {servicesOrder.map((serviceId, index) => {
                  const meta = ALL_SERVICES_INFO[serviceId] || {
                    title: serviceId,
                    desc: 'خدمة في تطبيق ماميز',
                    badge: 'خدمة',
                    icon: '✨',
                  };

                  const handleMoveUp = () => {
                    if (index === 0) return;
                    const newOrder = [...servicesOrder];
                    const temp = newOrder[index - 1];
                    newOrder[index - 1] = newOrder[index];
                    newOrder[index] = temp;
                    setServicesOrder(newOrder);
                  };

                  const handleMoveDown = () => {
                    if (index === servicesOrder.length - 1) return;
                    const newOrder = [...servicesOrder];
                    const temp = newOrder[index + 1];
                    newOrder[index + 1] = newOrder[index];
                    newOrder[index] = temp;
                    setServicesOrder(newOrder);
                  };

                  return (
                    <div
                      key={serviceId}
                      className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl orange-luxury-card flex items-center justify-center font-black text-sm font-mono tabular-nums text-[#FF9E44]">
                          {index + 1}
                        </span>
                        <span className="text-xl">{meta.icon}</span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-sm font-black text-stone-900 dark:text-stone-100">
                            <span>{meta.title}</span>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <span className="text-xs font-bold text-[#EA580C] dark:text-[#FF9E44]">
                              {meta.badge}
                            </span>
                          </div>
                          <div className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-0.5">
                            {meta.desc}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleMoveUp}
                          disabled={index === 0}
                          className="p-2 rounded-lg border border-stone-200 dark:border-[#2E2A27] text-stone-600 dark:text-stone-300 hover:text-[#1D4ED8] disabled:opacity-30 cursor-pointer"
                          title="تحريك لأعلى"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleMoveDown}
                          disabled={index === servicesOrder.length - 1}
                          className="p-2 rounded-lg border border-stone-200 dark:border-[#2E2A27] text-stone-600 dark:text-stone-300 hover:text-[#1D4ED8] disabled:opacity-30 cursor-pointer"
                          title="تحريك لأسفل"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: STORE & EGYPTIAN WALLETS / VISA */}
          {activeTab === 'store_payments' && (
            <div className="space-y-6">
              {/* Overview Banner */}
              <div className="p-5 rounded-3xl bg-linear-to-r from-emerald-950/20 via-teal-950/20 to-blue-950/20 border border-emerald-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-black text-stone-900 dark:text-stone-50">
                    <Wallet className="w-4 h-4 text-emerald-600" />
                    <span>متجر التطبيق والدفع عبر المحافظ الإلكترونية المصرية والفيزا</span>
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 leading-relaxed">
                    اربط تطبيق ماميز بأرقام فودافون كاش، إنستاباي، كود فوري، وبوابات الدفع الإلكتروني لاستقبال أثمان الاشتراكات فوراً.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    saveConfigUpdates({
                      vodafoneCashNumber,
                      instapayHandle,
                      fawryServiceCode,
                      paymentInstructions,
                      customStoreUrl,
                    })
                  }
                  className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center gap-2 cursor-pointer shadow-xs shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSaving ? 'جارٍ الحفظ...' : 'حفظ إعدادات المتجر والدفع'}</span>
                </button>
              </div>

              {/* Wallets & Accounts Config */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-4">
                <h3 className="text-sm font-black text-stone-900 dark:text-stone-50 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span>بيانات التحويل للمحافظ المصرية وإنستاباي (تظهر للمشتركات)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                      📱 رقم فودافون كاش / المحافظ الذكية:
                    </label>
                    <input
                      type="text"
                      value={vodafoneCashNumber}
                      onChange={(e) => setVodafoneCashNumber(e.target.value)}
                      placeholder="01100460241"
                      className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono font-bold"
                    />
                    <span className="text-[10px] text-stone-500 mt-1 block">فودافون كاش، أورنج، اتصالات، وي كاش</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                      ⚡ عنوان إنستاباي (InstaPay Handle):
                    </label>
                    <input
                      type="text"
                      value={instapayHandle}
                      onChange={(e) => setInstapayHandle(e.target.value)}
                      placeholder="01100460241"
                      className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono font-bold"
                    />
                    <span className="text-[10px] text-stone-500 mt-1 block">عنوان IPA أو رقم هاتف التحويل اللحظي</span>
                    {instapayTypoWarning && (
                      <div className="mt-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px] font-bold space-y-1.5">
                        <div className="flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>{instapayTypoWarning}</span>
                        </div>
                        {instapayHandle.includes('@') && (
                          <button
                            type="button"
                            onClick={() => {
                              const prefix = instapayHandle.split('@')[0].trim();
                              setInstapayHandle(`${prefix}@instapay`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-black cursor-pointer"
                          >
                            تصحيح تلقائي إلى {instapayHandle.split('@')[0].trim()}@instapay (ثم اضغط حفظ)
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                      🏪 كود خدمة فوري (Fawry Pay Code):
                    </label>
                    <input
                      type="text"
                      value={fawryServiceCode}
                      onChange={(e) => setFawryServiceCode(e.target.value)}
                      placeholder="78890"
                      className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono font-bold"
                    />
                    <span className="text-[10px] text-stone-500 mt-1 block">كود الخدمة للدفع عبر ماكينات فوري</span>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                      🌐 رابط بوابة الدفع الإلكتروني (XPay / فيزا / ماستركارد / فوري):
                    </label>
                    <input
                      type="url"
                      value={customStoreUrl}
                      onChange={(e) => setCustomStoreUrl(e.target.value)}
                      placeholder="https://community.xpay.app/... أو رابط الدفع من XPay"
                      className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono"
                    />
                    <span className="text-[10px] text-stone-500 mt-1 block">
                      بعد وصول رسالة موافقة XPay: انسخ رابط الدفع (Payment Link) أو رابط المتجر من لوحة XPay وضعه هنا ثم اضغط حفظ.
                    </span>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                      📝 تعليمات التحويل والتأكيد التي تظهر للأمهات:
                    </label>
                    <textarea
                      value={paymentInstructions}
                      onChange={(e) => setPaymentInstructions(e.target.value)}
                      rows={3}
                      placeholder="حوّل قيمة الاشتراك على المحفظة الإلكترونية 01100460241 ثم أرسل صورة الإيصال عبر زر الواتساب للتفعيل الفوري."
                      className="w-full p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* Actionable Legal & Technical Procedures Guide for the Owner */}
              <div className="p-5 rounded-3xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
                  <HelpCircle className="w-4 h-4 text-[#1D4ED8]" />
                  <span>خطوات ربط بوابة الدفع XPay والمحافظ في مصر</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-2">
                    <div className="font-bold text-[#1D4ED8] dark:text-[#60A5FA] flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4" />
                      <span>الخطوة فور وصول رسالة تأكيد XPay</span>
                    </div>
                    <p>
                      بمجرد وصول بريد الموافقة وتفعيل حسابك على <strong>XPay</strong>:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-[11px] text-stone-500 dark:text-stone-400">
                      <li>ادخل لوحة تحكم XPay وأنشئ <strong>رابط دفع (Payment Link)</strong> بالأسعار الجديدة (49 / 79 / 99 ج.م) أو انسخ رابط متجرك المباشر.</li>
                      <li>الصق الرابط في خانة <strong>«رابط بوابة الدفع الإلكتروني (XPay)»</strong> بالأعلى واضغط <strong>حفظ</strong> ليظهر زر الدفع للأمهات فوراً.</li>
                      <li>اربط حسابك البنكي داخل XPay لاستلام التحويلات، وإذا أردت تفعيلاً آلياً بالكامل لاحقاً انسخ <strong>API Key</strong> و <strong>Community ID</strong> لنربطهما مباشرة بالسيرفر.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-2">
                    <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>الدفع الموازي السريع (فودافون كاش وإنستاباي)</span>
                    </div>
                    <p>
                      بجانب XPay، تعمل المحافظ وإنستاباي فوراً لزيادة المبيعات مع من لا تملك بطاقة بنكية:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-[11px] text-stone-500 dark:text-stone-400">
                      <li>رقم محفظتك وعنوان إنستاباي ظاهرين للأمهات مع زر نسخ سريع.</li>
                      <li>عند استلام التحويل، ادخل تبويب <strong>«المشتركات»</strong> واضغط زر <strong>«تفعيل الباقة»</strong> بثانية واحدة.</li>
                      <li>تأكد من إلغاء تحديد «الفترة المجانية الكاملة» في تبويب <strong>«الأسعار والحدود»</strong> لتظهر الأسعار وزر XPay للجميع.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Live Subscription Orders & Manual Transfers Table */}
              <div className="pt-2">
                <OrderHistory isAdmin={true} language="ar" />
              </div>
            </div>
          )}

          {/* TAB: MONETIZATION, PRICING & DEVICE LIMITS */}
          {activeTab === 'monetization' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-stone-900 dark:text-stone-50">
                    إعدادات الباقات والأسعار وحدود الأجهزة
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    الأسعار المخطط لها مستقبلاً: 99 ج.م (هاتف الأم + هاتف الابن) · 150 ج.م (هاتفان) · 200 ج.م (3 هواتف) + 50 ج.م لكل هاتف إضافي.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setPlan1DevicePriceEgp(99);
                    setPlan2DevicesPriceEgp(150);
                    setPlan3DevicesPriceEgp(200);
                    setProMonthlyPriceEgp(99);
                    void saveConfigUpdates({
                      plan1DevicePriceEgp: 99,
                      plan2DevicesPriceEgp: 150,
                      plan3DevicesPriceEgp: 200,
                      proMonthlyPriceEgp: 99,
                    });
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition cursor-pointer shrink-0 shadow-xs"
                >
                  تطبيق تسعير الباقات المخطط (99 / 150 / 200 ج.م)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
                    سعر باقة هاتف واحد (ج.م / شهرياً):
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={plan1DevicePriceEgp}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPlan1DevicePriceEgp(val);
                      setProMonthlyPriceEgp(val);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
                    سعر باقة هاتفين (ج.م / شهرياً):
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={plan2DevicesPriceEgp}
                    onChange={(e) => setPlan2DevicesPriceEgp(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
                    سعر باقة 3 هواتف (ج.م / شهرياً):
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={plan3DevicesPriceEgp}
                    onChange={(e) => setPlan3DevicesPriceEgp(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
                    أقصى هواتف (التجربة المجانية 24 ساعة):
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={maxFreeDevices}
                    onChange={(e) => setMaxFreeDevices(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
                    أقصى هواتف (الباقة المدفوعة Pro):
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={maxProDevices}
                    onChange={(e) => setMaxProDevices(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
                    بريد أو رقم تفعيل الاشتراكات:
                  </label>
                  <input
                    type="text"
                    value={supportContact}
                    onChange={(e) => setSupportContact(e.target.value)}
                    placeholder="WhatsApp أو البريد"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFF4EB] dark:bg-[#FF7900]/10 border border-[#FF7900]/40 space-y-2">
                <label className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm font-black text-[#111114] dark:text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={freeLaunchPromoEnabled}
                    onChange={(e) => setFreeLaunchPromoEnabled(e.target.checked)}
                    className="w-4 h-4 mt-0.5 sm:mt-0 accent-[#FF7900] shrink-0"
                  />
                  <span>
                    تفعيل الفترة المجانية الكاملة (إخفاء كل الأسعار وفتح الاشتراكات مجاناً للجميع بمناسبة الإصدار الجديد)
                  </span>
                </label>
                <p className="text-[11px] text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  عند إلغاء تحديد هذا الخيار والضغط على حفظ، تظهر باقات الأسعار (49 / 79 / 99 ج.م) وطرق الدفع عبر XPay والمحافظ فوراً مع بقاء 24 ساعة تجربة مجانية للمستخدمين الجدد.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={proPlanEnabled}
                    onChange={(e) => setProPlanEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#FF7900]"
                  />
                  <span>تفعيل عروض الباقة المدفوعة Pro للمستخدمين</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    className="w-4 h-4 accent-amber-600"
                  />
                  <span>تفعيل شريط تنبيه الصيانة للزوار</span>
                </label>
              </div>

              <button
                type="button"
                disabled={isSaving}
                onClick={() =>
                  saveConfigUpdates({
                    maxFreeDevices,
                    maxProDevices,
                    plan1DevicePriceEgp,
                    plan2DevicesPriceEgp,
                    plan3DevicesPriceEgp,
                    proMonthlyPriceEgp: plan1DevicePriceEgp,
                    freeLaunchPromoEnabled,
                    proPlanEnabled,
                    maintenanceMode,
                    supportContact,
                  })
                }
                className="min-h-[46px] px-6 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-sm transition flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <RefreshCw className="w-4 h-4" strokeWidth={2.3} />
                <span>حفظ وتطبيق الإعدادات على كل التطبيق</span>
              </button>
            </div>
          )}

          {/* TAB 3: USERS & SUBSCRIPTION MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-stone-900 dark:text-stone-50">
                    إدارة الأمهات وتفعيل باقات Pro المدفوعة
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    رقّي حساب أي أم إلى Pro بعد استلام الاشتراك لفتح {appConfig.maxProDevices} هواتف أطفال لها فوراً.
                  </p>
                </div>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="بحث بالاسم أو البريد..."
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs w-full sm:w-64"
                />
              </div>

              {/* Bulk Re-engagement & Email Outreach Box */}
              <div className="p-4 rounded-2xl bg-orange-50/80 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-black text-stone-900 dark:text-orange-100 flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#EA580C]" />
                    <span>مراسلة واسترجاع المسجلين ({registeredEmails.length} بريد متاح)</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={registeredEmails.length === 0}
                      onClick={() => {
                        navigator.clipboard?.writeText(registeredEmails.join(', '));
                        setCopiedAllEmails(true);
                        setTimeout(() => setCopiedAllEmails(false), 2500);
                      }}
                      className="min-h-[36px] px-3 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-white dark:hover:bg-stone-100 text-white dark:text-stone-900 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      {copiedAllEmails ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedAllEmails ? 'تم نسخ الإيميلات' : 'نسخ جميع الإيميلات'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(`${bulkBcc.subject}\n\n${bulkBcc.bodyText}`);
                        setCopiedEmailTemplate(true);
                        setTimeout(() => setCopiedEmailTemplate(false), 2500);
                      }}
                      className="min-h-[36px] px-3 rounded-xl border border-stone-300 dark:border-[#3A3430] bg-white dark:bg-[#1B1917] text-stone-800 dark:text-stone-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedEmailTemplate ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-[#EA580C]" />}
                      <span>{copiedEmailTemplate ? 'تم نسخ الرسالة' : 'نسخ نص رسالة الاعتذار'}</span>
                    </button>

                    {registeredEmails.length > 0 && (
                      <a
                        href={bulkBcc.mailtoUrl}
                        className="min-h-[36px] px-3.5 rounded-xl orange-luxury-accent text-white font-black text-xs flex items-center gap-1.5 shadow-xs"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>إرسال بريد جماعي (BCC) الآن</span>
                      </a>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                  ملاحظة تقنية: الحسابات التي سجّلت بـ Google يظهر بريدها هنا للمراسلة المباشرة. أما الزوار المجهولون الذين فتحوا الرابط دون تسجيل دخول فلا يكشف المتصفح أرقامهم أو إيميلاتهم — ويتم استرجاعهم عبر <strong>«شريط الإعلان العلوي المباشر»</strong> في تبويب الإعلانات + <strong>منشور التحديث</strong> في جروبات/حملات الإعلان + <strong>Meta/TikTok Pixel</strong>.
                </p>
              </div>

              {/* Pending Subscription Requests Card */}
              {subscriptionRequests.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-black text-amber-900 dark:text-amber-200">
                      <Wallet className="w-4 h-4 text-amber-600" />
                      <span>
                        طلبات الاشتراك والتحويل الواردة من المتجر ({subscriptionRequests.filter((r) => r.status === 'pending').length} معلّق)
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {subscriptionRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-3.5 rounded-xl bg-white dark:bg-[#1B1917] border border-amber-200 dark:border-[#2E2A27] flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2 text-sm font-black text-stone-900 dark:text-stone-100">
                            <span>{req.name}</span>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                              {req.amountEgp} ج.م
                            </span>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <span className="text-stone-600 dark:text-stone-300 font-semibold">{req.planTitle}</span>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <span className={req.status === 'approved' ? 'text-teal-700 dark:text-teal-300 font-bold' : 'text-amber-700 dark:text-amber-300 font-bold'}>
                              {req.status === 'approved' ? 'تم التفعيل' : 'في انتظار المراجعة'}
                            </span>
                          </div>
                          <div className="text-xs text-stone-600 dark:text-stone-400 font-mono">
                            البريد: {req.email} · الهاتف: {req.phone || 'غير مسجل'} · رقم العملية: {req.transferRefNumber}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {req.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleApproveSubscriptionRequest(req)}
                              className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition shadow-xs"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>تأكيد وتفعيل Pro فوراً</span>
                            </button>
                          )}
                          <a
                            href={`https://wa.me/${(req.phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                              `السلام عليكم أختي ${req.name}، بخصوص اشتراكك في باقة ماميز Pro...`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-[#2E2A27] text-stone-700 dark:text-stone-300 hover:text-emerald-600 text-xs font-bold flex items-center gap-1 transition"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>مراسلة</span>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                {filteredUsers.map((u) => (
                  <div
                    key={u.uid}
                    className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-sm font-black text-stone-900 dark:text-stone-100">
                        <span>{u.displayName}</span>
                        {u.plan !== 'free' && (
                          <>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <span className="text-[#EA580C] dark:text-[#FF9E44] text-xs font-black">PRO</span>
                          </>
                        )}
                        {u.role === 'admin' && (
                          <>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 text-xs font-black">المالك</span>
                          </>
                        )}
                        {u.status === 'suspended' && (
                          <>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <span className="text-rose-600 dark:text-rose-400 text-xs font-black">موقوف</span>
                          </>
                        )}
                      </div>
                      <div className="text-xs text-stone-600 dark:text-stone-400 font-mono mt-0.5">
                        {u.email}
                      </div>
                    </div>

                    {u.role !== 'admin' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleUserPlan(u)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold cursor-pointer transition ${
                            u.plan !== 'free'
                              ? 'bg-stone-200 dark:bg-[#24211F] text-stone-700 dark:text-stone-200'
                              : 'bg-[#0F766E] hover:bg-teal-800 text-white'
                          }`}
                        >
                          {u.plan !== 'free' ? 'إرجاع للمجانية' : 'تفعيل باقة Pro'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(u)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold cursor-pointer border transition ${
                            u.status === 'suspended'
                              ? 'border-teal-600 text-teal-700 dark:text-teal-400'
                              : 'border-rose-300 text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {u.status === 'suspended' ? 'إعادة التفعيل' : 'إيقاف الحساب'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: LIVE BROADCAST & GOOGLE PLAY PACKAGER */}
          {activeTab === 'broadcast' && (
            <div className="space-y-5">
              {/* 1. Dedicated Hero Space Card (100% Independent — does NOT show in top bar or other pages) */}
              <div className="p-5 rounded-3xl bg-[#FFF8F2] dark:bg-[#1E1915] border border-[#F8DEC7] dark:border-orange-700/35 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-black text-[#181B22] dark:text-white">
                      <Sparkles className="w-4 h-4 text-[#F26E1B]" />
                      <span>مساحتك الخاصة في الرئيسية فقط (بوستر شكراً ماما / تهنئة / حكمة)</span>
                    </div>
                    <p className="text-xs text-[#647082] dark:text-neutral-400 mt-0.5">
                      منفصلة تماماً — أي كلمة تنشرها هنا تظهر فقط داخل البطاقة الرئيسية ولا تذهب للشريط العلوي أو أي صفحة أخرى.
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-black ${heroCardActive ? 'bg-[#EBF7F5] text-[#0F766E]' : 'bg-white text-[#647082] border border-[#E8ECF2]'}`}>
                    {heroCardActive ? 'تعرض رسالتك الآن' : 'تعرض بوستر: شكراً ماما'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    {
                      label: 'شكراً ماما',
                      title: 'شكراً ماما',
                      body: 'شكراً لكل أم تثق في ماميز — عينكِ التي لا تنام على أسرتكِ.',
                    },
                    {
                      label: 'رمضان كريم',
                      title: 'رمضان كريم',
                      body: 'كل عام وأنتِ وأسرتكِ بخير وبركة واطمئنان.',
                    },
                    {
                      label: 'رأس السنة',
                      title: 'سنة جديدة سعيدة',
                      body: 'نتمنى لكِ ولأولادكِ عاماً مليئاً بالصحة والسعادة وراحة البال.',
                    },
                    {
                      label: 'حكمة يومية',
                      title: 'حكمة اليوم',
                      body: 'الهدوء وقت الموقف الصعب يعلّم طفلكِ الأمان أكثر من ألف نصيحة.',
                    },
                  ].map((preset) => (
                    <button
                      key={`hero-${preset.label}`}
                      type="button"
                      onClick={() => {
                        setHeroCardTitle(preset.title);
                        setHeroCardBody(preset.body);
                        setHeroCardActive(true);
                      }}
                      className="min-h-[36px] px-3.5 rounded-xl bg-white hover:bg-[#FFF0E2] border border-[#F8DEC7] text-[#B45309] dark:bg-[#2A211A] dark:border-orange-700/40 dark:text-orange-200 font-black text-xs cursor-pointer transition"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <input
                      type="text"
                      maxLength={ANNOUNCEMENT_TITLE_MAX}
                      value={heroCardTitle}
                      onChange={(e) => setHeroCardTitle(e.target.value)}
                      placeholder="عنوان عريض (مثال: شكراً ماما)"
                      className="w-full min-h-[44px] bg-white dark:bg-[#12100F] border border-[#E8ECF2] dark:border-[#2E2A27] rounded-xl px-3 text-sm font-bold"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <input
                      type="text"
                      maxLength={ANNOUNCEMENT_BODY_MAX}
                      value={heroCardBody}
                      onChange={(e) => setHeroCardBody(e.target.value)}
                      placeholder="رسالتك أو حكمتك القصيرة للأمهات..."
                      className="w-full min-h-[44px] bg-white dark:bg-[#12100F] border border-[#E8ECF2] dark:border-[#2E2A27] rounded-xl px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      setHeroCardActive(true);
                      saveConfigUpdates({
                        heroCardTitle,
                        heroCardBody,
                        heroCardActive: true,
                      });
                    }}
                    className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-sm transition flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" strokeWidth={2.2} />
                    <span>نشر في مساحتي بالرئيسية فقط</span>
                  </button>

                  {heroCardActive && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setHeroCardActive(false);
                        saveConfigUpdates({ heroCardActive: false });
                      }}
                      className="min-h-[44px] px-4 rounded-xl bg-white hover:bg-stone-100 border border-[#E8ECF2] text-[#181B22] dark:bg-[#24201D] dark:text-stone-200 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <EyeOff className="w-4 h-4" />
                      <span>رجوع لبوستر «شكراً ماما»</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 2. Separate Top Global Announcement Strip */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
                    <Bell className="w-4 h-4 text-amber-600" />
                    <span>الشريط الإعلاني العلوي لباقي الصفحات (منفصل عن الرئيسية)</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      {
                        label: 'تهنئة رمضان',
                        title: 'رمضان كريم وكل عام وأسرتكِ بخير',
                        body: 'أجمل التهاني لكل أم مصرية وعربية بمناسبة شهر رمضان المبارك — ربنا يحفظ أولادكم ويملى بيوتكم بالخير والبركة.',
                      },
                      {
                        label: 'رأس السنة',
                        title: 'كل عام وأسرتكِ بسعادة واطمئنان',
                        body: 'مع بداية عام جديد، نتمنى لكِ ولأولادكِ أياماً هادئة مليئة بالنجاح والصحة وراحة البال.',
                      },
                      {
                        label: 'حكمة يومية',
                        title: 'حكمة اليوم للأم',
                        body: 'الهدوء وقت الموقف الصعب يعلّم طفلكِ الأمان أكثر من ألف نصيحة — خدي نفساً عميقاً قبل الكلام.',
                      },
                      {
                        label: 'شكر الأمهات',
                        title: 'شكراً لكل أم تثق في ماميز',
                        body: 'وجودكِ معنا هو سبب تطور ماميز كل يوم — عينكِ التي لا تنام على أسرتكِ وراحة بالكِ أولويتنا الأولى.',
                      },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setNotifTitle(preset.title);
                          setNotifBody(preset.body);
                          setNotifActive(true);
                        }}
                        className="min-h-[34px] px-3 rounded-xl bg-[#FFF5EB] hover:bg-[#FFE9D6] border border-[#F8DEC7] text-[#B45309] dark:bg-orange-950/40 dark:border-orange-700/40 dark:text-orange-200 font-black text-xs cursor-pointer transition"
                      >
                        {preset.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const preset = buildRelaunchAnnouncementPreset();
                        setNotifTitle(preset.title);
                        setNotifBody(preset.body);
                        setNotifActive(true);
                      }}
                      className="min-h-[34px] px-3 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>رسالة عودة الخدمة</span>
                    </button>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifActive}
                        onChange={(e) => setNotifActive(e.target.checked)}
                        className="w-4 h-4 accent-[#1D4ED8]"
                      />
                      <span>{notifActive ? 'ظاهر الآن' : 'مخفي'}</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <input
                      type="text"
                      maxLength={ANNOUNCEMENT_TITLE_MAX}
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      placeholder="عنوان الإعلان"
                      className="w-full min-h-[42px] bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] rounded-xl px-3 text-xs"
                    />
                    <div className="text-[10px] text-stone-500 font-mono text-left" dir="ltr">
                      {notifTitle.length}/{ANNOUNCEMENT_TITLE_MAX}
                    </div>
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <input
                      type="text"
                      maxLength={ANNOUNCEMENT_BODY_MAX}
                      value={notifBody}
                      onChange={(e) => setNotifBody(e.target.value)}
                      placeholder="نص الرسالة لجميع الأمهات..."
                      className="w-full min-h-[42px] bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] rounded-xl px-3 text-xs"
                    />
                    <div className="text-[10px] text-stone-500 font-mono text-left" dir="ltr">
                      {notifBody.length}/{ANNOUNCEMENT_BODY_MAX}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      setNotifActive(true);
                      saveConfigUpdates({
                        announcementTitle: notifTitle,
                        announcementBody: notifBody,
                        announcementActive: true,
                      });
                    }}
                    className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-sm transition flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <Send className="w-4 h-4" strokeWidth={2.3} />
                    <span>نشر وتفعيل الإعلان المباشر الآن</span>
                  </button>

                  {notifActive && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setNotifActive(false);
                        saveConfigUpdates({ announcementActive: false });
                      }}
                      className="min-h-[44px] px-4 rounded-xl bg-stone-200 hover:bg-stone-300 dark:bg-[#24201D] dark:hover:bg-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <EyeOff className="w-4 h-4" />
                      <span>إخفاء الإعلان</span>
                    </button>
                  )}
                </div>

                {/* Ready-to-copy Relaunch Message for Facebook / TikTok / WhatsApp */}
                <div className="pt-4 border-t border-stone-200 dark:border-[#2E2A27] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-black text-stone-900 dark:text-stone-100">
                      منشور الاعتذار وإعلان عودة التطبيق للعمل (جاهز للنسخ على فيسبوك وتيك توك وواتساب لاسترجاع الزوار):
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(relaunchSocialPost);
                        setCopiedRelaunchPost(true);
                        setTimeout(() => setCopiedRelaunchPost(false), 2500);
                      }}
                      className="min-h-[34px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedRelaunchPost ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedRelaunchPost ? 'تم نسخ منشور العودة' : 'نسخ منشور العودة بالكامل'}</span>
                    </button>
                  </div>
                  <textarea
                    readOnly
                    value={relaunchSocialPost}
                    rows={6}
                    className="w-full p-3 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs text-stone-800 dark:text-stone-100 leading-relaxed"
                  />
                </div>
              </div>

              <div className="p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
                  <Sparkles className="w-4 h-4 text-[#1D4ED8]" />
                  <span>توليد حزمة AAB لمتجر Google Play عبر PWABuilder</span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  استخدمي أداة <strong>PWABuilder</strong> الرسمية لتحويل رابط تطبيقكِ إلى ملف <code className="px-1 py-0.5 rounded bg-[#FAF8F5] dark:bg-[#12100F] font-mono">.aab</code> معتمد للرفع على متجر جوجل بلاي:
                </p>
                <a
                  href={`https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(appUrl || window.location.href)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] px-5 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-stone-200 text-white dark:text-stone-900 font-bold text-xs transition items-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>فتح أداة PWABuilder (.aab)</span>
                </a>
              </div>

              <div className="p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
                    <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>حزمة أيقونات متجر Google Play الرسمية (512x512 & 192x192 & SVG)</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-[10px] font-bold">
                    معايير Google Play 2026
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  الأيقونات الرسمية المعتمدة بتنسيقات PNG و SVG المتوافقة مع أندرويد و PWA ومتجر Google Play Console:
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href="/google-play-icon-512.png"
                    download="mammies-playstore-512x512.png"
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs hover:border-[#1D4ED8] transition inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Google Play (512×512 PNG)</span>
                  </a>
                  <a
                    href="/pwa-192x192.png"
                    download="mammies-launcher-192x192.png"
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs hover:border-[#1D4ED8] transition inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-teal-600" />
                    <span>أيقونة المشغل (192×192 PNG)</span>
                  </a>
                  <a
                    href="/icon.svg"
                    download="mammies-master-icon.svg"
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs hover:border-[#1D4ED8] transition inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-600" />
                    <span>ملف SVG Vector الأصلي</span>
                  </a>
                  <a
                    href="/pwa-maskable-512x512.png"
                    download="mammies-maskable-512x512.png"
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs hover:border-[#1D4ED8] transition inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-purple-600" />
                    <span>Android Adaptive (Maskable)</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
