import React, { useEffect, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  RefreshCw,
  Wallet,
  MessageCircle,
  Copy,
  Check,
  Calendar,
  AlertCircle,
  Crown,
  ExternalLink,
} from 'lucide-react';
import {
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
  updateDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { Language, Theme } from '../utils/translations';

export interface OrderItem {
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
  approvedAt?: any;
}

interface OrderHistoryProps {
  language?: Language;
  theme?: Theme;
  isAdmin?: boolean;
  onOpenStore?: () => void;
}

export const OrderHistory: React.FC<OrderHistoryProps> = ({
  language = 'ar',
  theme = 'light',
  isAdmin = false,
  onOpenStore,
}) => {
  const { user, userProfile } = useFirebase();
  const isAr = language === 'ar';
  const isDark = theme === 'dark';

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const getTimestampMs = (ts: any): number => {
    if (!ts) return 0;
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.toDate === 'function') return ts.toDate().getTime();
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? 0 : d.getTime();
  };

  useEffect(() => {
    setLoading(true);
    let q;

    if (isAdmin) {
      // Admin sees all subscription orders (single-field orderBy requires no composite index)
      q = query(collection(db, 'subscription_requests'), orderBy('createdAt', 'desc'));
    } else if (user?.uid && user.emailVerified) {
      // Verified user sees only their own orders (single-field where; sorted client-side to avoid composite index failure)
      q = query(
        collection(db, 'subscription_requests'),
        where('uid', '==', user.uid)
      );
    } else {
      setOrders([]);
      setLoading(false);
      return;
    }

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: OrderItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              uid: String(data.uid || ''),
              name: String(data.name || 'مشتركة'),
              email: String(data.email || ''),
              phone: String(data.phone || ''),
              plan: String(data.plan || 'monthly'),
              planTitle: String(data.planTitle || 'باقة ماميز Pro'),
              amountEgp: Number(data.amountEgp || 49),
              transferRefNumber: String(data.transferRefNumber || 'تحويل مباشر'),
              status: (data.status === 'approved'
                ? 'approved'
                : data.status === 'rejected'
                ? 'rejected'
                : 'pending') as 'pending' | 'approved' | 'rejected',
              createdAt: data.createdAt,
              approvedAt: data.approvedAt,
            };
          })
          .sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        console.warn('OrderHistory onSnapshot notice:', err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [isAdmin, user?.uid, user?.emailVerified]);

  const copyRef = (refText: string, id: string) => {
    navigator.clipboard?.writeText(refText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleUpdateStatus = async (
    order: OrderItem,
    newStatus: 'pending' | 'approved' | 'rejected'
  ) => {
    setUpdatingId(order.id);
    try {
      // 1. Update order status in subscription_requests
      const orderRef = doc(db, 'subscription_requests', order.id);
      await updateDoc(orderRef, {
        status: newStatus,
        updatedAt: serverTimestamp(),
        ...(newStatus === 'approved' ? { approvedAt: serverTimestamp() } : {}),
      });

      // 2. If approved, automatically upgrade user to chosen Pro tier
      const planToAssign = ['pro_1', 'pro_2', 'pro_3', 'pro'].includes(order.plan)
        ? order.plan
        : 'pro_2';
      if (newStatus === 'approved' && order.uid && order.uid !== 'guest') {
        const userRef = doc(db, 'users', order.uid);
        await updateDoc(userRef, {
          plan: planToAssign,
          updatedAt: serverTimestamp(),
        });
      }

      setStatusMessage(
        isAr
          ? `تم تحديث حالة طلب ${order.name} إلى (${
              newStatus === 'approved'
                ? 'تم التفعيل'
                : newStatus === 'pending'
                ? 'قيد المراجعة'
                : 'ملغي'
            }) بنجاح.`
          : `Order status updated to ${newStatus}.`
      );
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `subscription_requests/${order.id}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'all') return true;
    return o.status === statusFilter;
  });

  const getStatusBadge = (status: OrderItem['status']) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-black">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'تم التفعيل (الاشتراك نشط)' : 'Active / Approved'}</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold">
            <XCircle className="w-3.5 h-3.5" />
            <span>{isAr ? 'ملغي أو مرفوض' : 'Cancelled'}</span>
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-xs font-bold animate-pulse">
            <Clock className="w-3.5 h-3.5" />
            <span>{isAr ? 'قيد المراجعة والتأكيد' : 'Pending Review'}</span>
          </span>
        );
    }
  };

  const formatDate = (ts: any) => {
    if (!ts) return isAr ? 'اليوم' : 'Today';
    try {
      const d = ts.toDate ? ts.toDate() : new Date(ts);
      return d.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isAr ? 'اليوم' : 'Today';
    }
  };

  return (
    <div
      className={`rounded-3xl p-5 sm:p-7 border space-y-6 ${
        isDark
          ? 'bg-[#1B1917] border-[#2E2A27] text-stone-100'
          : 'bg-white border-stone-200 text-stone-900'
      }`}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-[#2E2A27]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <Wallet className="w-4 h-4" />
            <span>{isAr ? 'سجل المعاملات والتحويلات اليدوية' : 'Order History & Status'}</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-stone-900 dark:text-stone-50">
            {isAr ? 'متابعة حالة طلبات الاشتراك' : 'Subscription Orders'}
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {isAr
              ? 'متابعة حالة تحويلات فودافون كاش وإنستاباي والتحقق من تفعيل باقة Pro لحسابكِ.'
              : 'Track status of your Vodafone Cash and InstaPay subscription transfers.'}
          </p>
        </div>

        {onOpenStore && (
          <button
            type="button"
            onClick={onOpenStore}
            className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-900 font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs shrink-0"
          >
            <Crown className="w-4 h-4" />
            <span>{isAr ? 'الترقية أو اشتراك جديد' : 'New Subscription'}</span>
          </button>
        )}
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 text-teal-800 dark:text-teal-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Filter and Lookup Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs font-bold">
          <Filter className="w-3.5 h-3.5 text-stone-500 mx-1.5" />
          {(
            [
              { id: 'all', label: isAr ? 'الكل' : 'All' },
              { id: 'pending', label: isAr ? 'قيد المراجعة' : 'Pending' },
              { id: 'approved', label: isAr ? 'تم التفعيل' : 'Active' },
              { id: 'rejected', label: isAr ? 'الملغاة' : 'Cancelled' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!isAdmin && !user && (
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 px-3 py-1.5 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              {isAr
                ? 'سجّلي الدخول بحساب Google لعرض سجل طلباتكِ بأمان.'
                : 'Sign in with Google to securely view your order history.'}
            </span>
          </div>
        )}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="p-8 text-center space-y-2">
          <RefreshCw className="w-6 h-6 mx-auto animate-spin text-[#1D4ED8]" />
          <p className="text-xs text-stone-500">{isAr ? 'جارٍ تحميل السجل...' : 'Loading orders...'}</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="p-8 text-center rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-dashed border-stone-300 dark:border-[#2E2A27] space-y-3">
          <Clock className="w-8 h-8 text-stone-400 mx-auto" />
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {isAr
              ? !isAdmin && !user
                ? 'يرجى تسجيل الدخول بحساب Google لعرض حالة طلبات اشتراككِ.'
                : 'لا توجد طلبات اشتراك مسجلة حالياً.'
              : 'No subscription orders found.'}
          </p>
          {onOpenStore && (
            <button
              type="button"
              onClick={onOpenStore}
              className="inline-flex min-h-[38px] px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-xs transition items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{isAr ? 'الذهاب لمتجر ماميز والاشتراك الآن' : 'Go to Store'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            return (
              <div
                key={order.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-3 transition hover:border-[#1D4ED8]/40"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60 flex items-center justify-center shrink-0">
                      <Crown className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-sm text-stone-900 dark:text-stone-100">
                          {order.planTitle}
                        </h4>
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-xs">
                          {order.amountEgp} ج.م
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{formatDate(order.createdAt)}</span>
                        </span>
                        <span>•</span>
                        <span>{order.name}</span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">{getStatusBadge(order.status)}</div>
                </div>

                {/* Details Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-stone-200 dark:border-[#24211F] text-xs">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27]">
                    <span className="text-[10px] text-stone-500 block">رقم العملية / الإيصال:</span>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <strong className="font-mono text-stone-900 dark:text-stone-100 truncate text-[11px]">
                        {order.transferRefNumber}
                      </strong>
                      <button
                        type="button"
                        onClick={() => copyRef(order.transferRefNumber, order.id)}
                        className="text-stone-500 hover:text-[#1D4ED8] p-1 cursor-pointer"
                        title="نسخ"
                      >
                        {copiedId === order.id ? (
                          <Check className="w-3 h-3 text-teal-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27]">
                    <span className="text-[10px] text-stone-500 block">البريد الإلكتروني:</span>
                    <strong className="font-mono text-stone-900 dark:text-stone-100 truncate block text-[11px] mt-0.5">
                      {order.email}
                    </strong>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27]">
                    <span className="text-[10px] text-stone-500 block">رقم المحفظة / الهاتف:</span>
                    <strong className="font-mono text-stone-900 dark:text-stone-100 truncate block text-[11px] mt-0.5">
                      {order.phone || 'غير مسجل'}
                    </strong>
                  </div>
                </div>

                {/* Interactive Status Controls for Owner or Actions for Mother */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {isAdmin ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-stone-500">
                        {isAr ? 'تغيير حالة الطلب:' : 'Update Status:'}
                      </span>
                      <button
                        type="button"
                        disabled={updatingId === order.id}
                        onClick={() => handleUpdateStatus(order, 'approved')}
                        className={`min-h-[32px] px-3 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                          order.status === 'approved'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 hover:bg-emerald-600 hover:text-white'
                        }`}
                      >
                        {isAr ? 'تم التفعيل' : 'Active'}
                      </button>

                      <button
                        type="button"
                        disabled={updatingId === order.id}
                        onClick={() => handleUpdateStatus(order, 'pending')}
                        className={`min-h-[32px] px-3 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                          order.status === 'pending'
                            ? 'bg-amber-600 text-white'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 hover:bg-amber-600 hover:text-white'
                        }`}
                      >
                        {isAr ? 'قيد المراجعة' : 'Pending'}
                      </button>

                      <button
                        type="button"
                        disabled={updatingId === order.id}
                        onClick={() => handleUpdateStatus(order, 'rejected')}
                        className={`min-h-[32px] px-3 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                          order.status === 'rejected'
                            ? 'bg-rose-600 text-white'
                            : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-300 hover:bg-rose-600 hover:text-white'
                        }`}
                      >
                        {isAr ? 'ملغي' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      {order.status === 'approved'
                        ? '✅ اشتراككِ نشط حالياً، ويمكنكِ ربط حتى 10 أجهزة للأبناء.'
                        : '⏳ يجري فحص الإيصال من الإدارة، وسيتم تفعيل حسابكِ في دقائق.'}
                    </div>
                  )}

                  {order.phone && (
                    <a
                      href={`https://wa.me/${order.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `السلام عليكم، بخصوص طلب اشتراك تطبيق ماميز (${order.planTitle}) برقم عملية: ${order.transferRefNumber}...`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[32px] px-3 rounded-lg border border-stone-200 dark:border-[#2E2A27] text-stone-700 dark:text-stone-300 hover:text-emerald-600 text-[11px] font-bold flex items-center gap-1.5 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isAr ? 'مراسلة واتساب' : 'WhatsApp'}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
