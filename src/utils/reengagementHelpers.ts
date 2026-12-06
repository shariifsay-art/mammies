export const ANNOUNCEMENT_TITLE_MAX = 120;
export const ANNOUNCEMENT_BODY_MAX = 600;

export function detectInstapayTypo(handle: string): string | null {
  const clean = handle.trim().toLowerCase();
  if (!clean || !clean.includes('@')) return null;

  const domainPart = clean.split('@')[1] || '';
  if (!domainPart || domainPart === 'instapay') return null;

  if (
    domainPart.includes('inast') ||
    domainPart.includes('instpay') ||
    domainPart.includes('instaby') ||
    domainPart.includes('instapey') ||
    domainPart.includes('instbay')
  ) {
    const prefix = clean.split('@')[0];
    return `تنبيه: يبدو أن عنوان إنستاباي يحتوي على خطأ إملائي (@${domainPart}). الصيغة الصحيحة عادةً هي ${prefix}@instapay`;
  }

  return null;
}

export function extractUniqueRegisteredEmails(
  users: Array<{ email?: string; role?: string }>,
  visitors: Array<{ visitorEmail?: string }> = [],
  ownerEmailToExclude = 'shariifsay@gmail.com'
): string[] {
  const seen = new Set<string>();
  const ownerLower = ownerEmailToExclude.trim().toLowerCase();

  const addIfValid = (raw?: string) => {
    const email = (raw || '').trim().toLowerCase();
    if (!email || !email.includes('@') || email === ownerLower) return;
    if (!seen.has(email)) {
      seen.add(email);
    }
  };

  users.forEach((u) => {
    if (u.role === 'admin') return;
    addIfValid(u.email);
  });
  visitors.forEach((v) => addIfValid(v.visitorEmail));

  return Array.from(seen);
}

export function buildRelaunchAnnouncementPreset(): { title: string; body: string } {
  const title = 'تم حل العطل الفني بالكامل! عودة تطبيق ماميز ونسخة الأندرويد للعمل بأقصى كفاءة ✨';
  const body =
    'نعتذر بشدة لكل أم واجهت صعوبة في الربط أو التثبيت الأيام الماضية. تم إصلاح ربط هاتف الطفل وتشغيل الأوامر اللحظية وتحديث التطبيق بالكامل. جربي الآن مجاناً لمدة 24 ساعة واطمئني على أطفالك!';

  return {
    title: title.slice(0, ANNOUNCEMENT_TITLE_MAX),
    body: body.slice(0, ANNOUNCEMENT_BODY_MAX),
  };
}

export function buildRelaunchSocialPost(appUrl: string): string {
  const cleanUrl = (appUrl || 'https://mammies-4iq7.vercel.app').split('?')[0].replace(/\/+$/, '');
  return [
    'تنبيه واعتذار مهم لكل الأمهات والآباء اللي جربوا تطبيق «ماميز» الأيام اللي فاتت 🤍',
    '',
    'كان فيه عطل فني في الربط السحابي ونسخة الأندرويد وبعض الميزات كانت بتقف أثناء التجربة — بنعتذر لكم جداً، وبنبشّركم إننا حلّينا المشكلة بالكامل وحدثنا التطبيق والملف الموحد من جديد!',
    '',
    '✅ الربط بين هاتف الأم وهاتف الطفل شغال الآن لحظياً (الموقع، البطارية، قفل الشاشة، قفل التطبيقات، وصافرة التنبيه)',
    '✅ تجربة مجانية كاملة لمدة 24 ساعة عشان تتأكدي بنفسك قبل أي اشتراك',
    '✅ تفعيل فودافون كاش وإنستاباي متاح يومياً بسهولة',
    '',
    'افتحي التطبيق الآن أو حمّلي النسخة المحدثة من الرابط المباشر:',
    `${cleanUrl}?utm_source=relaunch_update`,
  ].join('\n');
}

export function buildBulkBccMailto(
  emails: string[],
  appUrl: string
): { mailtoUrl: string; subject: string; bodyText: string } {
  const cleanUrl = (appUrl || 'https://mammies-4iq7.vercel.app').split('?')[0].replace(/\/+$/, '');
  const subject = 'اعتذار وتحديث مهم: تم إصلاح العطل وتحديث تطبيق ماميز (تجربة مجانية 24 ساعة)';
  const bodyText = [
    'السلام عليكم ورحمة الله وبركاته،',
    '',
    'نشكركم على تسجيلكم وتجربة تطبيق «ماميز (Mammies)» خلال الفترة الماضية.',
    'نعتذر بشدة إذا واجهتكم أي مشكلة تقنية أثناء ربط هاتف الطفل أو استخدام خدمات التطبيق مؤخراً.',
    '',
    'يسعدنا إبلاغكم أنه تم حل العطل الفني بالكامل وإطلاق التحديث الجديد:',
    '• تم إصلاح ربط هاتف الطفل وتشغيل التتبع وقفل الشاشة والتطبيقات لحظياً.',
    '• تم تحديث ملف الأندرويد الموحد (mammies-unified-v1.1.apk) ليعمل باستقرار في الخلفية.',
    '• متاح لكم الآن إعادة التجربة مجاناً بالكامل لمدة 24 ساعة من نفس الحساب.',
    '',
    `رابط التطبيق المباشر: ${cleanUrl}`,
    '',
    'مع خالص التحية،',
    'فريق تطبيق ماميز (Mammies)',
  ].join('\n');

  const bccParam = encodeURIComponent(emails.slice(0, 80).join(','));
  const subjectParam = encodeURIComponent(subject);
  const bodyParam = encodeURIComponent(bodyText);

  return {
    mailtoUrl: `mailto:?bcc=${bccParam}&subject=${subjectParam}&body=${bodyParam}`,
    subject,
    bodyText,
  };
}
