/**
 * Pure business rules for Mammies subscriptions, device quotas, and trial lifecycle.
 * Fully decoupled for deterministic unit testing.
 */

export type UserPlanType = 'free' | 'pro_1' | 'pro_2' | 'pro_3' | 'pro';

export interface PlanConfig {
  id: UserPlanType;
  nameAr: string;
  nameEn: string;
  priceEgp: number;
  devicesLimit: number;
  durationLabelAr: string;
  durationLabelEn: string;
  descriptionAr: string;
  isTrial?: boolean;
}

export const SUBSCRIPTION_PLANS: Record<string, PlanConfig> = {
  free: {
    id: 'free',
    nameAr: 'الباقة التجريبية المجانية (24 ساعة)',
    nameEn: 'Free 24h Trial',
    priceEgp: 0,
    devicesLimit: 2,
    durationLabelAr: 'مجاناً تماماً لمدة 24 ساعة',
    durationLabelEn: '24 Hours Free Trial',
    descriptionAr: 'تجربة مجانية كاملة لربط هاتفين ومتابعة الرادار والاستشارات لمدة 24 ساعة.',
    isTrial: true,
  },
  pro_1: {
    id: 'pro_1',
    nameAr: 'باقة هاتف واحد (الأكثر طلباً)',
    nameEn: 'Single Phone Plan',
    priceEgp: 99,
    devicesLimit: 1,
    durationLabelAr: 'شهرياً',
    durationLabelEn: 'Monthly',
    descriptionAr: 'حماية وتتبع هاتف طفل واحد، قفل الشاشة عن بعد، وزر استغاثة واستشارات على مدار الساعة.',
  },
  pro_2: {
    id: 'pro_2',
    nameAr: 'باقة هاتفين (توفير العائلة)',
    nameEn: 'Two Phones Plan',
    priceEgp: 150,
    devicesLimit: 2,
    durationLabelAr: 'شهرياً',
    durationLabelEn: 'Monthly',
    descriptionAr: 'حماية وتتبع هاتفين للأبناء في نفس الوقت مع كافة مزايا الأمان الشامل.',
  },
  pro_3: {
    id: 'pro_3',
    nameAr: 'باقة 3 هواتف (العائلة الكبيرة)',
    nameEn: 'Three Phones Plan',
    priceEgp: 200,
    devicesLimit: 3,
    durationLabelAr: 'شهرياً',
    durationLabelEn: 'Monthly',
    descriptionAr: 'حماية وتتبع 3 هواتف للأبناء في نفس الوقت مع كافة مزايا الأمان الشامل.',
  },
  pro: {
    id: 'pro',
    nameAr: 'باقة ماميز VIP',
    nameEn: 'Mammies VIP',
    priceEgp: 200,
    devicesLimit: 3,
    durationLabelAr: 'شهرياً',
    durationLabelEn: 'Monthly',
    descriptionAr: 'ترقية شاملة لكافة الخدمات مع أولوية في الردود والدعم الفني حتى 3 أجهزة وأكثر.',
  },
};

/**
 * Computes trial remaining hours and expiration state based on user creation timestamp.
 */
export function computeTrialStatus(
  createdAt: Date | string | number | null | undefined,
  freeTrialHours = 24,
  nowMs: number = Date.now()
): { isTrialExpired: boolean; trialRemainingHours: number; elapsedHours: number } {
  if (!createdAt) {
    return {
      isTrialExpired: false,
      trialRemainingHours: freeTrialHours,
      elapsedHours: 0,
    };
  }

  const createdMs =
    createdAt instanceof Date
      ? createdAt.getTime()
      : typeof createdAt === 'string'
      ? new Date(createdAt).getTime()
      : createdAt;

  if (isNaN(createdMs) || createdMs <= 0) {
    return {
      isTrialExpired: false,
      trialRemainingHours: freeTrialHours,
      elapsedHours: 0,
    };
  }

  const elapsedMs = Math.max(0, nowMs - createdMs);
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  const remaining = Math.max(0, Math.round((freeTrialHours - elapsedHours) * 10) / 10);
  const isTrialExpired = remaining <= 0;

  return {
    isTrialExpired,
    trialRemainingHours: remaining,
    elapsedHours: Math.round(elapsedHours * 10) / 10,
  };
}

/**
 * Enforces strict device quota based on subscription plan, trial status, and admin role.
 */
export function computeMaxAllowedDevices(
  plan: UserPlanType | string = 'free',
  isTrialExpired = false,
  isAdminOrOwner = false,
  adminMaxQuota = 10
): number {
  if (isAdminOrOwner) {
    return adminMaxQuota;
  }

  if (plan === 'pro_1') {
    return 1;
  }

  if (plan === 'pro_2') {
    return 2;
  }

  if (plan === 'pro_3' || plan === 'pro') {
    return 3;
  }

  // Free trial handling
  if (isTrialExpired) {
    return 0; // Trial finished, must subscribe
  }

  // Active free trial allows 2 devices for 24h
  return 2;
}

/**
 * Validates if a new child phone can be linked.
 */
export function canPairNewDevice(
  currentDevicesCount: number,
  maxAllowedDevices: number
): { allowed: boolean; reason?: string } {
  if (maxAllowedDevices <= 0) {
    return {
      allowed: false,
      reason: 'انتهت فترة التجربة المجانية (24 ساعة). يرجى ترقية الباقة لربط هاتف الطفل.',
    };
  }

  if (currentDevicesCount >= maxAllowedDevices) {
    return {
      allowed: false,
      reason: `لقد وصلتِ للحد الأقصى المسموح به في باقتك (${maxAllowedDevices} جهاز). يرجى الترقية لإضافة جهاز آخر.`,
    };
  }

  return { allowed: true };
}

/**
 * Builds formatted Arabic WhatsApp message for receipt submission.
 */
export function buildSubscriptionWhatsAppMessage(params: {
  planTitle: string;
  amountEgp: number;
  email: string;
  name: string;
  phone?: string;
  refNumber?: string;
}): string {
  const { planTitle, amountEgp, email, name, phone, refNumber } = params;
  return (
    `السلام عليكم، قمت بتحويل مبلغ ${amountEgp} ج.م للاشتراك في (${planTitle}).\n` +
    `• البريد المسجل: ${email}\n` +
    `• الاسم: ${name.trim() || 'أم'}\n` +
    `• رقم التحويل: ${phone?.trim() || 'المحفظة'}\n` +
    (refNumber?.trim() ? `• رقم العملية في الإيصال: ${refNumber.trim()}\n` : '') +
    `أرجو التفعيل الفوري للحساب وشكراً لكم!`
  );
}
