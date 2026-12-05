import React, { useMemo, useState } from 'react';
import {
  Clapperboard,
  Clock,
  Copy,
  Check,
  Download,
  Image as ImageIcon,
  Share2,
  Sparkles,
  TrendingUp,
  AlertCircle,
  Hash,
  Radar,
  Stethoscope,
  BookOpen,
  Baby,
  ShieldCheck,
  Smartphone,
  Award,
} from 'lucide-react';
import appIconMark from '../assets/images/mammies_icon_mark.jpg';
import fbSafetyImg from '../assets/images/marketing_fb_safety_1796055185327.jpg';
import tiktokReelImg from '../assets/images/marketing_tiktok_reel_1796055186245.jpg';
import doctorCareImg from '../assets/images/marketing_doctor_care_1796055185751.jpg';

interface MarketingKitStudioProps {
  appUrl: string;
}

interface SocialTemplate {
  id: string;
  platform: 'facebook' | 'tiktok';
  platformLabel: string;
  formatLabel: string;
  title: string;
  posterHeadline: string;
  posterSubline: string;
  image: string;
  aspectClass: string;
  utmSource: string;
  body: string;
}

interface ReelsCaption {
  id: string;
  style: string;
  hook: string;
  caption: string;
}

export const MarketingKitStudio: React.FC<MarketingKitStudioProps> = ({ appUrl }) => {
  const [platformFilter, setPlatformFilter] = useState<'all' | 'facebook' | 'tiktok'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [exportingPromoCard, setExportingPromoCard] = useState(false);

  const cleanBaseUrl = useMemo(() => {
    const raw =
      appUrl ||
      (typeof window !== 'undefined' ? window.location.origin : 'https://mammies-4iq7.vercel.app');
    return raw.split('?')[0];
  }, [appUrl]);

  const promoCardFeatures = useMemo(
    () => [
      {
        title: 'رادار الأسرة وحماية هاتف الأبناء',
        desc: 'تتبع الموقع المباشر GPS، نسبة البطارية، تحديد وقت الشاشة وقفل الهاتف عن بُعد، وزر استغاثة فوري SOS.',
        icon: Radar,
      },
      {
        title: 'الطبيبة والمستشارة الأسرية الذكية',
        desc: 'د. مريم لطب الأطفال والسلوك وأ. سلمى للدعم النفسي والأسري معكِ 24 ساعة في أي وقت.',
        icon: Stethoscope,
      },
      {
        title: 'التربية الإيجابية ولوحة النجوم',
        desc: 'خطط عملية لعلاج العناد وشجار الإخوة وتنظيم المذاكرة، مع لوحة نجوم ومكافآت يومية للأطفال.',
        icon: Sparkles,
      },
      {
        title: 'المصحف المعلم للأطفال',
        desc: 'تلاوة صوتية واضحة وترديد للآيات لتسهيل حفظ وتدبر قصار السور بطريقة محببة.',
        icon: BookOpen,
      },
      {
        title: 'يوميات الرضيع والحمل والتطعيمات',
        desc: 'سجل الرضاعة والوجبات، جدول التطعيمات الإلزامية، وحاسبة متابعة الحمل وموعد الولادة.',
        icon: Baby,
      },
      {
        title: 'يعمل فوراً من المتصفح بدون مساحة',
        desc: 'تجربة مجانية سريعة على أندرويد وآيفون مع إمكانية التثبيت بضغطة واحدة على الشاشة الرئيسية.',
        icon: Smartphone,
      },
    ],
    []
  );

  const fullPromoCardCopy = useMemo(
    () =>
      `🧡 تطبيق ماميز (Mammies) — رفيق الأم والأسرة الشامل في مكان واحد!\n\nودّعي الحيرة والقلق على أولادك… تطبيق واحد يجمع لكِ كل ما تحتاجينه يومياً:\n\n📡 رادار الأسرة وأمان هاتف الأبناء:\nمتابعة الموقع المباشر GPS، البطارية، تنظيم وقت الشاشة، قفل الهاتف عن بُعد، وزر طوارئ SOS.\n\n🩺 عيادة الطبيبة والمستشارة الذكية (24 ساعة):\nاستشارات فورية مع د. مريم لطب الأطفال وأ. سلمى للدعم الأسري والتربوي.\n\n🌱 ركن التربية الإيجابية ولوحة النجوم:\nحلول عملية للعناد وشجار الإخوة ونظام مكافآت يشجع طفلك بدون صراخ.\n\n📖 المصحف المعلم للأطفال:\nتلاوة وترديد قصار السور بأسلوب سهل ومحبب.\n\n👶 يوميات الرضيع والحمل والتطعيمات:\nسجل الرضاعة والوجبات، جدول التطعيمات الإلزامية، وحاسبة موعد الولادة.\n\n📲 يفتح فوراً من المتصفح (بدون تحميل ثقيل على أندرويد وآيفون):\n👇 جرّبيه مجاناً الآن من هنا:\n${cleanBaseUrl}?utm_source=promo_card\n\n#تطبيق_ماميز #Mammies #رعاية_الأم_والطفل #حماية_الأطفال #تربية_إيجابية #أمهات_مصر #أمهات_السعودية`,
    [cleanBaseUrl]
  );

  const templates: SocialTemplate[] = useMemo(
    () => [
      {
        id: 'fb-safety-radar',
        platform: 'facebook',
        platformLabel: 'فيسبوك وجروبات الأمهات',
        formatLabel: 'بوست مربع 1:1',
        title: 'حماية هاتف الأبناء وراحة بال الأم',
        posterHeadline: 'اطمئني على أولادكِ لحظة بلحظة',
        posterSubline: 'رادار الأسرة · تنبيهات الأمان · متابعة وقت الشاشة في تطبيق ماميز (Mammies)',
        image: fbSafetyImg,
        aspectClass: 'aspect-square',
        utmSource: 'facebook_safety_post',
        body: `سؤال لكل أم: لما ابنك ياخد الموبايل أو يروح المدرسة، بتفضلي قلقانة عليه؟ 🧡\n\nفي تطبيق ماميز (Mammies) جمعنا لكِ راحة بالك في مكان واحد:\n• متابعة أمان هاتف ابنك والموقع عند اللزوم بعد موافقتكم وربط الجهاز\n• تنظيم وقت الشاشة ومنع السهر على الموبايل\n• تنبيه استغاثة فوري بضغطة زر وقت الطوارئ\n\nبدون تحميل تقيل — بيفتح فوراً من المتصفح ومجاني للتجربة 👇\n${cleanBaseUrl}?utm_source=facebook_safety_post`,
      },
      {
        id: 'tiktok-screen-reel',
        platform: 'tiktok',
        platformLabel: 'تيك توك والريلز (Reels)',
        formatLabel: 'غلاف طولي 9:16',
        title: 'فيديو قصير: إزاي توقفي العناد والخناق على الموبايل؟',
        posterHeadline: 'طفلك عنيد بسبب الموبايل؟',
        posterSubline: '3 خطوات عملية من تطبيق ماميز (Mammies) بدل الصراخ والعقاب',
        image: tiktokReelImg,
        aspectClass: 'aspect-[9/16] max-h-[340px] mx-auto',
        utmSource: 'tiktok_parenting_reel',
        body: `جربتي كل الطرق مع طفلك العنيد ولسه بيتعصب وقت قفل الموبايل؟ ✋\n\nالأمر مش محتاج صراخ — محتاج خطة واضحة:\n1️⃣ بدلي وقت الموبايل بنظام النجوم والمكافآت اليومية\n2️⃣ استخدمي جمل بديلة تهدي الطفل وقت نوبة الغضب\n3️⃣ حددي وقت الشاشة بوضوح قبل اللعب\n\nكل الخطط السلوكية + استشارة د. مريم وأ. سلمى موجودة مجاناً في تطبيق ماميز (Mammies) — الرابط في البايو أو اكتبي «ماميز» وهنبعتهولك 🧡\n${cleanBaseUrl}?utm_source=tiktok_parenting_reel`,
      },
      {
        id: 'fb-doctor-baby',
        platform: 'facebook',
        platformLabel: 'فيسبوك وإنستغرام',
        formatLabel: 'صورة عرض 4:3',
        title: 'عيادة د. مريم ومتابعة الرضيع والتطعيمات',
        posterHeadline: 'استشارات الأطفال وجدول التطعيمات',
        posterSubline: 'د. مريم لطب الأطفال + يوميات الرضاعة في جيبك 24 ساعة',
        image: doctorCareImg,
        aspectClass: 'aspect-[4/3]',
        utmSource: 'facebook_clinic_post',
        body: `كل أم جديدة بتسأل نفسها بالليل: الرضعة دي كفاية؟ معاد التطعيم الجاي إمتى؟ الحرارة دي طبيعية؟ 🩺\n\nتطبيق ماميز (Mammies) بقى رفيقك اليومي في البيت:\n• د. مريم للاستشارات التربوية ورعاية الأطفال 24 ساعة\n• سجل كامل للرضاعة والوجبات والتطعيمات الإلزامية\n• ركن المصحف المعلم لترديد قصار السور مع طفلك\n\nافتحي التطبيق وثبّتيه على شاشة موبايلك في 5 ثواني 👇\n${cleanBaseUrl}?utm_source=facebook_clinic_post`,
      },
    ],
    [cleanBaseUrl]
  );

  const reelsCaptions: ReelsCaption[] = useMemo(
    () => [
      {
        id: 'reel-hook-curiosity',
        style: 'جذب التفاعل والتعليقات (الأعلى وصولاً)',
        hook: 'السر اللي ريّح أعصاب أمهات كتير من خناق الموبايل والعناد… 🧡',
        caption: `السر اللي ريّح أعصاب أمهات كتير من خناق الموبايل والعناد… 🧡\n\nبدل ما تصرخي كل يوم وقت النوم أو المذاكرة، تطبيق ماميز (Mammies) حطلك:\n✨ خطط عملية للتعامل مع العناد وشجار الإخوة من سن سنتين لـ 15 سنة\n🛡️ متابعة أمان هاتف الطفل ووقت الشاشة بموافقته\n🩺 طبيبة ذكية ومستشارة أسرية معاكي في أي وقت\n📖 والمصحف المعلم لحفظ قصار السور للأطفال\n\n👇 اكتبي كلمة «ماميز» في التعليقات وهنرسلك رابط التشغيل المباشر، أو افتحيه من الرابط في البايو:\n${cleanBaseUrl}?utm_source=reels_bio\n\n#ماميز #Mammies #تربية_الأطفال #الأمومة #حماية_الأطفال #تعديل_السلوك #أمهات_مصر #أمهات_السعودية`,
      },
      {
        id: 'reel-hook-problem',
        style: 'حل مشكلة فورية للأم (مناسب لفيديو 15–30 ثانية)',
        hook: 'لو طفلك بيرفض يسيب التابلت أو الموبايل، شوفي الدقيقة دي للآخر! 👇',
        caption: `لو طفلك بيرفض يسيب التابلت أو الموبايل، شوفي الفيديو ده للآخر! 👇\n\nتطبيق ماميز (Mammies) صُمم مخصوص عشان يريح كل أم ويوفرلها:\n• لوحة نجوم ومكافآت تحفز الطفل بدون عصبية\n• رادار أمان الأسرة ومتابعة الموقع بعد الربط\n• يوميات الرضيع وجدول التطعيمات بالكامل\n\nجرّبيه مجاناً من المتصفح فوراً (بدون مساحة تخزين كبيرة) — الرابط في البايو 📲\n${cleanBaseUrl}?utm_source=tiktok_short_reel\n\n#تيك_توك_أمهات #تربية_إيجابية #أمومة_واعية #تطبيق_ماميز #MammiesApp #نصائح_تربوية`,
      },
      {
        id: 'reel-hook-newborn',
        style: 'للأمهات الحوامل والرضع (الطبيبة والتطعيمات)',
        hook: 'مفيش أم جديدة ينفع تستغنى عن الـ 3 أدوات دول على موبايلها! 👶✨',
        caption: `مفيش أم جديدة ينفع تستغنى عن الـ 3 أدوات دول على موبايلها! 👶✨\n\n1️⃣ حاسبة الحمل وسجل الرضاعة والوجبات\n2️⃣ تنبيهات التطعيمات الإلزامية عشان متفوتيش معاد\n3️⃣ استشارة د. مريم للرد على أسئلتك في أي وقت بالليل\n\nكل ده في تطبيق واحد مجاني للتجربة — افتحي ماميز (Mammies) من الرابط في البايو أو ابعتيلي رسالة 🧡\n${cleanBaseUrl}?utm_source=reels_newborn\n\n#رعاية_الرضيع #تطعيمات_الأطفال #حامل #أم_جديدة #تطبيق_ماميز #رعاية_الأم`,
      },
    ],
    [cleanBaseUrl]
  );

  const postingSchedule = [
    {
      window: '9:30 ص – 11:30 ص',
      region: 'بتوقيت القاهرة والرياض',
      audience: 'استراحة الصباح للأمهات',
      bestFor: 'منشورات فيسبوك (نص + صورة) في جروبات الأمهات ونصائح التطعيمات والرضاعة.',
      score: 'تفاعل متوسط-عالي',
    },
    {
      window: '2:30 م – 4:30 م',
      region: 'بتوقيت القاهرة والرياض',
      audience: 'بعد الغداء / القيلولة',
      bestFor: 'منشورات حلول العناد والمذاكرة وطرح سؤال نقاشي يجذب التعليقات.',
      score: 'نقاشات وتعليقات قوية',
    },
    {
      window: '8:30 م – 11:30 م',
      region: 'الذروة الذهبية مساءً',
      audience: 'أعلى تواجد بعد نوم الأطفال',
      bestFor: 'تيك توك وإنستغرام/فيسبوك ريلز — أعلى مشاهدات ومشاركات وحفظ للمقاطع.',
      score: 'أعلى انتشار ومشاهدات 🔥',
    },
    {
      window: 'الخميس مساءً والجمعة عصراً',
      region: 'عطلة نهاية الأسبوع',
      audience: 'تجمع الأسرة في البيت',
      bestFor: 'فيديوهات المصحف المعلم للأطفال ولوحة النجوم والمكافآت الأسبوعية.',
      score: 'حفظ ومشاركة عالية',
    },
  ];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2400);
  };

  const handleDownloadRawImage = (tpl: SocialTemplate) => {
    const link = document.createElement('a');
    link.href = tpl.image;
    link.download = `${tpl.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportBrandedPoster = async (tpl: SocialTemplate) => {
    setExportingId(tpl.id);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = tpl.image;
      });

      const isVertical = tpl.platform === 'tiktok';
      const width = 1080;
      const height = isVertical ? 1920 : 1080;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        handleDownloadRawImage(tpl);
        return;
      }

      // Cover crop image cleanly
      const scale = Math.max(width / img.width, height / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = (width - drawW) / 2;
      const offsetY = (height - drawH) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      // Rich luxury dark-orange bottom scrim for sharp Arabic readability
      const grad = ctx.createLinearGradient(0, height * 0.45, 0, height);
      grad.addColorStop(0, 'rgba(53, 16, 5, 0)');
      grad.addColorStop(0.55, 'rgba(53, 16, 5, 0.78)');
      grad.addColorStop(1, 'rgba(43, 13, 4, 0.96)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, height * 0.45, width, height * 0.55);

      // Top right luxury brand badge
      ctx.fillStyle = '#FF7900';
      const badgeW = 240;
      const badgeH = 68;
      const badgeX = width - badgeW - 56;
      const badgeY = 56;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 20);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 34px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('تطبيق ماميز (Mammies)', badgeX + badgeW / 2, badgeY + badgeH / 2 + 2);

      // Bottom Arabic Headline & Subline
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${isVertical ? 64 : 56}px Cairo, sans-serif`;
      ctx.fillText(tpl.posterHeadline, width - 64, height - (isVertical ? 230 : 185));

      ctx.fillStyle = '#FFEDD5';
      ctx.font = `700 ${isVertical ? 36 : 32}px Cairo, sans-serif`;
      ctx.fillText(tpl.posterSubline, width - 64, height - (isVertical ? 140 : 112));

      ctx.fillStyle = '#FF9E44';
      ctx.font = '800 28px Cairo, sans-serif';
      ctx.fillText('افتحيه مجاناً الآن · الرابط في المنشور والبايو', width - 64, height - 56);

      const dataUrl = canvas.toDataURL('image/png');
      const dl = document.createElement('a');
      dl.href = dataUrl;
      dl.download = `mammies-${tpl.id}-poster.png`;
      document.body.appendChild(dl);
      dl.click();
      document.body.removeChild(dl);
    } catch {
      handleDownloadRawImage(tpl);
    } finally {
      setExportingId(null);
    }
  };

  const handleSharePromoCard = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'بطاقة تعريف تطبيق ماميز (Mammies)',
          text: fullPromoCardCopy,
          url: `${cleanBaseUrl}?utm_source=promo_card_share`,
        });
      } else {
        handleCopy('promo-card-text', fullPromoCardCopy);
      }
    } catch {
      // user canceled share
    }
  };

  const handleExportPromoCard = async () => {
    setExportingPromoCard(true);
    try {
      const width = 1080;
      const height = 1350;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Rich Luxury Deep-Orange Gradient Background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#4A1806');
      bgGrad.addColorStop(0.5, '#351005');
      bgGrad.addColorStop(1, '#200802');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle decorative glow circles
      const glowTop = ctx.createRadialGradient(width * 0.85, 140, 20, width * 0.85, 140, 340);
      glowTop.addColorStop(0, 'rgba(255, 121, 0, 0.32)');
      glowTop.addColorStop(1, 'rgba(255, 121, 0, 0)');
      ctx.fillStyle = glowTop;
      ctx.fillRect(0, 0, width, height);

      // Outer border card frame
      ctx.strokeStyle = 'rgba(255, 158, 68, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(36, 36, width - 72, height - 72, 40);
      ctx.stroke();

      // Load App Icon
      try {
        const iconImg = new Image();
        iconImg.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          iconImg.onload = () => resolve();
          iconImg.onerror = () => reject(new Error('icon fail'));
          iconImg.src = appIconMark;
        });
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(width - 210, 74, 130, 130, 28);
        ctx.clip();
        ctx.drawImage(iconImg, width - 210, 74, 130, 130);
        ctx.restore();
        ctx.strokeStyle = '#FF9E44';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(width - 210, 74, 130, 130, 28);
        ctx.stroke();
      } catch {
        // continue without icon
      }

      // Header Texts (RTL)
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';

      ctx.fillStyle = '#FF9E44';
      ctx.font = '800 30px Cairo, sans-serif';
      ctx.fillText('بطاقة التعريف الرسمية · تطبيق الأسرة الشامل', width - 240, 108);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 58px Cairo, sans-serif';
      ctx.fillText('تطبيق ماميز (Mammies)', width - 240, 166);

      ctx.fillStyle = '#FFEDD5';
      ctx.font = '700 28px Cairo, sans-serif';
      ctx.fillText('أمان أبنائكِ، صحة رضيعكِ، واستشارات تربية ذكية في مكان واحد', width - 80, 250);

      // Divider
      ctx.strokeStyle = 'rgba(255, 121, 0, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(80, 285);
      ctx.lineTo(width - 80, 285);
      ctx.stroke();

      // 6 Feature Cards in 2 columns x 3 rows
      const cardData = [
        { emoji: '📡', title: 'رادار هاتف الأبناء', sub: 'موقع GPS مباشر، بطارية الهاتف، وقت الشاشة، وزر استغاثة SOS.' },
        { emoji: '🩺', title: 'الطبيبة والمستشارة الذكية', sub: 'د. مريم لطب الأطفال وأ. سلمى للدعم الأسري متاحتان 24 ساعة.' },
        { emoji: '🌱', title: 'التربية ولوحة النجوم', sub: 'خطط لعلاج العناد وشجار الإخوة ونظام مكافآت يحفز الطفل.' },
        { emoji: '📖', title: 'المصحف المعلم للأطفال', sub: 'تلاوة صوتية وترديد الآيات لحفظ قصار السور بسهولة.' },
        { emoji: '👶', title: 'يوميات الرضيع والحمل', sub: 'سجل الرضاعة، جدول التطعيمات الإلزامية، وحاسبة الولادة.' },
        { emoji: '📲', title: 'تثبيت فوري بدون مساحة', sub: 'يفتح مباشرة من المتصفح على أندرويد وآيفون ومجاني للتجربة.' },
      ];

      const colW = 446;
      const rowH = 236;
      const gapX = 28;
      const gapY = 26;
      const startY = 320;

      const wrapText = (text: string, maxWidth: number, lineHeight: number, x: number, y: number) => {
        const words = text.split(' ');
        let line = '';
        let curY = y;
        for (let i = 0; i < words.length; i++) {
          const testLine = line ? `${line} ${words[i]}` : words[i];
          if (ctx.measureText(testLine).width > maxWidth && line) {
            ctx.fillText(line, x, curY);
            line = words[i];
            curY += lineHeight;
          } else {
            line = testLine;
          }
        }
        if (line) ctx.fillText(line, x, curY);
      };

      cardData.forEach((item, idx) => {
        const col = idx % 2; // 0 = right column, 1 = left column
        const row = Math.floor(idx / 2);
        const boxX = col === 0 ? width - 80 - colW : 80;
        const boxY = startY + row * (rowH + gapY);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, colW, rowH, 26);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 121, 0, 0.38)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, colW, rowH, 26);
        ctx.stroke();

        // Emoji + Title
        ctx.fillStyle = '#FF9E44';
        ctx.font = '900 32px Cairo, sans-serif';
        ctx.fillText(`${item.emoji}  ${item.title}`, boxX + colW - 26, boxY + 62);

        // Description
        ctx.fillStyle = '#FFEDD5';
        ctx.font = '600 24px Cairo, sans-serif';
        wrapText(item.sub, colW - 52, 38, boxX + colW - 26, boxY + 116);
      });

      // Bottom CTA Banner
      const ctaY = 1126;
      const ctaGrad = ctx.createLinearGradient(80, ctaY, width - 80, ctaY + 130);
      ctaGrad.addColorStop(0, '#EA580C');
      ctaGrad.addColorStop(1, '#FF7900');
      ctx.fillStyle = ctaGrad;
      ctx.beginPath();
      ctx.roundRect(80, ctaY, width - 160, 140, 28);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 36px Cairo, sans-serif';
      ctx.fillText('جرّبيه الآن مجاناً من المتصفح مباشرة 🧡', width / 2, ctaY + 56);

      ctx.fillStyle = '#FFF7ED';
      ctx.font = '700 26px Cairo, sans-serif';
      ctx.fillText('الرابط في المنشور أو البايو · يعمل على جميع الهواتف', width / 2, ctaY + 104);

      const dataUrl = canvas.toDataURL('image/png');
      const dl = document.createElement('a');
      dl.href = dataUrl;
      dl.download = 'mammies-official-promo-card.png';
      document.body.appendChild(dl);
      dl.click();
      document.body.removeChild(dl);
    } finally {
      setExportingPromoCard(false);
    }
  };

  const filteredTemplates = templates.filter(
    (t) => platformFilter === 'all' || t.platform === platformFilter
  );

  return (
    <div className="space-y-6">
      {/* Header Card & Platform Filter */}
      <div className="p-5 sm:p-6 rounded-3xl orange-luxury-card space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 text-lg sm:text-xl font-black text-white">
              <Clapperboard className="w-6 h-6 text-[#FF9E44]" strokeWidth={2.3} />
              <span>استوديو التسويق الجاهز لـ ماميز (Mammies) (فيسبوك وتيك توك)</span>
            </div>
            <p className="text-sm text-orange-100/95 leading-relaxed max-w-2xl">
              قوالب صور احترافية ونصوص جاهزة للنشر، مع أوصاف مخصّصة لجذب المشاهدات أسفل الريلز وجدول أفضل أوقات تفاعل الأمهات في مصر والسعودية.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/30 border border-white/20 shrink-0 self-start md:self-auto">
            {[
              { id: 'all', label: 'كل المنصات' },
              { id: 'facebook', label: 'فيسبوك' },
              { id: 'tiktok', label: 'تيك توك وريلز' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPlatformFilter(tab.id as typeof platformFilter)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-black transition cursor-pointer ${
                  platformFilter === tab.id
                    ? 'bg-[#FF7900] text-white shadow-sm'
                    : 'text-orange-100 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Comprehensive App Intro & Feature Card (Shareable + Downloadable Flyer PNG) */}
      <div className="rounded-3xl orange-luxury-card p-5 sm:p-7 space-y-5 border border-[#FF9E44]/40 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/15">
          <div className="flex items-center gap-3.5">
            <img
              src={appIconMark}
              alt="أيقونة تطبيق ماميز (Mammies)"
              className="w-16 h-16 rounded-2xl object-cover border-2 border-[#FF9E44] shadow-md shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#FF9E44]">
                <Award className="w-4 h-4" strokeWidth={2.3} />
                <span>بطاقة التعريف الرسمية الشاملة للتسويق</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white">
                تطبيق ماميز (Mammies) لراحة الأم وأمان الأسرة
              </h3>
              <p className="text-xs sm:text-sm text-orange-100/90 font-semibold">
                احفظ البطاقة كصورة بوستر جاهزة للنشر، أو انسخ النص التعريفي الكامل لجميع المنصات بضغطة زر.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={exportingPromoCard}
              onClick={handleExportPromoCard}
              className="min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-60"
            >
              <Download className="w-4 h-4" strokeWidth={2.3} />
              <span>{exportingPromoCard ? 'جارٍ تجهيز البطاقة...' : 'تنزيل البطاقة كصورة PNG'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopy('promo-card-text', fullPromoCardCopy)}
              className="min-h-[44px] px-4 rounded-xl bg-white text-[#7C2D12] hover:bg-orange-50 font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-sm"
            >
              {copiedId === 'promo-card-text' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" strokeWidth={2.3} />
                  <span>تم نسخ البطاقة النصية!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#EA580C]" strokeWidth={2.3} />
                  <span>نسخ البطاقة النصية كاملة</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSharePromoCard}
              aria-label="مشاركة بطاقة التعريف"
              className="min-h-[44px] px-3.5 rounded-xl orange-luxury-subcard hover:border-[#FF7900] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
              <span>مشاركة</span>
            </button>
          </div>
        </div>

        {/* Visual Grid of All 6 Core App Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {promoCardFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-4 rounded-2xl orange-luxury-subcard space-y-2"
              >
                <div className="flex items-center gap-2.5 text-sm sm:text-base font-black text-white">
                  <span className="w-9 h-9 rounded-xl bg-[#FF7900]/20 border border-[#FF7900]/45 text-[#FF9E44] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={2.25} />
                  </span>
                  <span>{feat.title}</span>
                </div>
                <p className="text-xs sm:text-sm text-orange-100/90 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="p-3.5 rounded-2xl bg-black/30 border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-orange-50">
          <div className="flex items-center gap-2 font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>باقة مجانية للتجربة الفورية + باقات Pro عائلية بأسعار اقتصادية عبر المحافظ الإلكترونية وإنستاباي وفوري.</span>
          </div>
          <span className="text-xs font-mono text-[#FFBE7B] truncate" dir="ltr">
            {cleanBaseUrl}
          </span>
        </div>
      </div>

      {/* Ready Visual + Text Templates Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {filteredTemplates.map((tpl) => {
          const hasImgError = Boolean(failedImages[tpl.id]);
          return (
            <div
              key={tpl.id}
              className="rounded-3xl bg-white dark:bg-[#1B1917] border border-orange-900/15 dark:border-[#FF7900]/30 overflow-hidden flex flex-col justify-between shadow-sm"
            >
              {/* Visual Preview with Branded Overlay Preview */}
              <div className="p-4 pb-0 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#EA580C] dark:text-[#FF9E44]">
                  <span>{tpl.platformLabel}</span>
                  <span className="text-stone-500 dark:text-stone-400 font-semibold">{tpl.formatLabel}</span>
                </div>

                <div className={`relative rounded-2xl overflow-hidden bg-[#2B0D04] border border-orange-900/20 ${tpl.aspectClass}`}>
                  {!hasImgError ? (
                    <img
                      src={tpl.image}
                      alt={tpl.title}
                      onError={() => setFailedImages((prev) => ({ ...prev, [tpl.id]: true }))}
                      className="w-full h-full object-cover block"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center p-6 text-center gap-2 text-orange-100">
                      <ImageIcon className="w-10 h-10 text-[#FF9E44]" strokeWidth={2.25} />
                      <span className="text-sm font-black">{tpl.posterHeadline}</span>
                    </div>
                  )}

                  {/* Scrim Preview showing how the exported poster looks */}
                  <div className="absolute inset-0 bg-linear-to-t from-[#240A03]/90 via-[#240A03]/25 to-transparent flex flex-col justify-between p-3.5 pointer-events-none">
                    <div className="self-start px-2.5 py-1 rounded-lg bg-[#FF7900] text-white text-xs font-black shadow">
                      ماميز (Mammies)
                    </div>
                    <div className="space-y-0.5 text-right">
                      <div className="text-sm sm:text-base font-black text-white leading-snug">
                        {tpl.posterHeadline}
                      </div>
                      <div className="text-xs text-orange-100/95 font-semibold line-clamp-2">
                        {tpl.posterSubline}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Post Text & Actions */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <h4 className="text-base font-black text-stone-900 dark:text-white leading-snug">
                    {tpl.title}
                  </h4>
                  <textarea
                    readOnly
                    value={tpl.body}
                    rows={6}
                    className="w-full p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs sm:text-sm text-stone-800 dark:text-stone-100 leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(tpl.id, tpl.body)}
                    className="min-h-[44px] px-3 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition shadow-sm"
                  >
                    {copiedId === tpl.id ? (
                      <>
                        <Check className="w-4 h-4" strokeWidth={2.3} />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" strokeWidth={2.3} />
                        <span>نسخ النص</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={exportingId === tpl.id}
                    onClick={() => handleExportBrandedPoster(tpl)}
                    className="min-h-[44px] px-3 rounded-xl orange-luxury-card font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-60"
                  >
                    <Download className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
                    <span>{exportingId === tpl.id ? 'تجهيز...' : 'تحميل الصورة'}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Dedicated Reels Attractive Captions Section */}
      <div className="p-5 sm:p-6 rounded-3xl orange-luxury-card space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/15">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FF9E44]" strokeWidth={2.3} />
              <span>أوصاف جذابة جاهزة لوضعها تحت الريلز (تيك توك وإنستغرام وفيسبوك ريلز)</span>
            </h3>
            <p className="text-sm text-orange-100/90 font-semibold">
              مصاغة لرفع التفاعل والحفظ والمشاركة بدون حظر الروابط (الربط عبر البايو أو كلمة مفتاحية في التعليقات).
            </p>
          </div>
          <span className="text-xs font-bold text-[#FF9E44] flex items-center gap-1 shrink-0">
            <Hash className="w-4 h-4" />
            <span>شاملة الهاشتاجات والرابط</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {reelsCaptions.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl orange-luxury-subcard flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="text-xs font-black text-[#FF9E44]">
                  {item.style}
                </div>
                <div className="text-sm font-black text-white leading-snug">
                  {item.hook}
                </div>
                <textarea
                  readOnly
                  value={item.caption}
                  rows={8}
                  className="w-full p-3 rounded-xl bg-black/35 border border-white/15 text-xs sm:text-sm text-orange-50 leading-relaxed"
                />
              </div>

              <button
                type="button"
                onClick={() => handleCopy(item.id, item.caption)}
                className="w-full min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition"
              >
                {copiedId === item.id ? (
                  <>
                    <Check className="w-4 h-4" strokeWidth={2.3} />
                    <span>تم نسخ وصف الريلز بالكامل!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" strokeWidth={2.3} />
                    <span>نسخ وصف الريلز</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Best Posting Times & Algorithmic Reach Guide for Mothers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-orange-900/15 dark:border-[#FF7900]/30 space-y-4 shadow-sm">
          <div className="flex items-center gap-2.5 text-base sm:text-lg font-black text-stone-900 dark:text-white">
            <Clock className="w-5 h-5 text-[#EA580C]" strokeWidth={2.3} />
            <span>أفضل أوقات النشر لجذب الأمهات (مصر والسعودية والخليج)</span>
          </div>

          <div className="space-y-3">
            {postingSchedule.map((slot) => (
              <div
                key={slot.window}
                className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-black text-stone-900 dark:text-white">
                    <span className="text-[#EA580C] dark:text-[#FF9E44] font-mono tabular-nums">
                      {slot.window}
                    </span>
                    <span aria-hidden="true" className="text-stone-400">·</span>
                    <span>{slot.audience}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                    {slot.bestFor}
                  </p>
                </div>
                <div className="text-xs font-black text-emerald-700 dark:text-emerald-400 shrink-0">
                  {slot.score}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actionable Anti-Suppression Playbook */}
        <div className="lg:col-span-5 p-5 sm:p-6 rounded-3xl orange-luxury-card space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-base sm:text-lg font-black text-white">
              <TrendingUp className="w-5 h-5 text-[#FF9E44]" strokeWidth={2.3} />
              <span>قواعد ذهبية لرفع التفاعل ومنع حظر الرابط</span>
            </div>

            <ul className="space-y-2.5 text-xs sm:text-sm text-orange-50/95 leading-relaxed">
              <li className="p-3 rounded-xl bg-black/25 border border-white/10 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#FF9E44] shrink-0 mt-0.5" strokeWidth={2.3} />
                <span>
                  <strong>تجنبي وضع الرابط في تعليقات منشورات الغير:</strong> خوارزمية فيسبوك تخفي التعليقات المحتوية على روابط تلقائياً. الأفضل مشاركة نصيحة مفيدة ثم ذكر اسم التطبيق فقط.
                </span>
              </li>
              <li className="p-3 rounded-xl bg-black/25 border border-white/10 flex items-start gap-2.5">
                <Share2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" strokeWidth={2.3} />
                <span>
                  <strong>خطة التعليق الأول (فيسبوك):</strong> انشري الصورة مع النص التربوي أولاً، وبعد 10 دقائق ضعي رابط التطبيق في التعليق الأول وثبتيه لكي لا يقل وصول المنشور.
                </span>
              </li>
              <li className="p-3 rounded-xl bg-black/25 border border-white/10 flex items-start gap-2.5">
                <Clapperboard className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" strokeWidth={2.3} />
                <span>
                  <strong>تيك توك والريلز:</strong> اطلبي من الأمهات كتابة كلمة «ماميز» في التعليقات للحصول على الرابط — كل تعليق يرفع الفيديو لاقتراحات أكثر!
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
